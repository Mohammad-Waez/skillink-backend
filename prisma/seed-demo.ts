/**
 * Skillink demo data (v2).
 *   npm run seed:demo          -> يكتب البيانات في القاعدة (بعد migrate reset + db seed)
 *   npm run seed:demo:dry      -> يبني الخطة ويفحصها ويطبع ملخصاً بدون أي اتصال بالقاعدة
 *
 * الخطة (Plan) تُبنى أولاً في الذاكرة وتُفحص (أرصدة، تواريخ، قيود)، ثم تُكتب.
 * الأرصدة والمحجوز تُحسب من سجل الحركات، وأي نقص يُغطّى بعمليات شراء تلقائية.
 */

type Role = 'USER' | 'COMPANY';
type Pref = 'ONLINE' | 'IN_PERSON' | 'BOTH';
type Session = 'ONLINE' | 'IN_PERSON';
type AStatus = 'ACTIVE' | 'DELIVERED' | 'COMPLETED' | 'CANCELLED' | 'DISPUTED';
type RStatus = 'PENDING' | 'OFFERED' | 'REJECTED' | 'ACCEPTED' | 'CANCELLED' | 'EXPIRED';
type TxType = 'GIFT' | 'PURCHASE' | 'RESERVE' | 'TRANSFER' | 'REFUND' | 'MONTHLY_GRANT';
type PayType = 'SUBSCRIPTION' | 'HOURS' | 'COMPANY_PACKAGE';
type CompanyStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

const PASSWORD = 'Pass1234';
const DAY = 86_400_000;
const HOUR = 3_600_000;

interface Cfg {
  gift: number;
  hourPrice: number;
  premiumPrice: number;
  packagePrice: number;
  monthly: number;
  premiumDays: number;
}
const DEFAULT_CFG: Cfg = { gift: 2, hourPrice: 2, premiumPrice: 10, packagePrice: 100, monthly: 2, premiumDays: 30 };

// ---------------------------------------------------------------- الفئات
const CATEGORIES = ['لغات', 'تصميم', 'طبخ', 'عزف', 'برمجة', 'خياطة', 'تصوير', 'ترجمة'];
const HIDDEN_CATEGORIES = ['تسويق']; // مخفي، لتجربة شاشة الأدمن

// ---------------------------------------------------------------- المستخدمون
interface UserSpec {
  key: string; name: string; email: string; phone: string; pref: Pref; city: string;
  joined: number; // قبل كم يوم سجّل
  offers: [string, string][]; wants: [string, string][];
  buy?: number; company?: string; premiumPaidAgo?: number; disabled?: boolean;
}

