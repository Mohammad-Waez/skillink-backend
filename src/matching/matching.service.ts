import { BadRequestException, Injectable } from '@nestjs/common';
import { paginate } from '../common/dto/pagination.dto.js';
import {
  ARABIC_FROM,
  ARABIC_TO,
  normalizeArabic,
} from '../common/utils/arabic.util.js';
import { isPremiumActive } from '../common/utils/premium.util.js';
import { Prisma, SessionPreference } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { MatchQueryDto } from './dto/match-query.dto.js';
import { SearchQueryDto } from './dto/search-query.dto.js';

interface Filter {
  categoryIds?: number[];
  skillIds?: number[];
}

export interface MatchedSkill {
  skillId: number;
  description: string;
  category: { id: number; name: string };
  isPrimary: boolean;
}

@Injectable()
export class MatchingService {
  constructor(private readonly prisma: PrismaService) {}

  async suggestions(userId: number, q: MatchQueryDto) {
    const mine = await this.myCategories(userId);
    if (mine.wanted.length === 0) {
      return paginate([], q.page, q.limit);
    }
    return this.find(userId, { categoryIds: mine.wanted }, mine.offered, q);
  }

  async search(userId: number, q: SearchQueryDto) {
    const term = q.q ? normalizeArabic(q.q) : '';
    if (q.q && term.length < 2) {
      throw new BadRequestException('Search text is too short');
    }
    if (!q.categoryId && !term) {
      throw new BadRequestException('Provide categoryId or q');
    }

    if (q.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: q.categoryId },
      });
      if (!category || category.isHidden) {
        throw new BadRequestException('Category is not available');
      }
    }

    const skillIds = term ? await this.skillIdsByText(term) : undefined;
    if (skillIds && skillIds.length === 0) {
      return paginate([], q.page, q.limit);
    }

    const mine = await this.myCategories(userId);
    return this.find(
      userId,
      { categoryIds: q.categoryId ? [q.categoryId] : undefined, skillIds },
      mine.offered,
      q,
    );
  }

  // كل كلمة يجب أن تظهر في وصف المهارة أو اسم تصنيفها (بعد التطبيع العربي)
  private async skillIdsByText(term: string): Promise<number[]> {
    const conds = term.split(' ').map((t) => {
      const like = `%${t.replace(/[\\%_]/g, '\\$&')}%`;
      return Prisma.sql`(
        translate(lower(s.description), ${ARABIC_FROM}::text, ${ARABIC_TO}::text) LIKE ${like}
        OR translate(lower(c.name), ${ARABIC_FROM}::text, ${ARABIC_TO}::text) LIKE ${like}
      )`;
    });

    const rows = await this.prisma.$queryRaw<{ id: number }[]>(Prisma.sql`
      SELECT s.id
      FROM skills_user s
      JOIN categories c ON c.id = s."categoryId"
      WHERE s.kind = 'OFFER'
        AND s."isActive" = true
        AND c."isHidden" = false
        AND ${Prisma.join(conds, ' AND ')}
    `);
    return rows.map((r) => r.id);
  }

  private async myCategories(userId: number) {
    const skills = await this.prisma.skillUser.findMany({
      where: { userId, isActive: true },
      select: { kind: true, categoryId: true },
    });
    const ids = (kind: 'OFFER' | 'WANT') => [
      ...new Set(skills.filter((s) => s.kind === kind).map((s) => s.categoryId)),
    ];
    return { offered: ids('OFFER'), wanted: ids('WANT') };
  }

  private async find(
    userId: number,
    filter: Filter,
    myOfferedIds: number[],
    q: MatchQueryDto,
  ) {
    const sessionFilter = q.sessionType
      ? {
          sessionPreference: {
            in: ['BOTH', q.sessionType] as SessionPreference[],
          },
        }
      : {};

    const skills = await this.prisma.skillUser.findMany({
      where: {
        kind: 'OFFER',
        isActive: true,
        ...(filter.categoryIds ? { categoryId: { in: filter.categoryIds } } : {}),
        ...(filter.skillIds ? { id: { in: filter.skillIds } } : {}),
        category: { isHidden: false },
        user: {
          id: { not: userId },
          role: 'USER',
          isActive: true,
          ...sessionFilter,
        },
      },
      select: {
        id: true,
        description: true,
        isPrimary: true,
        category: { select: { id: true, name: true } },
        user: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            sessionPreference: true,
            location: true,
            untilPremium: true,
            company: { select: { status: true, packageExpiresAt: true } },
          },
        },
      },
    });

    if (skills.length === 0) return paginate([], q.page, q.limit);

    // ---------- تجميع: نتيجة واحدة لكل شخص ----------
    const people = new Map<
      number,
      { user: (typeof skills)[number]['user']; matched: MatchedSkill[] }
    >();
    for (const s of skills) {
      const entry = people.get(s.user.id) ?? { user: s.user, matched: [] };
      entry.matched.push({
        skillId: s.id,
        description: s.description,
        category: s.category,
        isPrimary: s.isPrimary,
      });
      people.set(s.user.id, entry);
    }

    const providerIds = [...people.keys()];

    const [mutualRows, ratingRows] = await Promise.all([
      myOfferedIds.length
        ? this.prisma.skillUser.findMany({
            where: {
              userId: { in: providerIds },
              kind: 'WANT',
              isActive: true,
              categoryId: { in: myOfferedIds },
            },
            select: { userId: true },
            distinct: ['userId'],
          })
        : Promise.resolve([] as { userId: number }[]),
      this.prisma.rating.groupBy({
        by: ['ratedId'],
        where: { ratedId: { in: providerIds } },
        _avg: { stars: true },
        _count: { _all: true },
      }),
    ]);

    const mutual = new Set(mutualRows.map((r) => r.userId));
    const ratings = new Map(
      ratingRows.map((r) => [
        r.ratedId,
        { avg: r._avg.stars, count: r._count._all },
      ]),
    );

    const results = [...people.values()].map(({ user, matched }) => {
      // المهارة الرئيسية للعرض: الأساسية إن كانت ضمن المطابقة، وإلا الأقدم
      const matchedSkills = [...matched].sort(
        (a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.skillId - b.skillId,
      );
      const main = matchedSkills[0];
      const rating = ratings.get(user.id);
      const avg = rating?.avg != null ? Number(rating.avg.toFixed(2)) : null;

      return {
        skillId: main.skillId,
        description: main.description,
        category: main.category,
        matchedSkills,
        isMutual: mutual.has(user.id),
        isVerified: isPremiumActive(user),
        ratingAverage: avg,
        ratingCount: rating?.count ?? 0,
        user: {
          id: user.id,
          name: user.name,
          avatarUrl: user.avatarUrl,
          sessionPreference: user.sessionPreference,
          location: user.location,
        },
      };
    });

    results.sort(
      (a, b) =>
        Number(b.isMutual) - Number(a.isMutual) ||
        Number(b.isVerified) - Number(a.isVerified) ||
        (b.ratingAverage ?? -1) - (a.ratingAverage ?? -1) ||
        b.ratingCount - a.ratingCount ||
        a.user.id - b.user.id,
    );

    return paginate(results, q.page, q.limit);
  }
}