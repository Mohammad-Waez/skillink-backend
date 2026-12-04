import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

type Bundle = { count: number; ids: number[] };

const LIMIT = 5;

@Injectable()
export class PendingService {
  constructor(private readonly prisma: PrismaService) {}

  async forUser(userId: number) {
    const now = new Date();
    const latest = {
      take: LIMIT,
      orderBy: { createdAt: 'desc' as const },
      select: { id: true },
    };

    const bundle = async (
      count: Promise<number>,
      rows: Promise<{ id: number }[]>,
    ): Promise<Bundle> => {
      const [c, r] = await Promise.all([count, rows]);
      return { count: c, ids: r.map((x) => x.id) };
    };

    const receivedWhere = {
      providerId: userId,
      status: 'PENDING' as const,
      expiresAt: { gt: now },
    };
    const offersWhere = {
      studentId: userId,
      status: 'OFFERED' as const,
      expiresAt: { gt: now },
    };
    const toDeliverWhere = { providerId: userId, status: 'ACTIVE' as const };
    const toConfirmWhere = { studentId: userId, status: 'DELIVERED' as const };
    const overdueWhere = {
      studentId: userId,
      status: 'ACTIVE' as const,
      deliveryDate: { lt: now },
    };
    const disputeWhere = {
      status: 'AWAITING_PROVIDER' as const,
      replyDeadline: { gt: now },
      agreement: { providerId: userId },
    };
    const toRateWhere = {
      status: 'COMPLETED' as const,
      OR: [{ studentId: userId }, { providerId: userId }],
      ratings: { none: { raterId: userId } },
    };

    const [
      receivedRequests,
      offersToDecide,
      toDeliver,
      toConfirm,
      disputesToReply,
      overdueDeliveries,
      toRate,
    ] = await Promise.all([
      bundle(
        this.prisma.request.count({ where: receivedWhere }),
        this.prisma.request.findMany({ where: receivedWhere, ...latest }),
      ),
      bundle(
        this.prisma.request.count({ where: offersWhere }),
        this.prisma.request.findMany({ where: offersWhere, ...latest }),
      ),
      bundle(
        this.prisma.agreement.count({ where: toDeliverWhere }),
        this.prisma.agreement.findMany({ where: toDeliverWhere, ...latest }),
      ),
      bundle(
        this.prisma.agreement.count({ where: toConfirmWhere }),
        this.prisma.agreement.findMany({ where: toConfirmWhere, ...latest }),
      ),
      bundle(
        this.prisma.dispute.count({ where: disputeWhere }),
        this.prisma.dispute.findMany({ where: disputeWhere, ...latest }),
      ),
      bundle(
        this.prisma.agreement.count({ where: overdueWhere }),
        this.prisma.agreement.findMany({ where: overdueWhere, ...latest }),
      ),
      bundle(
        this.prisma.agreement.count({ where: toRateWhere }),
        this.prisma.agreement.findMany({ where: toRateWhere, ...latest }),
      ),
    ]);

    const total =
      receivedRequests.count +
      offersToDecide.count +
      toDeliver.count +
      toConfirm.count +
      disputesToReply.count +
      overdueDeliveries.count +
      toRate.count;

    return {
      total,
      receivedRequests,
      offersToDecide,
      toDeliver,
      toConfirm,
      disputesToReply,
      overdueDeliveries,
      toRate,
    };
  }
}