const USERS: UserSpec[] = [
  { key: 'reem', name: 'Reem', email: 'reem@test.com', phone: '0501234567', pref: 'BOTH', city: 'Riyadh', joined: 30, buy: 0,
    offers: [['لغات', 'تعليم الإنجليزية للمبتدئين والمتوسطين']],
    wants: [['تصميم', 'هوية بصرية لمشروعي الناشئ'], ['عزف', 'تعلّم العود من الصفر'], ['تصوير', 'تصوير منتجاتي لمتجري']] },
  { key: 'samer', name: 'Samer', email: 'samer@test.com', phone: '0507654321', pref: 'ONLINE', city: 'Riyadh', joined: 30, premiumPaidAgo: 10,
    offers: [['تصميم', 'تصميم الهوية البصرية والشعارات'], ['تصوير', 'تصوير المنتجات للمتاجر الصغيرة']],
    wants: [['لغات', 'تحسين محادثتي بالإنجليزية']] },
  { key: 'lina', name: 'Lina', email: 'lina@demo.com', phone: '0500000003', pref: 'ONLINE', city: 'Dammam', joined: 28,
    offers: [['برمجة', 'بناء مواقع وتطبيقات بـ React'], ['ترجمة', 'ترجمة تقنية من الإنجليزية إلى العربية']],
    wants: [['طبخ', 'تعلّم الأكلات الشرقية']] },
  { key: 'omar', name: 'Omar', email: 'omar@demo.com', phone: '0500000004', pref: 'IN_PERSON', city: 'Jeddah', joined: 28,
    offers: [['طبخ', 'الأكلات الشرقية والحلويات']], wants: [['برمجة', 'أساسيات البرمجة']] },
  { key: 'huda', name: 'Huda', email: 'huda@demo.com', phone: '0500000005', pref: 'BOTH', city: 'Riyadh', joined: 27,
    offers: [['عزف', 'تعليم العود من الصفر']], wants: [['لغات', 'الإنجليزية للسفر']] },
  { key: 'khaled', name: 'Khaled', email: 'khaled@demo.com', phone: '0500000006', pref: 'ONLINE', city: 'Riyadh', joined: 27, premiumPaidAgo: 5,
    offers: [['لغات', 'الفرنسية للمبتدئين']], wants: [['عزف', 'العزف على الغيتار']] },
  { key: 'maya', name: 'Maya', email: 'maya@demo.com', phone: '0500000007', pref: 'IN_PERSON', city: 'Jeddah', joined: 26,
    offers: [['خياطة', 'تفصيل وتعديل الملابس']], wants: [['تصميم', 'تصميم شعار لمشغلي']] },
  { key: 'yousef', name: 'Yousef', email: 'yousef@demo.com', phone: '0500000008', pref: 'ONLINE', city: 'Riyadh', joined: 26,
    offers: [['برمجة', 'Node.js وقواعد البيانات']],
    wants: [['تصميم', 'تصميم واجهة لتطبيقي'], ['لغات', 'الإنجليزية للأعمال']] },
  { key: 'nour', name: 'Nour', email: 'nour@demo.com', phone: '0500000009', pref: 'ONLINE', city: 'Khobar', joined: 25,
    offers: [['تصميم', 'تصميم واجهات المستخدم UI/UX']], wants: [['برمجة', 'تعلّم React']] },
  { key: 'fahad', name: 'Fahad', email: 'fahad@demo.com', phone: '0500000010', pref: 'BOTH', city: 'Riyadh', joined: 25,
    offers: [['عزف', 'الغيتار الكلاسيكي']], wants: [['طبخ', 'تعلّم الخبز المنزلي']] },
  { key: 'salma', name: 'Salma', email: 'salma@demo.com', phone: '0500000011', pref: 'IN_PERSON', city: 'Dammam', joined: 24,
    offers: [['طبخ', 'المعجنات والخبز المنزلي']], wants: [['خياطة', 'خياطة أساسية']] },
  { key: 'tariq', name: 'Tariq', email: 'tariq@demo.com', phone: '0500000012', pref: 'ONLINE', city: 'Riyadh', joined: 24,
    offers: [['لغات', 'الإنجليزية للأعمال والمقابلات'], ['ترجمة', 'ترجمة قانونية وتجارية']],
    wants: [['برمجة', 'تحليل البيانات']] },
  { key: 'dana', name: 'Dana', email: 'dana@demo.com', phone: '0500000013', pref: 'ONLINE', city: 'Jeddah', joined: 23, premiumPaidAgo: 3,
    offers: [['تصميم', 'تصميم المحتوى لمواقع التواصل'], ['تصوير', 'تصوير ومونتاج فيديو قصير']],
    wants: [['عزف', 'تعلّم البيانو']] },
  { key: 'rami', name: 'Rami', email: 'rami@demo.com', phone: '0500000014', pref: 'BOTH', city: 'Riyadh', joined: 23,
    offers: [['خياطة', 'التطريز اليدوي']], wants: [['لغات', 'الإنجليزية للمحادثة']] },
  { key: 'sara', name: 'Sara', email: 'sara@demo.com', phone: '0500000015', pref: 'ONLINE', city: 'Riyadh', joined: 22,
    offers: [['برمجة', 'تحليل البيانات بـ Python']],
    wants: [['طبخ', 'المعجنات'], ['خياطة', 'تعديل الملابس']] },
  { key: 'majed', name: 'Majed', email: 'majed@demo.com', phone: '0500000016', pref: 'BOTH', city: 'Dammam', joined: 22,
    offers: [['عزف', 'البيانو للمبتدئين']], wants: [['برمجة', 'تطوير المواقع']] },
  { key: 'emp1', name: 'Employee One', email: 'emp1@test.com', phone: '0500000017', pref: 'ONLINE', city: 'Riyadh', joined: 20, buy: 0, company: 'acme',
    offers: [['برمجة', 'اختبار البرمجيات']], wants: [['لغات', 'الإنجليزية للعمل']] },
  { key: 'emp2', name: 'Employee Two', email: 'emp2@test.com', phone: '0500000018', pref: 'ONLINE', city: 'Riyadh', joined: 20, buy: 0, company: 'acme',
    offers: [['تصميم', 'تصميم العروض التقديمية']], wants: [['طبخ', 'الطبخ الصحي']] },
  { key: 'kareem', name: 'Kareem', email: 'kareem@demo.com', phone: '0500000019', pref: 'ONLINE', city: 'Riyadh', joined: 19,
    offers: [['ترجمة', 'ترجمة عربي إنجليزي للمستندات'], ['لغات', 'الألمانية للمبتدئين']],
    wants: [['تصوير', 'تصوير سيرتي المهنية']] },
  { key: 'zain', name: 'Zain', email: 'zain@demo.com', phone: '0500000020', pref: 'BOTH', city: 'Jeddah', joined: 18,
    offers: [['تصوير', 'تصوير المناسبات والبورتريه'], ['تصميم', 'تصميم دعوات ورقية ورقمية']],
    wants: [['خياطة', 'تفصيل فستان']] },
  { key: 'laila', name: 'Laila', email: 'laila@demo.com', phone: '0500000021', pref: 'IN_PERSON', city: 'Khobar', joined: 16,
    offers: [['طبخ', 'الأكلات اللبنانية والمقبلات']], wants: [['تصوير', 'تصوير أطباقي لحساب الطبخ']] },
  { key: 'hassan', name: 'Hassan', email: 'hassan@demo.com', phone: '0500000022', pref: 'ONLINE', city: 'Riyadh', joined: 15,
    offers: [['برمجة', 'تطوير تطبيقات الجوال بـ Flutter']], wants: [['ترجمة', 'ترجمة وثائق تقنية']] },
  { key: 'abeer', name: 'Abeer', email: 'abeer@demo.com', phone: '0500000023', pref: 'BOTH', city: 'Dammam', joined: 14,
    offers: [['عزف', 'الإيقاع والطبلة']], wants: [['تصميم', 'تصميم هوية لفرقتي']] },
  { key: 'ziad', name: 'Ziad', email: 'ziad@demo.com', phone: '0500000024', pref: 'ONLINE', city: 'Riyadh', joined: 12,
    offers: [['لغات', 'الإسبانية للمبتدئين']], wants: [['برمجة', 'أساسيات البرمجة']] },
  { key: 'mona', name: 'Mona', email: 'mona@demo.com', phone: '0500000025', pref: 'IN_PERSON', city: 'Jeddah', joined: 10,
    offers: [['خياطة', 'الخياطة العصرية وتصميم الأزياء']], wants: [['طبخ', 'الطبخ المنزلي']] },
  { key: 'ibrahim', name: 'Ibrahim', email: 'ibrahim@demo.com', phone: '0500000026', pref: 'ONLINE', city: 'Riyadh', joined: 8,
    offers: [['برمجة', 'الأمن السيبراني للمبتدئين']], wants: [['لغات', 'الفرنسية للسفر']] },
  { key: 'rawan', name: 'Rawan', email: 'rawan@demo.com', phone: '0500000027', pref: 'BOTH', city: 'Khobar', joined: 6,
    offers: [['تصوير', 'تصوير المنتجات والطعام']], wants: [['طبخ', 'تحضير الحلويات']] },
  { key: 'sultan', name: 'Sultan', email: 'sultan@demo.com', phone: '0500000028', pref: 'ONLINE', city: 'Riyadh', joined: 5,
    offers: [['لغات', 'اللغة الصينية للمبتدئين']], wants: [['تصميم', 'شعار لمتجري']] },
  { key: 'reema', name: 'Reema', email: 'reema@demo.com', phone: '0500000029', pref: 'ONLINE', city: 'Jeddah', joined: 3,
    offers: [['تصميم', 'تصميم الإنفوجرافيك']], wants: [['لغات', 'الإنجليزية للأعمال']] },
  { key: 'jood', name: 'Jood', email: 'jood@demo.com', phone: '0500000030', pref: 'BOTH', city: 'Riyadh', joined: 2,
    offers: [['عزف', 'الكمان للمبتدئين']], wants: [['تصوير', 'تصوير بورتريه شخصي']] },
  // حالات خاصة
  { key: 'newbie', name: 'Newbie', email: 'newbie@demo.com', phone: '0500000031', pref: 'ONLINE', city: 'Riyadh', joined: 1, buy: 0,
    offers: [], wants: [['لغات', 'أريد تعلّم الإنجليزية']] }, // ملف غير مكتمل وبلا نشاط
  { key: 'ghost', name: 'Ghost', email: 'ghost@demo.com', phone: '0500000032', pref: 'ONLINE', city: 'Riyadh', joined: 25, buy: 0, disabled: true,
    offers: [['تصميم', 'تصميم أغلفة الكتب']], wants: [] }, // حساب معطّل
  { key: 'lamis', name: 'Lamis', email: 'lamis@demo.com', phone: '0500000033', pref: 'BOTH', city: 'Riyadh', joined: 40, premiumPaidAgo: 35,
    offers: [['ترجمة', 'ترجمة أدبية وإعلامية']], wants: [['تصوير', 'صور لمدونتي']] }, // عضوية منتهية
  { key: 'zaki', name: 'Zaki', email: 'zaki@demo.com', phone: '0500000034', pref: 'ONLINE', city: 'Riyadh', joined: 30, company: 'delta',
    offers: [['برمجة', 'تطوير الواجهات الخلفية']], wants: [['لغات', 'الألمانية للعمل']] }, // موظف شركة باقتها منتهية
];

