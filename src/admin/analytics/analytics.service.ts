import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import type { Cache } from 'cache-manager';
import { PrismaService } from '../../prisma/prisma.service.js';

const TTL_MS = 60_000;

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  private async cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const hit = await this.cache.get<T>(key);
    if (hit) return hit;
    const value = await fn();
    await this.cache.set(key, value, TTL_MS);
    return value;
  }

  // ---------- مؤشرات الأداء (KPIs) ----------
  overview() {
    return this.cached('analytics:overview', async () => {
      const now = new Date();
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      const [
        totalUsers,
        newUsers7d,
        byStatus,
        disputesTotal,
        openDisputes,
        transferred,
        revenue,
        rating,
        premiumActive,
        companiesApproved,
      ] = await Promise.all([
        this.prisma.user.count({ where: { role: 'USER' } }),
        this.prisma.user.count({ where: { role: 'USER', createdAt: { gte: weekAgo } } }),
        this.prisma.agreement.groupBy({ by: ['status'], _count: { _all: true } }),
        this.prisma.dispute.count(),
        this.prisma.dispute.count({ where: { status: { not: 'RESOLVED' } } }),
        this.prisma.hourTransaction.aggregate({
          where: { type: 'TRANSFER', amount: { gt: 0 } },
          _sum: { amount: true },
        }),
        this.prisma.payment.aggregate({ _sum: { amount: true } }),
        this.prisma.rating.aggregate({ _avg: { stars: true }, _count: { _all: true } }),
        this.prisma.user.count({
          where: {
            role: 'USER',
            OR: [
              { untilPremium: { gt: now } },
              { company: { is: { status: 'APPROVED', packageExpiresAt: { gt: now } } } },
            ],
          },
        }),
        this.prisma.company.count({ where: { status: 'APPROVED' } }),
      ]);

      const count = (s: string) =>
        byStatus.find((x) => x.status === s)?._count._all ?? 0;
      const totalAgreements = byStatus.reduce((n, x) => n + x._count._all, 0);
      const completed = count('COMPLETED');
      const finished = completed + count('CANCELLED');
      const hoursTransferred = transferred._sum.amount ?? 0;

      return {
        totalUsers,
        newUsers7d,
        totalAgreements,
        activeAgreements: count('ACTIVE') + count('DELIVERED'),
        completedAgreements: completed,
        completionRate: finished ? Number((completed / finished).toFixed(3)) : null,
        hoursTransferred,
        avgHoursPerAgreement: completed ? Number((hoursTransferred / completed).toFixed(2)) : null,
        revenue: Number(revenue._sum.amount ?? 0),
        ratingAverage: rating._avg.stars ? Number(rating._avg.stars.toFixed(2)) : null,
        ratingCount: rating._count._all,
        openDisputes,
        disputeRate: totalAgreements ? Number((disputesTotal / totalAgreements).toFixed(3)) : null,
        premiumActive,
        companiesApproved,
      };
    });
  }

  // ---------- سلاسل زمنية يومية (تملأ الأيام الفارغة بصفر) ----------
  timeseries(days: number) {
    return this.cached(`analytics:timeseries:${days}`, async () => {
      return this.prisma.$queryRaw<
        Array<{
          date: string;
          newUsers: number;
          requests: number;
          completedAgreements: number;
          hoursTransferred: number;
          revenue: number;
        }>
      >`
        WITH days AS (
          SELECT generate_series(
            date_trunc('day', now() AT TIME ZONE 'UTC') - (${days}::int - 1) * interval '1 day',
            date_trunc('day', now() AT TIME ZONE 'UTC'),
            interval '1 day'
          ) AS d
        )
        SELECT
          to_char(d, 'YYYY-MM-DD') AS date,
          (SELECT COUNT(*)::int FROM users u
            WHERE u.role = 'USER' AND date_trunc('day', u."createdAt") = d) AS "newUsers",
          (SELECT COUNT(*)::int FROM requests r
            WHERE date_trunc('day', r."createdAt") = d) AS "requests",
          (SELECT COUNT(*)::int FROM agreements a
            WHERE a.status = 'COMPLETED' AND date_trunc('day', a."completedAt") = d) AS "completedAgreements",
          (SELECT COALESCE(SUM(t.amount), 0)::int FROM transactions_hour t
            WHERE t.type = 'TRANSFER' AND t.amount > 0
              AND date_trunc('day', t."createdAt") = d) AS "hoursTransferred",
          (SELECT COALESCE(SUM(p.amount), 0)::float8 FROM payments p
            WHERE date_trunc('day', p."createdAt") = d) AS "revenue"
        FROM days
        ORDER BY d
      `;
    });
  }

  // ---------- العرض والطلب لكل تصنيف ----------
  categories() {
    return this.cached('analytics:categories', async () => {
      const rows = await this.prisma.$queryRaw<
        Array<{
          id: number;
          name: string;
          offers: number;
          wants: number;
          completedAgreements: number;
          hoursTraded: number;
        }>
      >`
        SELECT c.id, c.name,
          COALESCE(o.cnt, 0)::int AS offers,
          COALESCE(w.cnt, 0)::int AS wants,
          COALESCE(g.cnt, 0)::int AS "completedAgreements",
          COALESCE(g.hrs, 0)::int AS "hoursTraded"
        FROM categories c
        LEFT JOIN (
          SELECT "categoryId", COUNT(*) AS cnt FROM skills_user
          WHERE kind = 'OFFER' AND "isActive" GROUP BY "categoryId"
        ) o ON o."categoryId" = c.id
        LEFT JOIN (
          SELECT "categoryId", COUNT(*) AS cnt FROM skills_user
          WHERE kind = 'WANT' AND "isActive" GROUP BY "categoryId"
        ) w ON w."categoryId" = c.id
        LEFT JOIN (
          SELECT s."categoryId", COUNT(*) AS cnt, SUM(a.hours) AS hrs
          FROM agreements a
          JOIN requests r ON r.id = a."requestId"
          JOIN skills_user s ON s.id = r."skillId"
          WHERE a.status = 'COMPLETED'
          GROUP BY s."categoryId"
        ) g ON g."categoryId" = c.id
        ORDER BY (COALESCE(o.cnt, 0) + COALESCE(w.cnt, 0)) DESC, c.name
      `;
      // gap > 0: الطلب أكبر من العرض (تصنيف ناقص مقدمين)
      return rows.map((r) => ({ ...r, gap: r.wants - r.offers }));
    });
  }

  // ---------- توزيعات (للدوائر والأعمدة) ----------
  distributions() {
    return this.cached('analytics:distributions', async () => {
      const [agreements, requests, ratings, payments, decisions, sessions] =
        await Promise.all([
          this.prisma.agreement.groupBy({ by: ['status'], _count: { _all: true } }),
          this.prisma.request.groupBy({ by: ['status'], _count: { _all: true } }),
          this.prisma.rating.groupBy({ by: ['stars'], _count: { _all: true } }),
          this.prisma.payment.groupBy({
            by: ['type'],
            _sum: { amount: true },
            _count: { _all: true },
          }),
          this.prisma.dispute.groupBy({
            by: ['decision'],
            where: { status: 'RESOLVED' },
            _count: { _all: true },
          }),
          this.prisma.user.groupBy({
            by: ['sessionPreference'],
            where: { role: 'USER' },
            _count: { _all: true },
          }),
        ]);

      return {
        agreementsByStatus: agreements.map((x) => ({ name: x.status, value: x._count._all })),
        requestsByStatus: requests.map((x) => ({ name: x.status, value: x._count._all })),
        // دائماً 1..5 حتى لو فارغ
        ratingsByStars: [1, 2, 3, 4, 5].map((s) => ({
          name: String(s),
          value: ratings.find((x) => x.stars === s)?._count._all ?? 0,
        })),
        revenueByType: payments.map((x) => ({
          name: x.type,
          value: Number(x._sum.amount ?? 0),
          count: x._count._all,
        })),
        disputesByDecision: decisions.map((x) => ({
          name: x.decision ?? 'UNKNOWN',
          value: x._count._all,
        })),
        usersBySessionPreference: sessions.map((x) => ({
          name: x.sessionPreference,
          value: x._count._all,
        })),
      };
    });
  }
}