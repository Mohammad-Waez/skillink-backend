import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { createReadStream } from 'fs';
import { access } from 'fs/promises';
import { basename, join } from 'path';
import type { AuthUser } from '../common/types/auth-user.js';
import { AgreementStatus, Prisma } from '../generated/prisma/client.js';
import { HoursService, Tx } from '../hours/hours.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SettingsService } from '../settings/settings.service.js';
import {
  cleanOriginalName,
  DELIVERY_DIR,
  removeFile,
  verifyDeliveryFile,
} from './delivery.upload.js';
import { DeliverDto } from './dto/deliver.dto.js';
import { ListAgreementsDto } from './dto/list-agreements.dto.js';

const DAY_MS = 24 * 60 * 60 * 1000;

const partySelect = {
  id: true,
  name: true,
  avatarUrl: true,
  phone: true,
  location: true,
} satisfies Prisma.UserSelect;

const agreementInclude = {
  student: { select: partySelect },
  provider: { select: partySelect },
  request: {
    select: {
      description: true,
      skill: {
        select: { id: true, category: { select: { id: true, name: true } } },
      },
    },
  },
  dispute: { select: { id: true, status: true } },
} satisfies Prisma.AgreementInclude;

type AgreementFull = Prisma.AgreementGetPayload<{ include: typeof agreementInclude }>;

@Injectable()
export class AgreementsService {
  private readonly logger = new Logger(AgreementsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly hours: HoursService,
    private readonly settings: SettingsService,
  ) {}

  // الطالب يقبل العرض: ينشئ الاتفاقية ويحجز ساعاته
  async accept(studentId: number, requestId: number) {
    const req = await this.prisma.request.findUnique({ where: { id: requestId } });
    if (!req || req.studentId !== studentId) {
      throw new NotFoundException('Request not found');
    }
    if (req.status !== 'OFFERED') {
      throw new ConflictException('There is no open offer on this request');
    }
    if (req.expiresAt < new Date()) {
      await this.prisma.request.updateMany({
        where: { id: req.id, status: 'OFFERED' },
        data: { status: 'EXPIRED' },
      });
      throw new BadRequestException('Offer has expired');
    }

    const provider = await this.prisma.user.findUnique({
      where: { id: req.providerId },
      select: { isActive: true },
    });
    if (!provider?.isActive) {
      throw new BadRequestException('Provider account is not available');
    }

    const type = req.offerType ?? 'SERVICE';
    const hours = req.offerHours!;
    const sessionType = req.offerSessionType!;

    // الدرس: الموعد هو موعد الجلسة. الخدمة: أيام التسليم من لحظة القبول
    let deliveryDate: Date;
    if (type === 'LESSON') {
      deliveryDate = req.offerLessonAt!;
      if (deliveryDate.getTime() <= Date.now()) {
        throw new BadRequestException('The lesson time has already passed');
      }
    } else {
      deliveryDate = new Date(Date.now() + req.offerDeliveryDays! * DAY_MS);
    }

    const agreementId = await this.prisma.$transaction(async (tx) => {
      // يمنع القبول المزدوج لنفس العرض
      const { count } = await tx.request.updateMany({
        where: { id: requestId, status: 'OFFERED', expiresAt: { gt: new Date() } },
        data: { status: 'ACCEPTED' },
      });
      if (count === 0) {
        throw new ConflictException('Offer is no longer available');
      }

      const agreement = await tx.agreement.create({
        data: {
          requestId,
          studentId: req.studentId,
          providerId: req.providerId,
          hours,
          type,
          sessionType,
          deliveryDate,
        },
      });

      // قفل صف الطالب + التحقق من المتاح + الحجز
      await this.hours.reserve(tx, studentId, hours, agreement.id);
      return agreement.id;
    });

    return this.findOne(studentId, agreementId);
  }

  // المقدم: تم التسليم (خدمة: ملف إلزامي) أو تمت الجلسة (درس: بعد موعدها)
  async deliver(
    providerId: number,
    id: number,
    dto: DeliverDto,
    file?: Express.Multer.File,
  ) {
    try {
      const a = await this.getParty(id, providerId, 'provider');

      if (a.type === 'LESSON') {
        if (file) {
          throw new BadRequestException('A lesson does not take a delivery file');
        }
        if (a.deliveryDate > new Date()) {
          throw new BadRequestException(
            'You can mark the lesson as done only after its scheduled time',
          );
        }
      } else {
        if (!file) {
          throw new BadRequestException('A delivery file is required for a service');
        }
        await verifyDeliveryFile(file);
      }

      const days = await this.settings.getInt('AUTO_CONFIRM_DAYS');

      await this.moveStatus(this.prisma, a.id, 'ACTIVE', {
        status: 'DELIVERED',
        deliveredAt: new Date(),
        autoConfirmAt: new Date(Date.now() + days * DAY_MS),
        deliveryNote: dto.note || null,
        ...(file
          ? {
              deliveryFileKey: file.filename,
              deliveryFileName: cleanOriginalName(file.originalname),
              deliveryFileMime: file.mimetype,
              deliveryFileSize: file.size,
            }
          : {}),
      });
    } catch (e) {
      // لا نترك ملفاً يتيماً على القرص عند أي فشل
      if (file) await removeFile(file.path);
      throw e;
    }
    return this.findOne(providerId, id);
  }