// ---------------------------------------------------------------- الشركات
interface CompanySpec {
  key: string; name: string; email: string; phone: string; status: CompanyStatus;
  created: number; paidAgo?: number; lastGrantAgo?: number;
}
const COMPANIES: CompanySpec[] = [
  { key: 'acme', name: 'Acme', email: 'acme@test.com', phone: '0551112233', status: 'APPROVED', created: 30, paidAgo: 10, lastGrantAgo: 10 },
  { key: 'nova', name: 'Nova Tech', email: 'nova@demo.com', phone: '0551112244', status: 'PENDING', created: 2 },
  { key: 'orbit', name: 'Orbit Labs', email: 'orbit@demo.com', phone: '0551112255', status: 'REJECTED', created: 8 },
  { key: 'delta', name: 'Delta Group', email: 'delta@demo.com', phone: '0551112266', status: 'APPROVED', created: 45, paidAgo: 32, lastGrantAgo: 29 },
];

// ---------------------------------------------------------------- السيناريوهات
interface Sc {
  s: string; p: string; cat: string; h: number; st: AStatus; start: number; desc: string;
  days?: number; ses?: Session; del?: number; end?: number; share?: number;
  disp?: 'awaiting' | 'open' | 'resolved'; dispAgo?: number;
  r?: [number, string?]; pr?: [number, string?]; // r: الطالب يقيّم المقدم، pr: المقدم يقيّم الطالب
}
const SCEN: Sc[] = [
  // ----- مكتملة (القصة الأساسية) -----
  { s: 'reem', p: 'samer', cat: 'تصميم', h: 2, st: 'COMPLETED', start: 20, del: 13, end: 12, desc: 'أريد شعاراً وهوية بصرية لمشروعي', r: [5, 'عمل احترافي وسريع'], pr: [5, 'طالبة متعاونة'] },
  { s: 'samer', p: 'reem', cat: 'لغات', h: 2, st: 'COMPLETED', start: 11, del: 7, end: 6, desc: 'دروس إنجليزية للمحادثة', r: [4, 'شرح واضح'], pr: [5] },
  { s: 'omar', p: 'lina', cat: 'برمجة', h: 3, st: 'COMPLETED', start: 18, del: 11, end: 10, desc: 'موقع تعريفي لمطعمي', r: [5, 'ممتاز'] },
  { s: 'lina', p: 'omar', cat: 'طبخ', h: 2, st: 'COMPLETED', start: 9, del: 6, end: 5, ses: 'IN_PERSON', desc: 'دروس في الكنافة والمعمول', r: [5, 'تعلمت الكثير'] },
  { s: 'huda', p: 'khaled', cat: 'لغات', h: 2, st: 'COMPLETED', start: 16, del: 15, end: 14, desc: 'أساسيات اللغة الفرنسية', r: [5], pr: [4] },
  { s: 'khaled', p: 'huda', cat: 'عزف', h: 2, st: 'COMPLETED', start: 8, del: 5, end: 4, desc: 'دروس العود للمبتدئين', r: [5, 'معلمة صبورة'] },
  { s: 'dana', p: 'fahad', cat: 'عزف', h: 2, st: 'COMPLETED', start: 22, del: 19, end: 18, desc: 'مقدمة في الغيتار', r: [4] },
  { s: 'majed', p: 'yousef', cat: 'برمجة', h: 2, st: 'COMPLETED', start: 7, del: 4, end: 3, desc: 'مراجعة مشروعي الدراسي', r: [5, 'مفيد جداً'] },
  { s: 'salma', p: 'maya', cat: 'خياطة', h: 2, st: 'COMPLETED', start: 14, del: 10, end: 9, ses: 'IN_PERSON', desc: 'تعديل فستان وتقصيره', r: [4] },
  // ----- نزاع حُسم بالتقسيم: 4 ساعات، للمقدم ساعتان -----
  { s: 'rami', p: 'tariq', cat: 'لغات', h: 4, st: 'COMPLETED', share: 2, disp: 'resolved', start: 22, del: 17, end: 15, desc: 'تحضير لمقابلة عمل بالإنجليزية', r: [2, 'لم يكمل المطلوب'] },
  // ----- نزاع حُسم لصالح المقدم -----
  { s: 'zain', p: 'dana', cat: 'تصميم', h: 2, st: 'COMPLETED', disp: 'resolved', start: 14, del: 11, end: 10, desc: 'تصميم دعوة حفل تخرج', r: [3, 'التسليم تأخر'] },
  // ----- سامر: عضو موثوق وخبير (22 ساعة، متوسط تقييم 4.8) -----
  { s: 'maya', p: 'samer', cat: 'تصميم', h: 1, st: 'COMPLETED', start: 25, del: 24, end: 23, desc: 'بطاقة أعمال', r: [5] },
  { s: 'yousef', p: 'samer', cat: 'تصميم', h: 1, st: 'COMPLETED', start: 24, del: 23, end: 22, desc: 'غلاف لمنشور', r: [5] },
  { s: 'fahad', p: 'samer', cat: 'تصميم', h: 1, st: 'COMPLETED', start: 23, del: 22, end: 21, desc: 'شعار صغير', r: [4] },
  { s: 'majed', p: 'samer', cat: 'تصميم', h: 1, st: 'COMPLETED', start: 21, del: 20, end: 19, desc: 'هوية لقناة', r: [5] },
  { s: 'lina', p: 'samer', cat: 'تصميم', h: 2, st: 'COMPLETED', start: 19, del: 16, end: 15, desc: 'تصميم عرض تقديمي', r: [5] },
  { s: 'omar', p: 'samer', cat: 'تصميم', h: 2, st: 'COMPLETED', start: 17, del: 14, end: 13, desc: 'قائمة طعام مصممة', r: [5] },
  { s: 'huda', p: 'samer', cat: 'تصميم', h: 2, st: 'COMPLETED', start: 15, del: 12, end: 11, desc: 'بوستر لأمسية موسيقية', r: [5] },
  { s: 'khaled', p: 'samer', cat: 'تصميم', h: 2, st: 'COMPLETED', start: 13, del: 10, end: 9, desc: 'تصميم واجهة صفحة', r: [4] },
  { s: 'sara', p: 'samer', cat: 'تصوير', h: 2, st: 'COMPLETED', start: 12, del: 9, end: 8, desc: 'تصوير منتجات يدوية', r: [5] },
  { s: 'nour', p: 'samer', cat: 'تصوير', h: 2, st: 'COMPLETED', start: 10, del: 7, end: 6, desc: 'صور لمعرض أعمالي', r: [5] },
  { s: 'salma', p: 'samer', cat: 'تصميم', h: 2, st: 'COMPLETED', start: 9, del: 6, end: 5, desc: 'شعار لمخبزي', r: [5] },
  { s: 'tariq', p: 'samer', cat: 'تصوير', h: 2, st: 'COMPLETED', start: 8, del: 5, end: 4, desc: 'صور شخصية مهنية', r: [5] },
  // ----- مكتملة متنوعة -----
  { s: 'laila', p: 'zain', cat: 'تصوير', h: 2, st: 'COMPLETED', start: 11, del: 8, end: 7, ses: 'IN_PERSON', desc: 'تصوير أطباق مطبخي', r: [5], pr: [5] },
  { s: 'kareem', p: 'lina', cat: 'ترجمة', h: 2, st: 'COMPLETED', start: 15, del: 12, end: 11, desc: 'ترجمة ملف تقني', r: [4] },
  { s: 'hassan', p: 'kareem', cat: 'ترجمة', h: 1, st: 'COMPLETED', start: 10, del: 9, end: 8, desc: 'ترجمة وثيقة قصيرة', r: [5] },
  { s: 'tariq', p: 'lina', cat: 'برمجة', h: 3, st: 'COMPLETED', start: 16, del: 12, end: 11, desc: 'أتمتة تقارير بسيطة', r: [4] },
  { s: 'nour', p: 'yousef', cat: 'برمجة', h: 2, st: 'COMPLETED', start: 13, del: 10, end: 9, desc: 'أساسيات React', r: [5] },
  { s: 'emp1', p: 'tariq', cat: 'لغات', h: 2, st: 'COMPLETED', start: 12, del: 9, end: 8, desc: 'إنجليزية العمل', r: [4] },
  { s: 'emp2', p: 'omar', cat: 'طبخ', h: 2, st: 'COMPLETED', start: 11, del: 8, end: 7, ses: 'IN_PERSON', desc: 'وجبات صحية سريعة', r: [5] },
  { s: 'abeer', p: 'nour', cat: 'تصميم', h: 2, st: 'COMPLETED', start: 9, del: 6, end: 5, desc: 'هوية لفرقتي', r: [5] },
  { s: 'ziad', p: 'lina', cat: 'برمجة', h: 2, st: 'COMPLETED', start: 8, del: 6, end: 5, desc: 'مدخل إلى البرمجة', r: [3, 'الشرح سريع'] },
  { s: 'mona', p: 'salma', cat: 'طبخ', h: 2, st: 'COMPLETED', start: 7, del: 5, end: 4, ses: 'IN_PERSON', desc: 'وصفات منزلية', r: [5] },
  { s: 'ibrahim', p: 'khaled', cat: 'لغات', h: 2, st: 'COMPLETED', start: 6, del: 4, end: 3, desc: 'الفرنسية للسفر', r: [4] },
  { s: 'rawan', p: 'omar', cat: 'طبخ', h: 1, st: 'COMPLETED', start: 5, del: 4, end: 3, ses: 'IN_PERSON', desc: 'حلويات سريعة', r: [5] },
  { s: 'sultan', p: 'dana', cat: 'تصميم', h: 1, st: 'COMPLETED', start: 4, del: 3, end: 2, desc: 'شعار بسيط لمتجري', r: [5] },
  { s: 'reema', p: 'tariq', cat: 'لغات', h: 2, st: 'COMPLETED', start: 3, del: 2, end: 1, desc: 'إنجليزية الأعمال', r: [5] },
  { s: 'jood', p: 'zain', cat: 'تصوير', h: 1, st: 'COMPLETED', start: 2, del: 1, end: 1, desc: 'بورتريه شخصي', r: [4] },
  { s: 'zaki', p: 'kareem', cat: 'لغات', h: 2, st: 'COMPLETED', start: 18, del: 16, end: 15, desc: 'الألمانية للعمل', r: [4] },
  { s: 'maya', p: 'ghost', cat: 'تصميم', h: 1, st: 'COMPLETED', start: 20, del: 19, end: 18, desc: 'غلاف كتالوج', r: [5] },
  { s: 'hassan', p: 'lamis', cat: 'ترجمة', h: 1, st: 'COMPLETED', start: 12, del: 11, end: 10, desc: 'ترجمة نص تسويقي', r: [5] },
  { s: 'salma', p: 'rami', cat: 'خياطة', h: 1, st: 'COMPLETED', start: 13, del: 11, end: 10, ses: 'IN_PERSON', desc: 'تطريز على قطعة', r: [1, 'لم يلتزم بالموعد'] },
  // ----- ملغاة -----
  { s: 'fahad', p: 'omar', cat: 'طبخ', h: 2, st: 'CANCELLED', start: 12, end: 11, ses: 'IN_PERSON', desc: 'دروس خبز منزلي' },
  { s: 'yousef', p: 'dana', cat: 'تصميم', h: 1, st: 'CANCELLED', start: 16, end: 15, desc: 'تصميم شعار' },
  { s: 'rawan', p: 'dana', cat: 'تصوير', h: 2, st: 'CANCELLED', disp: 'resolved', start: 5, del: 4, end: 3, desc: 'مونتاج فيديو منتجات' }, // نزاع لصالح الطالب
  // ----- نشطة (واحدتان متأخرتان عن الموعد) -----
  { s: 'maya', p: 'nour', cat: 'تصميم', h: 2, st: 'ACTIVE', start: 2, desc: 'تصميم شعار للمشغل' },
  { s: 'reem', p: 'huda', cat: 'عزف', h: 2, st: 'ACTIVE', start: 1, desc: 'تعلّم العود من الصفر' },
  { s: 'zain', p: 'samer', cat: 'تصميم', h: 2, st: 'ACTIVE', start: 1, desc: 'تصميم بروشور' },
  { s: 'laila', p: 'rawan', cat: 'تصوير', h: 1, st: 'ACTIVE', start: 3, desc: 'تصوير أطباق جديدة' },
  { s: 'omar', p: 'yousef', cat: 'برمجة', h: 2, st: 'ACTIVE', start: 12, days: 5, desc: 'صفحة حجز لمطعمي' }, // متأخرة
  { s: 'fahad', p: 'salma', cat: 'طبخ', h: 2, st: 'ACTIVE', start: 14, days: 7, ses: 'IN_PERSON', desc: 'دروس معجنات' }, // متأخرة
  // ----- مسلّمة بانتظار التأكيد -----
  { s: 'yousef', p: 'dana', cat: 'تصميم', h: 1, st: 'DELIVERED', start: 6, del: 1, desc: 'تصميم واجهة تطبيقي' },
  { s: 'lina', p: 'omar', cat: 'طبخ', h: 2, st: 'DELIVERED', start: 9, del: 4, ses: 'IN_PERSON', desc: 'دروس مقبلات' }, // مهلة التأكيد التلقائي انتهت
  { s: 'kareem', p: 'zain', cat: 'تصوير', h: 2, st: 'DELIVERED', start: 6, del: 2, desc: 'صور السيرة المهنية' },
  // ----- متنازع عليها -----
  { s: 'tariq', p: 'sara', cat: 'برمجة', h: 3, st: 'DISPUTED', start: 9, del: 2, dispAgo: 1, disp: 'awaiting', desc: 'تحليل بيانات مبيعات شركتي' },
  { s: 'sara', p: 'salma', cat: 'طبخ', h: 2, st: 'DISPUTED', start: 10, del: 4, dispAgo: 3, disp: 'open', desc: 'دروس معجنات' },
  { s: 'laila', p: 'zain', cat: 'تصوير', h: 2, st: 'DISPUTED', start: 6, del: 3, dispAgo: 2, disp: 'open', desc: 'جلسة تصوير للمطعم' },
];

