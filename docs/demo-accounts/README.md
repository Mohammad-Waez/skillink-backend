# Skillink — Demo Accounts Reference

> مرجع حسابات التطوير والعرض التجريبي المستخرجة من `prisma/seed.ts` و`prisma/seed-demo.ts` على الفرع `main`.
>
> **تنبيه أمني:** هذه بيانات تجريبية وليست حسابات إنتاج. لا تستخدم كلمات المرور أدناه في بيئة حقيقية، ولا تعِد استخدام هذه الحسابات على خدمات أخرى.

## ملخص سريع

- حسابات المستخدمين العاديين التي ينشئها Demo Seed: **34**
- حسابات الشركات (حساب مالك الشركة بدور COMPANY): **4**
- حساب الإدارة الذي ينشئه Seed العادي: **1**
- الإجمالي المرجعي: **39 حساباً** (لا يحسب الموظفون مرتين؛ الموظفون ضمن المستخدمين العاديين).

## 1) Admin — Seed العادي

| الاسم | البريد | كلمة المرور | الدور |
|---|---|---|---|
| Admin | `admin@skillink.com` | `Admin@12345` | ADMIN |

يُنشأ هذا الحساب بواسطة `npm run seed` (أي `prisma/seed.ts`). ملف `seed-demo.ts` لا ينشئ Admin جديداً؛ سطر الملخص فيه يشير إلى حساب الإدارة الذي أنشأه الـ Seed العادي.

## 2) Demo Users

**كلمة المرور الموحدة لجميع الحسابات في هذا القسم:** `Pass1234`

| الاسم | البريد الإلكتروني | الدور | ارتباط الشركة | ملاحظات |
|---|---|---|---|---|
| Reem | `reem@test.com` | USER | — | نشط افتراضياً |
| Samer | `samer@test.com` | USER | — | نشط افتراضياً |
| Lina | `lina@demo.com` | USER | — | نشط افتراضياً |
| Omar | `omar@demo.com` | USER | — | نشط افتراضياً |
| Huda | `huda@demo.com` | USER | — | نشط افتراضياً |
| Khaled | `khaled@demo.com` | USER | — | نشط افتراضياً |
| Maya | `maya@demo.com` | USER | — | نشط افتراضياً |
| Yousef | `yousef@demo.com` | USER | — | نشط افتراضياً |
| Nour | `nour@demo.com` | USER | — | نشط افتراضياً |
| Fahad | `fahad@demo.com` | USER | — | نشط افتراضياً |
| Salma | `salma@demo.com` | USER | — | نشط افتراضياً |
| Tariq | `tariq@demo.com` | USER | — | نشط افتراضياً |
| Dana | `dana@demo.com` | USER | — | نشط افتراضياً |
| Rami | `rami@demo.com` | USER | — | نشط افتراضياً |
| Sara | `sara@demo.com` | USER | — | نشط افتراضياً |
| Majed | `majed@demo.com` | USER | — | نشط افتراضياً |
| Employee One | `emp1@test.com` | USER | Acme (موظف) | نشط افتراضياً |
| Employee Two | `emp2@test.com` | USER | Acme (موظف) | نشط افتراضياً |
| Kareem | `kareem@demo.com` | USER | — | نشط افتراضياً |
| Zain | `zain@demo.com` | USER | — | نشط افتراضياً |
| Laila | `laila@demo.com` | USER | — | نشط افتراضياً |
| Hassan | `hassan@demo.com` | USER | — | نشط افتراضياً |
| Abeer | `abeer@demo.com` | USER | — | نشط افتراضياً |
| Ziad | `ziad@demo.com` | USER | — | نشط افتراضياً |
| Mona | `mona@demo.com` | USER | — | نشط افتراضياً |
| Ibrahim | `ibrahim@demo.com` | USER | — | نشط افتراضياً |
| Rawan | `rawan@demo.com` | USER | — | نشط افتراضياً |
| Sultan | `sultan@demo.com` | USER | — | نشط افتراضياً |
| Reema | `reema@demo.com` | USER | — | نشط افتراضياً |
| Jood | `jood@demo.com` | USER | — | نشط افتراضياً |
| Newbie | `newbie@demo.com` | USER | — | ملف غير مكتمل |
| Ghost | `ghost@demo.com` | USER | — | معطّل |
| Lamis | `lamis@demo.com` | USER | — | عضوية Premium منتهية |
| Zaki | `zaki@demo.com` | USER | Delta Group (موظف) | نشط افتراضياً |

> ملاحظة: كل المستخدمين أعلاه يُنشؤون بدور `USER`. حسابا `emp1@test.com` و`emp2@test.com` موظفان لدى Acme، و`zaki@demo.com` موظف لدى Delta Group.

## 3) Company Accounts

هذه حسابات مالكي الشركات، وتُنشأ بدور `COMPANY`. كلمة المرور الموحدة: **`Pass1234`**.

| الشركة | بريد تسجيل الدخول | الهاتف | حالة الشركة |
|---|---|---|---|
| Acme | `acme@test.com` | `0551112233` | APPROVED |
| Nova Tech | `nova@demo.com` | `0551112244` | PENDING |
| Orbit Labs | `orbit@demo.com` | `0551112255` | REJECTED |
| Delta Group | `delta@demo.com` | `0551112266` | APPROVED |

## 4) أوامر التشغيل

```bash
# إنشاء الإعدادات والتصنيفات وحساب Admin
npm run seed

# فحص خطة البيانات التجريبية دون الكتابة إلى قاعدة البيانات
npm run seed:demo:dry

# إدخال بيانات العرض التجريبي
npm run seed:demo
```

ينبغي تشغيل الـ Seed العادي أولاً. الـ Demo Seed يقرأ إعدادات المنصة منه، ويوقف الإدخال إذا وجد حساب `reem@test.com` موجوداً مسبقاً؛ لإعادة بناء بيانات العرض من الصفر، اتبع إجراء إعادة ضبط قاعدة البيانات المعتمد في بيئة التطوير فقط.

## 5) نقاط مهمة عند تجربة الواجهات

- **Admin:** `admin@skillink.com` / `Admin@12345`
- **مستخدم عادي أساسي:** `reem@test.com` / `Pass1234`
- **مستخدم لديه نشاط وتقييمات وعضوية Premium:** `samer@test.com` / `Pass1234`
- **شركة معتمدة:** `acme@test.com` / `Pass1234`
- **شركة قيد المراجعة:** `nova@demo.com` / `Pass1234`
- **شركة مرفوضة:** `orbit@demo.com` / `Pass1234`
- **شركة باقتها منتهية:** `delta@demo.com` / `Pass1234`

---
المصدر: `prisma/seed.ts`, `prisma/seed-demo.ts`, `package.json`.