  // الطالب: تأكيد الاستلام (أو حضور الدرس)
  async confirm(studentId: number, id: number) {
    const a = await this.getParty(id, studentId, 'student');

    await this.prisma.$transaction(async (tx) => {
      await this.moveStatus(tx, a.id, 'DELIVERED', {
        status: 'COMPLETED',
        completedAt: new Date(),
      });
      await this.hours.settle(tx, a, a.hours);
    });
    return this.findOne(studentId, id);
  }

  // إلغاء: المقدم قبل التسليم، أو الطالب بعد انتهاء الموعد (موعد التسليم أو موعد الجلسة)
  async cancel(userId: number, id: number) {
    const a = await this.prisma.agreement.findUnique({ where: { id } });
    if (!a || (a.studentId !== userId && a.providerId !== userId)) {
      throw new NotFoundException('Agreement not found');
    }

    if (a.studentId === userId && a.deliveryDate > new Date()) {
      throw new BadRequestException(
        'You can cancel only after the delivery date has passed',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await this.moveStatus(tx, a.id, 'ACTIVE', { status: 'CANCELLED' });
      await this.hours.settle(tx, a, 0);
    });
    return this.findOne(userId, id);
  }

  async list(userId: number, q: ListAgreementsDto) {
    const where: Prisma.AgreementWhereInput = {
      OR: [{ studentId: userId }, { providerId: userId }],
      status: q.status,
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.agreement.findMany({
        where,
        include: agreementInclude,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.agreement.count({ where }),
    ]);
    return {
      items: rows.map((a) => this.present(userId, a)),
      meta: {
        page: q.page,
        limit: q.limit,
        total,
        totalPages: Math.ceil(total / q.limit),
      },
    };
  }

  async findOne(userId: number, id: number) {
    const a = await this.prisma.agreement.findUnique({
      where: { id },
      include: agreementInclude,
    });
    if (!a || (a.studentId !== userId && a.providerId !== userId)) {
      throw new NotFoundException('Agreement not found');
    }
    return this.present(userId, a);
  }

  // تحميل ملف التسليم: الطالب أو المقدم أو الأدمن فقط
  async getDeliveryFile(user: AuthUser, id: number) {
    const a = await this.prisma.agreement.findUnique({
      where: { id },
      select: {
        studentId: true,
        providerId: true,
        deliveryFileKey: true,
        deliveryFileName: true,
        deliveryFileMime: true,
        deliveryFileSize: true,
      },
    });
    const isParty = !!a && (a.studentId === user.id || a.providerId === user.id);
    if (!a || (user.role !== 'ADMIN' && !isParty)) {
      throw new NotFoundException('Agreement not found');
    }
    if (!a.deliveryFileKey) {
      throw new NotFoundException('This agreement has no delivery file');
    }

    // basename يمنع أي محاولة للخروج من مجلد التسليمات
    const path = join(DELIVERY_DIR, basename(a.deliveryFileKey));
    try {
      await access(path);
    } catch {
      throw new NotFoundException('The delivery file is missing on the server');
    }

    const name = a.deliveryFileName ?? 'delivery';
    return new StreamableFile(createReadStream(path), {
      type: a.deliveryFileMime ?? 'application/octet-stream',
      disposition: `attachment; filename="delivery"; filename*=UTF-8''${encodeURIComponent(name)}`,
      length: a.deliveryFileSize ?? undefined,
    });
  }

  // تُستدعى من المهمة المجدولة: تأكيد استلام تلقائي بعد انتهاء المهلة
  async autoConfirmDue() {
    const due = await this.prisma.agreement.findMany({
      where: { status: 'DELIVERED', autoConfirmAt: { lte: new Date() } },
    });

    let confirmed = 0;
    for (const a of due) {
      try {
        await this.prisma.$transaction(async (tx) => {
          await this.moveStatus(tx, a.id, 'DELIVERED', {
            status: 'COMPLETED',
            completedAt: new Date(),
          });
          await this.hours.settle(tx, a, a.hours);
        });
        confirmed++;
      } catch (e) {
        // Conflict = الطالب أكد أو اعترض في نفس اللحظة، وهذا طبيعي
        if (!(e instanceof ConflictException)) {
          this.logger.error(`Auto-confirm failed for agreement ${a.id}`, e as Error);
        }
      }
    }
    return confirmed;
  }

  // ---------- helpers ----------

  private async getParty(id: number, userId: number, side: 'student' | 'provider') {
    const a = await this.prisma.agreement.findUnique({ where: { id } });
    const ownerId = side === 'student' ? a?.studentId : a?.providerId;
    if (!a || ownerId !== userId) {
      throw new NotFoundException('Agreement not found');
    }
    return a;
  }

  private async moveStatus(
    db: Tx | PrismaService,
    id: number,
    from: AgreementStatus,
    data: Prisma.AgreementUpdateManyMutationInput,
  ) {
    const { count } = await db.agreement.updateMany({
      where: { id, status: from },
      data,
    });
    if (count === 0) {
      throw new ConflictException(
        `Action not allowed: agreement is not ${from}`,
      );
    }
  }

  // رقم هاتف الطرف الآخر ومكانه يظهران بعد الاتفاقية فقط، ومفتاح الملف الداخلي لا يُكشف أبداً
  private present(userId: number, a: AgreementFull) {
    const { deliveryFileKey, ...rest } = a;
    const showContact = a.status !== 'CANCELLED';
    const shape = (u: AgreementFull['student']) => {
      const { phone, location, ...others } = u;
      return showContact && u.id !== userId ? { ...others, phone, location } : others;
    };
    return {
      ...rest,
      hasDeliveryFile: !!deliveryFileKey,
      student: shape(a.student),
      provider: shape(a.provider),
    };
  }
}