interface ReqSpec {
  s: string; p: string; cat: string; st: RStatus; start: number; expIn: number; desc: string;
  offer?: [number, number, Session];
}
const REQS: ReqSpec[] = [
  { s: 'samer', p: 'reem', cat: 'لغات', st: 'PENDING', start: 1, expIn: 2, desc: 'أريد جلسات محادثة إضافية' },
  { s: 'reem', p: 'nour', cat: 'تصميم', st: 'OFFERED', start: 1, expIn: 2, desc: 'أريد تصميم واجهة لموقعي', offer: [2, 5, 'ONLINE'] },
  { s: 'ziad', p: 'lina', cat: 'برمجة', st: 'OFFERED', start: 1, expIn: 2, desc: 'أريد مراجعة مشروع صغير', offer: [2, 4, 'ONLINE'] },
  { s: 'ibrahim', p: 'khaled', cat: 'لغات', st: 'OFFERED', start: 1, expIn: 2, desc: 'محادثة فرنسية للسفر', offer: [1, 3, 'ONLINE'] },
  { s: 'abeer', p: 'dana', cat: 'تصميم', st: 'PENDING', start: 1, expIn: 2, desc: 'أحتاج منشورات لفرقتي' },
  { s: 'mona', p: 'salma', cat: 'طبخ', st: 'PENDING', start: 3, expIn: -1, desc: 'دروس معجنات' }, // ستُنهيها المهمة المجدولة
  { s: 'yousef', p: 'lina', cat: 'برمجة', st: 'REJECTED', start: 8, expIn: -5, desc: 'مراجعة كود مشروعي' },
  { s: 'jood', p: 'zain', cat: 'تصوير', st: 'REJECTED', start: 1, expIn: 2, desc: 'جلسة تصوير سريعة' },
  { s: 'maya', p: 'salma', cat: 'طبخ', st: 'CANCELLED', start: 6, expIn: -3, desc: 'دروس معجنات' },
  { s: 'reema', p: 'tariq', cat: 'لغات', st: 'CANCELLED', start: 2, expIn: 1, desc: 'جلسة إضافية' },
  { s: 'tariq', p: 'huda', cat: 'عزف', st: 'EXPIRED', start: 10, expIn: -7, desc: 'دروس عود' },
  { s: 'sultan', p: 'dana', cat: 'تصميم', st: 'EXPIRED', start: 4, expIn: -1, desc: 'بوستر ترويجي' },
];






// ---------------------------------------------------------------- الخطة
interface PUser { key: string; name: string; email: string; phone: string; role: Role; pref: Pref; city: string; joinedAt: Date; active: boolean; companyKey?: string; premiumUntil?: Date; balance: number; reserved: number }
interface PCompany { key: string; ownerKey: string; name: string; status: CompanyStatus; createdAt: Date; expiresAt?: Date; lastGrantAt?: Date }
interface PSkill { key: string; userKey: string; cat: string; kind: 'OFFER' | 'WANT'; desc: string; primary: boolean; at: Date }
interface PRequest { key: string; studentKey: string; providerKey: string; skillKey: string; desc: string; status: RStatus; offer?: { hours: number; days: number; ses: Session }; expiresAt: Date; createdAt: Date }
interface PAgreement { key: string; requestKey: string; studentKey: string; providerKey: string; hours: number; deliveryDate: Date; ses: Session; status: AStatus; deliveredAt?: Date; autoConfirmAt?: Date; completedAt?: Date; createdAt: Date }
interface PTx { userKey: string; agrKey?: string; type: TxType; amount: number; note: string; at: Date }
interface PRating { agrKey: string; raterKey: string; ratedKey: string; stars: number; comment?: string; at: Date }
interface PDispute { agrKey: string; reason: string; reply?: string; status: 'AWAITING_PROVIDER' | 'OPEN' | 'RESOLVED'; decision?: 'FOR_PROVIDER' | 'FOR_STUDENT' | 'SPLIT'; providerHours?: number; replyDeadline: Date; resolvedAt?: Date; createdAt: Date }
interface PPayment { userKey: string; type: PayType; amount: number; at: Date }
interface Plan {
  users: PUser[]; companies: PCompany[]; skills: PSkill[]; requests: PRequest[]; agreements: PAgreement[];
  txs: PTx[]; ratings: PRating[]; disputes: PDispute[]; payments: PPayment[];
}

const BALANCE_TYPES: TxType[] = ['GIFT', 'PURCHASE', 'TRANSFER', 'MONTHLY_GRANT'];
const HOLDING: AStatus[] = ['ACTIVE', 'DELIVERED', 'DISPUTED'];

function computeBalances(plan: Plan) {
  const balance: Record<string, number> = {};
  const reserved: Record<string, number> = {};
  for (const t of plan.txs) if (BALANCE_TYPES.includes(t.type)) balance[t.userKey] = (balance[t.userKey] ?? 0) + t.amount;
  for (const a of plan.agreements) if (HOLDING.includes(a.status)) reserved[a.studentKey] = (reserved[a.studentKey] ?? 0) + a.hours;
  return { balance, reserved };
}

export function buildPlan(cfg: Cfg, now = new Date()): Plan {
  const ago = (d: number) => new Date(now.getTime() - d * DAY);
  const ahead = (d: number) => new Date(now.getTime() + d * DAY);
  const plan: Plan = { users: [], companies: [], skills: [], requests: [], agreements: [], txs: [], ratings: [], disputes: [], payments: [] };
  const tx = (userKey: string, type: TxType, amount: number, at: Date, note: string, agrKey?: string) =>
    plan.txs.push({ userKey, agrKey, type, amount, note, at });
  const pay = (userKey: string, type: PayType, amount: number, at: Date) => plan.payments.push({ userKey, type, amount, at });
  const skillKey = (u: string, cat: string, kind: string) => `${u}|${cat}|${kind}`;

  // --- الشركات (حساب المالك + بيانات الشركة)
  for (const c of COMPANIES) {
    const ownerKey = `co:${c.key}`;
    plan.users.push({ key: ownerKey, name: c.name, email: c.email, phone: c.phone, role: 'COMPANY', pref: 'BOTH', city: '', joinedAt: ago(c.created), active: true, balance: 0, reserved: 0 });
    const paidAt = c.paidAgo !== undefined ? ago(c.paidAgo) : undefined;
    plan.companies.push({
      key: c.key, ownerKey, name: c.name, status: c.status, createdAt: ago(c.created),
      expiresAt: paidAt ? new Date(paidAt.getTime() + cfg.premiumDays * DAY) : undefined,
      lastGrantAt: c.lastGrantAgo !== undefined ? ago(c.lastGrantAgo) : undefined,
    });
    if (paidAt) pay(ownerKey, 'COMPANY_PACKAGE', cfg.packagePrice, paidAt);
  }

  // --- المستخدمون والمهارات والهدية والعضوية
  USERS.forEach((u, i) => {
    const joinedAt = ago(u.joined);
    const paidAt = u.premiumPaidAgo !== undefined ? ago(u.premiumPaidAgo) : undefined;
    plan.users.push({
      key: u.key, name: u.name, email: u.email, phone: u.phone, role: 'USER', pref: u.pref, city: u.city, joinedAt,
      active: !u.disabled, companyKey: u.company,
      premiumUntil: paidAt ? new Date(paidAt.getTime() + cfg.premiumDays * DAY) : undefined, balance: 0, reserved: 0,
    });
    tx(u.key, 'GIFT', cfg.gift, joinedAt, 'Welcome gift');
    u.offers.forEach(([cat, desc], j) =>
      plan.skills.push({ key: skillKey(u.key, cat, 'OFFER'), userKey: u.key, cat, kind: 'OFFER', desc, primary: j === 0, at: joinedAt }));
    u.wants.forEach(([cat, desc]) =>
      plan.skills.push({ key: skillKey(u.key, cat, 'WANT'), userKey: u.key, cat, kind: 'WANT', desc, primary: false, at: joinedAt }));
    if (paidAt) pay(u.key, 'SUBSCRIPTION', cfg.premiumPrice, paidAt);
    if (u.company === 'acme') tx(u.key, 'MONTHLY_GRANT', cfg.monthly, ago(10), 'Company package monthly hours');
    if (u.company === 'delta') tx(u.key, 'MONTHLY_GRANT', cfg.monthly, ago(29), 'Company package monthly hours');
  });

  // --- الاتفاقيات
  SCEN.forEach((o, n) => {
    const createdAt = ago(o.start);
    const days = o.days ?? 7;
    const ses = o.ses ?? 'ONLINE';
    const sk = skillKey(o.p, o.cat, 'OFFER');
    const rKey = `req${n}`;
    const aKey = `agr${n}`;
    plan.requests.push({
      key: rKey, studentKey: o.s, providerKey: o.p, skillKey: sk, desc: o.desc, status: 'ACCEPTED',
      offer: { hours: o.h, days, ses }, expiresAt: new Date(createdAt.getTime() + 3 * DAY), createdAt,
    });
    const deliveredAt = o.del !== undefined ? ago(o.del) : undefined;
    const endAt = o.end !== undefined ? ago(o.end) : undefined;
    plan.agreements.push({
      key: aKey, requestKey: rKey, studentKey: o.s, providerKey: o.p, hours: o.h,
      deliveryDate: new Date(createdAt.getTime() + days * DAY), ses, status: o.st, deliveredAt,
      autoConfirmAt: deliveredAt ? new Date(deliveredAt.getTime() + 3 * DAY) : undefined,
      completedAt: o.st === 'COMPLETED' ? endAt : undefined, createdAt,
    });
    tx(o.s, 'RESERVE', o.h, createdAt, 'Hours reserved for agreement', aKey);

    if (o.st === 'COMPLETED') {
      const share = o.share ?? o.h;
      if (share > 0) {
        tx(o.s, 'TRANSFER', -share, endAt!, 'Hours paid to provider', aKey);
        tx(o.p, 'TRANSFER', share, endAt!, 'Hours earned', aKey);
      }
      if (share < o.h) tx(o.s, 'REFUND', o.h - share, endAt!, 'Reserved hours released', aKey);
      if (o.disp === 'resolved') {
        const split = share < o.h;
        plan.disputes.push({
          agrKey: aKey,
          reason: split ? 'التسليم جزئي، أُنجز نصف المطلوب فقط' : 'المخرجات لا تطابق الوصف المتفق عليه',
          reply: split ? 'سلّمت ما اتفقنا عليه ضمن الوقت المتاح' : 'سلّمت كل ما تم الاتفاق عليه بالتفصيل',
          status: 'RESOLVED', decision: split ? 'SPLIT' : 'FOR_PROVIDER', providerHours: share,
          replyDeadline: new Date(deliveredAt!.getTime() + 3 * DAY), resolvedAt: endAt,
          createdAt: new Date(deliveredAt!.getTime() + HOUR),
        });
      }
      const rateAt = new Date(endAt!.getTime() + HOUR);
      if (o.r) plan.ratings.push({ agrKey: aKey, raterKey: o.s, ratedKey: o.p, stars: o.r[0], comment: o.r[1], at: rateAt });
      if (o.pr) plan.ratings.push({ agrKey: aKey, raterKey: o.p, ratedKey: o.s, stars: o.pr[0], comment: o.pr[1], at: rateAt });
    }

    if (o.st === 'CANCELLED') {
      tx(o.s, 'REFUND', o.h, endAt!, 'Reserved hours released', aKey);
      if (o.disp === 'resolved') {
        plan.disputes.push({
          agrKey: aKey, reason: 'ضغط المقدم على تم التسليم دون تسليم فعلي', reply: 'واجهت ظرفاً طارئاً ولم أكمل العمل',
          status: 'RESOLVED', decision: 'FOR_STUDENT', providerHours: 0,
          replyDeadline: new Date(deliveredAt!.getTime() + 3 * DAY), resolvedAt: endAt,
          createdAt: new Date(deliveredAt!.getTime() + HOUR),
        });
      }
    }

    if (o.st === 'DISPUTED') {
      const at = ago(o.dispAgo ?? 1);
      plan.disputes.push({
        agrKey: aKey, reason: 'المخرجات لا تطابق الوصف المتفق عليه في الطلب',
        reply: o.disp === 'open' ? 'نفّذت كل البنود المتفق عليها وأرفقت الشرح' : undefined,
        status: o.disp === 'open' ? 'OPEN' : 'AWAITING_PROVIDER',
        replyDeadline: new Date(at.getTime() + 3 * DAY), createdAt: at,
      });
    }
  });

  // --- طلبات بحالات أخرى
  REQS.forEach((r, n) => {
    plan.requests.push({
      key: `sreq${n}`, studentKey: r.s, providerKey: r.p, skillKey: skillKey(r.p, r.cat, 'OFFER'), desc: r.desc, status: r.st,
      offer: r.offer ? { hours: r.offer[0], days: r.offer[1], ses: r.offer[2] } : undefined,
      expiresAt: ahead(r.expIn), createdAt: ago(r.start),
    });
  });

  // --- شراء الساعات: أساسي + تغطية تلقائية لأي نقص
  const joinedDays: Record<string, number> = {};
  USERS.forEach((u) => (joinedDays[u.key] = u.joined));
  const buyAt = (key: string, frac: number) => ago(Math.floor(joinedDays[key] * frac));
  USERS.forEach((u, i) => {
    const buy = u.buy ?? [2, 3, 4, 5][i % 4];
    if (buy > 0) {
      const at = buyAt(u.key, 0.2 + ((i * 7) % 7) / 10);
      tx(u.key, 'PURCHASE', buy, at, 'Purchased hours (simulated payment)');
      pay(u.key, 'HOURS', buy * cfg.hourPrice, at);
    }
  });
  {
    const { balance, reserved } = computeBalances(plan);
    for (const u of USERS) {
      const need = (reserved[u.key] ?? 0) - (balance[u.key] ?? 0);
      if (need > 0) {
        const at = buyAt(u.key, 0.5);
        tx(u.key, 'PURCHASE', need, at, 'Purchased hours (simulated payment)');
        pay(u.key, 'HOURS', need * cfg.hourPrice, at);
      }
    }
  }

  // --- تثبيت الأرصدة
  const { balance, reserved } = computeBalances(plan);
  for (const u of plan.users) {
    u.balance = balance[u.key] ?? 0;
    u.reserved = reserved[u.key] ?? 0;
  }
  return plan;
}







// ---------------------------------------------------------------- الفحص
export function validatePlan(plan: Plan): string[] {
  const errs: string[] = [];
  const users = new Map(plan.users.map((u) => [u.key, u]));
  const skills = new Map(plan.skills.map((s) => [s.key, s]));
  const agrs = new Map(plan.agreements.map((a) => [a.key, a]));
  const seen = (label: string, vals: string[]) => {
    const set = new Set<string>();
    for (const v of vals) { if (set.has(v)) errs.push(`${label} مكرر: ${v}`); set.add(v); }
  };
  seen('email', plan.users.map((u) => u.email));
  seen('phone', plan.users.map((u) => u.phone));

  for (const u of plan.users) {
    if (!Number.isInteger(u.balance) || u.balance < 0) errs.push(`رصيد غير صالح ${u.key}: ${u.balance}`);
    if (u.reserved < 0 || u.reserved > u.balance) errs.push(`محجوز أكبر من الرصيد ${u.key}: ${u.reserved}>${u.balance}`);
  }
  for (const k of new Set(plan.skills.filter((s) => s.primary).map((s) => s.userKey))) {
    if (plan.skills.filter((s) => s.userKey === k && s.primary).length > 1) errs.push(`أكثر من مهارة أساسية: ${k}`);
  }
  seen('skill', plan.skills.map((s) => s.key));

  for (const r of plan.requests) {
    const sk = skills.get(r.skillKey);
    if (!sk || sk.kind !== 'OFFER') errs.push(`طلب ${r.key}: المقدم ${r.providerKey} لا يقدّم هذه المهارة (${r.skillKey})`);
    if (r.studentKey === r.providerKey) errs.push(`طلب ${r.key}: الطالب هو المقدم`);
    const st = users.get(r.studentKey), pr = users.get(r.providerKey);
    if (!st || !pr) { errs.push(`طلب ${r.key}: مستخدم غير موجود`); continue; }
    if (r.createdAt < st.joinedAt || r.createdAt < pr.joinedAt) errs.push(`طلب ${r.key}: قبل تسجيل أحد الطرفين`);
    if (r.status === 'OFFERED' && !r.offer) errs.push(`طلب ${r.key}: عرض بلا تفاصيل`);
  }
  for (const a of plan.agreements) {
    if (!Number.isInteger(a.hours) || a.hours < 1) errs.push(`اتفاقية ${a.key}: ساعات غير صحيحة`);
    if ((a.status === 'DELIVERED' || a.status === 'DISPUTED' || a.status === 'COMPLETED') && !a.deliveredAt) errs.push(`اتفاقية ${a.key}: بلا تاريخ تسليم`);
    if (a.status === 'COMPLETED' && !a.completedAt) errs.push(`اتفاقية ${a.key}: مكتملة بلا تاريخ`);
    if (a.deliveredAt && a.deliveredAt < a.createdAt) errs.push(`اتفاقية ${a.key}: التسليم قبل البداية`);
    if (a.completedAt && a.deliveredAt && a.completedAt < a.deliveredAt) errs.push(`اتفاقية ${a.key}: الاكتمال قبل التسليم`);
    const st = users.get(a.studentKey), pr = users.get(a.providerKey);
    if (st && a.createdAt < st.joinedAt) errs.push(`اتفاقية ${a.key}: قبل تسجيل الطالب ${a.studentKey}`);
    if (pr && a.createdAt < pr.joinedAt) errs.push(`اتفاقية ${a.key}: قبل تسجيل المقدم ${a.providerKey}`);
    if (pr && !pr.active && HOLDING.includes(a.status)) errs.push(`اتفاقية ${a.key}: مقدم معطّل لديه اتفاقية قائمة`);
    if (st && !st.active && HOLDING.includes(a.status)) errs.push(`اتفاقية ${a.key}: طالب معطّل لديه اتفاقية قائمة`);
  }
  seen('rating', plan.ratings.map((r) => `${r.agrKey}|${r.raterKey}`));
  for (const r of plan.ratings) {
    const a = agrs.get(r.agrKey);
    if (!a || a.status !== 'COMPLETED') errs.push(`تقييم على اتفاقية غير مكتملة: ${r.agrKey}`);
    if (!Number.isInteger(r.stars) || r.stars < 1 || r.stars > 5) errs.push(`نجوم غير صالحة: ${r.agrKey}`);
  }
  seen('dispute', plan.disputes.map((d) => d.agrKey));
  for (const d of plan.disputes) {
    const a = agrs.get(d.agrKey);
    if (!a) { errs.push(`نزاع على اتفاقية غير موجودة: ${d.agrKey}`); continue; }
    if (d.status === 'RESOLVED') {
      if (!d.decision) errs.push(`نزاع محسوم بلا قرار: ${d.agrKey}`);
      if (d.decision === 'SPLIT' && !(d.providerHours! >= 1 && d.providerHours! <= a.hours - 1)) errs.push(`حصة تقسيم غير صالحة: ${d.agrKey}`);
      if (d.resolvedAt && d.resolvedAt < d.createdAt) errs.push(`نزاع ${d.agrKey}: حُسم قبل فتحه`);
    }
    if (a.deliveredAt && d.createdAt < a.deliveredAt) errs.push(`نزاع ${d.agrKey}: قبل التسليم`);
  }
  for (const t of plan.txs) {
    const u = users.get(t.userKey);
    if (!u) errs.push(`حركة لمستخدم غير موجود: ${t.userKey}`);
    else if (t.at < u.joinedAt) errs.push(`حركة ${t.type} قبل تسجيل ${t.userKey}`);
    if (!Number.isInteger(t.amount)) errs.push(`حركة بمبلغ غير صحيح: ${t.userKey}`);
  }
  for (const p of plan.payments) {
    const u = users.get(p.userKey);
    if (!u) errs.push(`دفعة لمستخدم غير موجود: ${p.userKey}`);
    else if (p.at < u.joinedAt) errs.push(`دفعة ${p.type} قبل تسجيل ${p.userKey}`);
  }
  // الرصيد الكلي = مجموع الحركات، والمحجوز = مجموع الاتفاقيات القائمة
  const chk = computeBalances(plan);
  for (const u of plan.users) {
    if ((chk.balance[u.key] ?? 0) !== u.balance) errs.push(`رصيد لا يطابق السجل: ${u.key}`);
    if ((chk.reserved[u.key] ?? 0) !== u.reserved) errs.push(`محجوز لا يطابق الاتفاقيات: ${u.key}`);
  }
  return errs;
}

function summarize(plan: Plan) {
  const by = <T>(arr: T[], f: (x: T) => string) => {
    const m: Record<string, number> = {};
    for (const x of arr) m[f(x)] = (m[f(x)] ?? 0) + 1;
    return m;
  };
  const earned = (k: string) => plan.txs.filter((t) => t.userKey === k && t.type === 'TRANSFER' && t.amount > 0).reduce((n, t) => n + t.amount, 0);
  const avg = (k: string) => {
    const rs = plan.ratings.filter((r) => r.ratedKey === k && plan.agreements.find((a) => a.key === r.agrKey)?.providerKey === k);
    return rs.length ? (rs.reduce((n, r) => n + r.stars, 0) / rs.length).toFixed(2) : '-';
  };
  const reem = plan.users.find((u) => u.key === 'reem')!;
  console.log('users:', plan.users.filter((u) => u.role === 'USER').length, '| companies:', plan.companies.length);
  console.log('agreements:', plan.agreements.length, by(plan.agreements, (a) => a.status));
  console.log('requests (standalone):', by(plan.requests.filter((r) => r.status !== 'ACCEPTED'), (r) => r.status));
  console.log('disputes:', by(plan.disputes, (d) => `${d.status}/${d.decision ?? '-'}`));
  console.log('ratings by stars:', by(plan.ratings, (r) => String(r.stars)));
  console.log('samer: earned', earned('samer'), 'hours, provider avg', avg('samer'));
  console.log('reem: balance', reem.balance, 'reserved', reem.reserved);
  console.log('payments:', by(plan.payments, (p) => p.type), '| total', plan.payments.reduce((n, p) => n + p.amount, 0));
}

// ---------------------------------------------------------------- الكتابة في القاعدة
async function main() {
  const dry = process.argv.includes('--dry');
  if (dry) {
    const plan = buildPlan(DEFAULT_CFG);
    const errs = validatePlan(plan);
    summarize(plan);
    if (errs.length) { console.error('\nERRORS:\n- ' + errs.join('\n- ')); process.exit(1); }
    console.log('\nPlan is consistent.');
    return;
  }

  await import('dotenv/config');
  const { PrismaPg } = await import('@prisma/adapter-pg');
  const { PrismaClient } = await import('../src/generated/prisma/client.js');
  const bcrypt = await import('bcrypt');
  const prisma: any = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

  try {
    if (await prisma.user.findUnique({ where: { email: 'reem@test.com' } })) {
      console.log('Demo data already exists. Run "npx prisma migrate reset" to start clean.');
      return;
    }

    const setting = async (key: string, def: number) => {
      const row = await prisma.setting.findUnique({ where: { key } });
      if (!row) { console.warn(`Setting ${key} missing, using default ${def}. Run "npx prisma db seed" first.`); return def; }
      return Number(row.value);
    };
    const cfg: Cfg = {
      gift: await setting('WELCOME_GIFT_HOURS', DEFAULT_CFG.gift),
      hourPrice: await setting('HOUR_PRICE', DEFAULT_CFG.hourPrice),
      premiumPrice: await setting('PREMIUM_PRICE', DEFAULT_CFG.premiumPrice),
      packagePrice: await setting('COMPANY_PACKAGE_PRICE', DEFAULT_CFG.packagePrice),
      monthly: await setting('COMPANY_MONTHLY_HOURS', DEFAULT_CFG.monthly),
      premiumDays: await setting('PREMIUM_DAYS', DEFAULT_CFG.premiumDays),
    };

    const plan = buildPlan(cfg);
    const errs = validatePlan(plan);
    if (errs.length) throw new Error('Demo plan is inconsistent:\n- ' + errs.join('\n- '));

    const passwordHash = await bcrypt.hash(PASSWORD, 10);

    // التصنيفات (الأساسية موجودة من الـ seed الأساسي، وما ينقص يُضاف)
    const catId = new Map<string, number>();
    for (const [names, isHidden] of [[CATEGORIES, false], [HIDDEN_CATEGORIES, true]] as const) {
      for (const name of names) {
        const row = await prisma.category.upsert({ where: { name }, update: {}, create: { name, isHidden } });
        catId.set(name, row.id);
      }
    }

    const uid = new Map<string, number>();
    const cid = new Map<string, number>();
    const userData = (u: PUser) => ({
      name: u.name, email: u.email, phone: u.phone, passwordHash, role: u.role, isActive: u.active,
      hoursBalance: u.balance, hoursReserved: u.reserved, sessionPreference: u.pref,
      location: u.city || null, untilPremium: u.premiumUntil ?? null, createdAt: u.joinedAt,
    });

    // 1) حسابات الشركات ثم الشركات
    for (const u of plan.users.filter((x) => x.role === 'COMPANY')) {
      uid.set(u.key, (await prisma.user.create({ data: userData(u) })).id);
    }
    for (const c of plan.companies) {
      const row = await prisma.company.create({
        data: {
          ownerId: uid.get(c.ownerKey)!, name: c.name, status: c.status,
          packageExpiresAt: c.expiresAt ?? null, lastGrantAt: c.lastGrantAt ?? null, createdAt: c.createdAt,
        },
      });
      cid.set(c.key, row.id);
    }

    // 2) المستخدمون العاديون
    for (const u of plan.users.filter((x) => x.role === 'USER')) {
      const row = await prisma.user.create({
        data: { ...userData(u), companyId: u.companyKey ? cid.get(u.companyKey)! : null },
      });
      uid.set(u.key, row.id);
    }

    // 3) المهارات
    const sid = new Map<string, number>();
    for (const s of plan.skills) {
      const row = await prisma.skillUser.create({
        data: {
          userId: uid.get(s.userKey)!, categoryId: catId.get(s.cat)!, kind: s.kind,
          description: s.desc, isPrimary: s.primary, createdAt: s.at,
        },
      });
      sid.set(s.key, row.id);
    }

    // 4) الطلبات ثم الاتفاقيات
    const rid = new Map<string, number>();
    for (const r of plan.requests) {
      const row = await prisma.request.create({
        data: {
          studentId: uid.get(r.studentKey)!, providerId: uid.get(r.providerKey)!, skillId: sid.get(r.skillKey)!,
          description: r.desc, status: r.status,
          offerHours: r.offer?.hours ?? null, offerDeliveryDays: r.offer?.days ?? null, offerSessionType: r.offer?.ses ?? null,
          expiresAt: r.expiresAt, createdAt: r.createdAt,
        },
      });
      rid.set(r.key, row.id);
    }
    const aid = new Map<string, number>();
    for (const a of plan.agreements) {
      const row = await prisma.agreement.create({
        data: {
          requestId: rid.get(a.requestKey)!, studentId: uid.get(a.studentKey)!, providerId: uid.get(a.providerKey)!,
          hours: a.hours, deliveryDate: a.deliveryDate, sessionType: a.ses, status: a.status,
          deliveredAt: a.deliveredAt ?? null, autoConfirmAt: a.autoConfirmAt ?? null,
          completedAt: a.completedAt ?? null, createdAt: a.createdAt,
        },
      });
      aid.set(a.key, row.id);
    }

    // 5) سجل الساعات والتقييمات والنزاعات والمدفوعات
    await prisma.hourTransaction.createMany({
      data: plan.txs.map((t) => ({
        userId: uid.get(t.userKey)!, agreementId: t.agrKey ? aid.get(t.agrKey)! : null,
        type: t.type, amount: t.amount, note: t.note, createdAt: t.at,
      })),
    });
    await prisma.rating.createMany({
      data: plan.ratings.map((r) => ({
        agreementId: aid.get(r.agrKey)!, raterId: uid.get(r.raterKey)!, ratedId: uid.get(r.ratedKey)!,
        stars: r.stars, comment: r.comment ?? null, createdAt: r.at,
      })),
    });
    await prisma.dispute.createMany({
      data: plan.disputes.map((d) => ({
        agreementId: aid.get(d.agrKey)!, reason: d.reason, providerReply: d.reply ?? null, status: d.status,
        decision: d.decision ?? null, providerHours: d.providerHours ?? null, replyDeadline: d.replyDeadline,
        resolvedAt: d.resolvedAt ?? null, createdAt: d.createdAt,
      })),
    });
    await prisma.payment.createMany({
      data: plan.payments.map((p) => ({ userId: uid.get(p.userKey)!, type: p.type, amount: p.amount, createdAt: p.at })),
    });

    console.log(`Demo data created: ${plan.users.filter((u) => u.role === 'USER').length} users, ${plan.companies.length} companies, ${plan.agreements.length} agreements.`);
    console.log(`Password for all accounts: ${PASSWORD}`);
    console.log('Client: reem@test.com | samer@test.com | company: acme@test.com | admin: admin@skillink.com');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});