import { 
  InstitutionalIdentity, 
  PersonProfile, 
  ResearchCenter, 
  SiteSection, 
  HomepageConfig, 
  MediaAsset, 
  MenuItem, 
  Announcement, 
  AppearanceSettings, 
  AuditLogEntry, 
  VersionSnapshot 
} from '../types/cms';

export const initialIdentity: InstitutionalIdentity = {
  fullName: 'مؤسسه پژوهش‌های پیشرفته علمی و فناوری سینا',
  shortName: 'پژوهشگاه سینا',
  siteTitle: 'سامانه جامع مدیریت محتوا و پژوهش دانشگاهی',
  siteSubtitle: 'مرجع پیشتاز پژوهش‌های بنیادین، فناوری‌های نوین و هدایت علمی نخبگان',
  logoUrl: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=200&q=80',
  logoDarkUrl: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=200&q=80',
  faviconUrl: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=64&q=80',
  headerImageUrl: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1600&q=80',
  introduction: 'مؤسسه پژوهش‌های پیشرفته سینا به عنوان یکی از قطب‌های علمی کشور، با بهره‌گیری از اساتید برجسته، پژوهشگران متعهد و زیرساخت‌های پیشرفته آزمایشگاهی، رسالت خود را توسعه مرزهای دانش، فناوری‌های تحول‌آفرین و حل چالش‌های کلان کشور قرار داده است.',
  contactAddress: 'تهران، خیابان انقلاب، پردیس مرکزی دانشگاه، ساختمان فناوری‌های پیشرفته، طبقه ۴',
  officialEmail: 'info@sina-research.ac.ir',
  phoneNumber: '۰۲۱-۸۸۹۹۰۰۲۲',
  socialLinks: {
    telegram: 'https://t.me/sina_research',
    linkedin: 'https://linkedin.com/company/sina-research',
    twitter: 'https://twitter.com/sina_research',
    researchgate: 'https://researchgate.net/institution/Sina-Research',
    github: 'https://github.com/sina-research'
  },
  footerText: 'کلیه حقوق این سامانه متعلق به مؤسسه پژوهش‌های پیشرفته سینا می‌باشد.',
  copyrightText: '© ۱۴۰۵ - تمامی حقوق محفوظ است.'
};

export const initialResearchCenters: ResearchCenter[] = [
  {
    id: 'rc-1',
    title: 'پژوهشکده هوش مصنوعی و پردازش داده‌های حجیم',
    code: 'AI-RC',
    description: 'تحقیقات پیشرفته در حوزه یادگیری عمیق، پردازش زبان طبیعی، مدل‌های زبانی بزرگ و هوش مصنوعی قابل اعتماد.',
    imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
    leadId: 'p-1',
    membersCount: 42
  },
  {
    id: 'rc-2',
    title: 'پژوهشکده فناوری‌های کوانتومی و نانومواد',
    code: 'QN-RC',
    description: 'توسعه محاسبات کوانتومی، حسگرهای نوری و سنتز مواد پیشرفته نانوساختار برای کاربردهای صنعتی.',
    imageUrl: 'https://images.unsplash.com/photo-1507668077129-56e32842fceb?auto=format&fit=crop&w=600&q=80',
    leadId: 'p-2',
    membersCount: 28
  },
  {
    id: 'rc-3',
    title: 'مرکز مطالعات راهبردی اقتصاد دانش‌بنیان',
    code: 'KE-RC',
    description: 'تحلیل سیاست‌های کلان نوآوری، تجاری‌سازی فناوری و ارزیابی تأثیر اقتصادی تحقیقات دانشگاهی.',
    imageUrl: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=600&q=80',
    leadId: 'p-3',
    membersCount: 19
  }
];

export const initialPeople: PersonProfile[] = [
  {
    id: 'p-1',
    fullName: 'دکتر محمدرضا شریفی',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    academicTitle: 'استاد تمام، دکتری هوش مصنوعی از دانشگاه توکیو',
    organizationalRole: 'رئیس پژوهشکده هوش مصنوعی',
    specialty: 'یادگیری عمیق و هوش مصنوعی عام',
    researchInterests: ['یادگیری تقویتی', 'بینایی ماشین', 'مدل‌های زبانی'],
    shortBio: 'نویسنده بیش از ۱۲۰ مقاله بین‌المللی ISI و برنده جایزه ملی پژوهش برتر.',
    cvSummary: 'دکتری هوش مصنوعی (۱۳۹۲)، استاد نمونه کشور (۱۴۰۱)، سرپرست بیش از ۳۰ پایان‌نامه دکتری.',
    email: 'm.sharifi@sina-research.ac.ir',
    showEmail: true,
    academicPageUrl: 'https://scholar.google.com/citations?user=sample1',
    researchCenterIds: ['rc-1'],
    category: 'directors',
    isActive: true,
    displayOrder: 1
  },
  {
    id: 'p-2',
    fullName: 'پروفسور پروانه سلیمانی',
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
    academicTitle: 'استاد تمام فیزیک کوانتوم',
    organizationalRole: 'رئیس پژوهشکده فناوری‌های کوانتومی',
    specialty: 'اطلاعات کوانتومی و اپتیک غیرخطی',
    researchInterests: ['رمزنگاری کوانتومی', 'محاسبات لیزری', 'نانومواد'],
    shortBio: 'عضو پیوسته آکادمی علوم جهانی و پیشگام در توسعه ارتباطات امن کوانتومی.',
    cvSummary: 'فوق دکتری از دانشگاه MIT، دریافت‌کننده مدال طلای فناوری‌های نوین.',
    email: 'p.soleimani@sina-research.ac.ir',
    showEmail: true,
    academicPageUrl: 'https://scholar.google.com/citations?user=sample2',
    researchCenterIds: ['rc-2'],
    category: 'faculty',
    isActive: true,
    displayOrder: 2
  },
  {
    id: 'p-3',
    fullName: 'دکتر آرش کیانی',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    academicTitle: 'دانشیار اقتصاد فناوری',
    organizationalRole: 'مدیر مرکز مطالعات اقتصاد دانش‌بنیان',
    specialty: 'اقتصاد نوآوری و سرمایه‌گذاری خطرپذیر',
    researchInterests: ['ارزیابی فناوری', 'اکوسیستم استارتاپی', 'مالی فناوری'],
    shortBio: 'مشاور عالی وزارت علوم در زمینه تجاری‌سازی دستاوردهای پژوهشی.',
    cvSummary: 'دکتری اقتصاد از دانشگاه تهران، مشاور بیش از ۵۰ شرکت دانش‌بنیان موفق.',
    email: 'a.kiani@sina-research.ac.ir',
    showEmail: false,
    academicPageUrl: 'https://scholar.google.com/citations?user=sample3',
    researchCenterIds: ['rc-3'],
    category: 'faculty',
    isActive: true,
    displayOrder: 3
  },
  {
    id: 'p-4',
    fullName: 'مهندس سارا ناصری',
    avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80',
    academicTitle: 'پژوهشگر ارشد و دانشجوی دکتری',
    organizationalRole: 'پژوهشگر هسته هوش مصنوعی',
    specialty: 'پردازش زبان‌های باختری و فارسی',
    researchInterests: ['هوش مصنوعی مولد', 'تحلیل سنتیمنت', 'پارسBERT'],
    shortBio: 'برنده جایزه پژوهشگر جوان برتر سال ۱۴۰۴.',
    cvSummary: 'کارشناسی ارشد هوش مصنوعی از دانشگاه صنعتی شریف.',
    email: 's.naseri@sina-research.ac.ir',
    showEmail: true,
    researchCenterIds: ['rc-1'],
    category: 'researchers',
    isActive: true,
    displayOrder: 4
  }
];

export const initialSections: SiteSection[] = [
  {
    id: 'sec-intro',
    key: 'introduction',
    name: 'بخش معرفی مؤسسه',
    isEnabled: true,
    title: 'درباره مؤسسه پژوهش‌های پیشرفته سینا',
    subtitle: 'پیشران نوآوری، پژوهش‌های بنیادی و فناوری‌های تحول‌آفرین',
    description: 'مؤسسه سینا با فراهم‌سازی محیطی پویا برای نخبگان علمی، بستری بی‌نظیر برای تبدیل ایده‌های نو به محصولات فناورانه فراهم کرده است.',
    imageUrl: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80',
    displayOrder: 1,
    itemCount: 4,
    readMoreLink: '/about',
    textContent: 'مؤسسه سینا از سال ۱۳۹۰ فعالیت خود را آغاز نموده و هم‌اکنون دارای بیش از ۳ پژوهشکده تخصصی است.',
    targetAudience: 'all'
  },
  {
    id: 'sec-centers',
    key: 'research_centers',
    name: 'بخش هسته‌های علمی',
    isEnabled: true,
    title: 'پژوهشکده‌ها و هسته‌های علمی تخصصی',
    subtitle: 'تمرکز بر حوزه‌های کلیدی علم و فناوری آینده',
    description: 'شناسایی و سازماندهی پژوهشگران در قالب هسته‌های مسئله‌محور و پیشرو.',
    imageUrl: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=800&q=80',
    displayOrder: 2,
    itemCount: 3,
    readMoreLink: '/centers',
    textContent: 'هسته‌های علمی ما با بودجه‌های متمرکز و همکاری‌های بین‌المللی اداره می‌شوند.',
    targetAudience: 'researchers'
  },
  {
    id: 'sec-people',
    key: 'people_directory',
    name: 'بخش معرفی استادان و پژوهشگران',
    isEnabled: true,
    title: 'اعضای هیئت علمی و پژوهشگران برتر',
    subtitle: 'همکاری با برترین دانشمندان و صاحب‌نظران علمی',
    description: 'فهرست جامع اساتید، پژوهشگران و همکاران علمی مؤسسه.',
    imageUrl: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=800&q=80',
    displayOrder: 3,
    itemCount: 8,
    readMoreLink: '/people',
    textContent: 'بیش از ۱۵۰ پژوهشگر فعال و همکار در پروژه‌های ملی و بین‌المللی.',
    targetAudience: 'all'
  },
  {
    id: 'sec-guidance',
    key: 'academic_guidance',
    name: 'بخش هدایت علمی',
    isEnabled: true,
    title: 'هدایت علمی و مشاوره پایان‌نامه‌ها',
    subtitle: 'پشتیبانی تخصصی از پژوهشگران و دانشجویان تحصیلات تکمیلی',
    description: 'ارائه راهنمایی‌های تخصصی توسط اساتید راهبر برای ارتقای کیفیت رساله‌ها.',
    imageUrl: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=800&q=80',
    displayOrder: 4,
    itemCount: 5,
    readMoreLink: '/guidance',
    textContent: 'سیستم هوشمند ارزیابی و هدایت علمی برای تسریع فرآیندهای پژوهشی.',
    targetAudience: 'students'
  },
  {
    id: 'sec-workshops',
    key: 'workshops',
    name: 'بخش کارگاه‌ها و دوره‌ها',
    isEnabled: true,
    title: 'کارگاه‌های تخصصی و دوره‌های مهارت‌افزایی',
    subtitle: 'ارتقای دانش کاربردی و مهارت‌های پژوهشی نوین',
    description: 'برگزاری دوره‌های تخصصی با مدرک معتبر بین‌المللی.',
    imageUrl: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=800&q=80',
    displayOrder: 5,
    itemCount: 6,
    readMoreLink: '/workshops',
    textContent: 'کارگاه‌های سالانه در حوزه‌های هوش مصنوعی، متدولوژی پژوهش و کارآفرینی.',
    targetAudience: 'all'
  },
  {
    id: 'sec-journal',
    key: 'scientific_journal',
    name: 'بخش نشریه علمی',
    isEnabled: true,
    title: 'نشریه بین‌المللی فناوری‌های پیشرفته سینا',
    subtitle: 'انتشار مقالات داوری‌شده (Peer-Reviewed) علمی-پژوهشی',
    description: 'فصلنامه علمی با نمایه‌سازی بین‌المللی و ضریب تأثیر بالا.',
    imageUrl: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&q=80',
    displayOrder: 6,
    itemCount: 4,
    readMoreLink: '/journal',
    textContent: 'پذیرش مقالات اصیل پژوهشی در تمامی شاخه‌های مهندسی و علوم پایه.',
    targetAudience: 'researchers'
  },
  {
    id: 'sec-articles',
    key: 'selected_articles',
    name: 'بخش مقالات منتخب',
    isEnabled: true,
    title: 'مقالات و دستاوردهای منتخب پژوهشی',
    subtitle: 'برگزیده‌ای از اثرگذارترین مقالات منتشرشده اعضای مؤسسه',
    description: 'دسترسی آزاد به متن کامل مقالات برجسته و پربازدید.',
    imageUrl: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=800&q=80',
    displayOrder: 7,
    itemCount: 6,
    readMoreLink: '/articles',
    textContent: 'مقالات چاپ شده در معتبرترین نشریات Q1 جهان با مشارکت پژوهشگران سینا.',
    targetAudience: 'all'
  },
  {
    id: 'sec-calls',
    key: 'research_calls',
    name: 'بخش فراخوان‌های پژوهشی',
    isEnabled: true,
    title: 'فراخوان‌های جذب گرنت و پروژه‌های کلان',
    subtitle: 'دعوت به همکاری از پژوهشگران و اساتید برجسته',
    description: 'اطلاع‌رسانی آخرین فراخوان‌های حمایت از طرح‌های پژوهشی و فرصت‌های مطالعاتی.',
    imageUrl: 'https://images.unsplash.com/photo-1434626881859-ae3d782311b1?auto=format&fit=crop&w=800&q=80',
    displayOrder: 8,
    itemCount: 3,
    readMoreLink: '/calls',
    textContent: 'مهلت ارسال پیشنهاد طرح‌های پژوهشی برای دور ۱۴۰۵ آغاز شد.',
    targetAudience: 'researchers'
  },
  {
    id: 'sec-achievements',
    key: 'achievements',
    name: 'بخش دستاوردها',
    isEnabled: true,
    title: 'دستاوردهای ملی و بین‌المللی مؤسسه',
    subtitle: 'افتخارات، اختراعات ثبت شده و محصولات فناورانه تجاری‌سازی شده',
    description: 'نمایش ثمره سال‌ها تلاش شبانه‌روزی نخبگان علمی سینا.',
    imageUrl: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=800&q=80',
    displayOrder: 9,
    itemCount: 10,
    readMoreLink: '/achievements',
    textContent: 'بیش از ۲۵ اختراع ثبت‌شده بین‌المللی و ۵ محصول فناورانه انبوه.',
    targetAudience: 'all'
  },
  {
    id: 'sec-stats',
    key: 'performance_stats',
    name: 'بخش آمار و شاخص‌های عملکرد',
    isEnabled: true,
    title: 'شاخص‌های کلیدی عملکرد پژوهشگاه',
    subtitle: 'آمار به روز فعالیت‌های علمی، پژوهشی و آموزشی',
    description: 'شفافیت در عملکرد و ارزیابی دستاوردهای کمی و کیفی مؤسسه.',
    imageUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80',
    displayOrder: 10,
    itemCount: 4,
    readMoreLink: '/stats',
    textContent: 'بیش از ۵۰۰ مقاله ISI، ۴۵ طرح کلان ملی و ۱۸۰ پژوهشگر فعال.',
    targetAudience: 'all'
  },
  {
    id: 'sec-announcements',
    key: 'announcements',
    name: 'بخش اطلاعیه‌ها',
    isEnabled: true,
    title: 'آخرین اطلاعیه‌ها و رویدادها',
    subtitle: 'اخبار رسمی، اطلاعیه‌های آموزشی و رویدادهای پیش رو',
    description: 'مهم‌ترین اخبار و اطلاعیه‌های داخلی و بین‌المللی مؤسسه.',
    imageUrl: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=800&q=80',
    displayOrder: 11,
    itemCount: 5,
    readMoreLink: '/announcements',
    textContent: 'برگزاری همایش سالانه هوش مصنوعی در خرداد ماه ۱۴۰۵.',
    targetAudience: 'all'
  },
  {
    id: 'sec-contact',
    key: 'contact_us',
    name: 'بخش تماس با ما',
    isEnabled: true,
    title: 'ارتباط با مؤسسه پژوهش‌های پیشرفته سینا',
    subtitle: 'پاسخگویی به پرسش‌ها، پیشنهادها و همکاری‌های علمی',
    description: 'راه‌های ارتباطی، نشانی و فرم تماس مستقیم با مدیریت و بخش‌های مختلف.',
    imageUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80',
    displayOrder: 12,
    itemCount: 1,
    readMoreLink: '/contact',
    textContent: 'آماده دریافت نظرات و پیشنهادهای سازنده پژوهشگران گرامی هستیم.',
    targetAudience: 'all'
  },
  {
    id: 'sec-footer',
    key: 'footer',
    name: 'بخش فوتر',
    isEnabled: true,
    title: 'فوتر و اطلاعات حقوقی',
    subtitle: 'دسترسی سریع و اطلاعات حقوقی مؤسسه',
    description: 'پیوندهای مفید، حق نشر و شبکه‌های اجتماعی.',
    imageUrl: '',
    displayOrder: 13,
    itemCount: 6,
    readMoreLink: '#',
    textContent: 'تمامی حقوق محفوظ است.',
    targetAudience: 'all'
  }
];

export const initialHomepageConfig: HomepageConfig = {
  headline: 'پیشران نوآوری، پژوهش‌های بنیادین و فناوری‌های تحول‌آفرین',
  subheadline: 'به سامانه جامع مدیریت پژوهش و محتوای مؤسسه سینا خوش آمدید. بستری امن برای نخبگان و پژوهشگران.',
  backgroundImageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1600&q=80',
  ctaText: 'مشاهده فراخوان‌های پژوهشی',
  ctaLink: '/calls',
  enableGlobalSearch: true,
  sectionOrder: initialSections.map(s => s.id),
  featuredResearchCenterIds: ['rc-1', 'rc-2', 'rc-3'],
  featuredArticleIds: ['art-1', 'art-2'],
  featuredPeopleIds: ['p-1', 'p-2', 'p-3'],
  activeCallId: 'call-1'
};

export const initialMediaAssets: MediaAsset[] = [
  {
    id: 'media-1',
    name: 'sharifi-profile.jpg',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    category: 'profiles',
    displayName: 'عکس پروفایل دکتر شریفی',
    fileSize: '۲۴۵ کیلوبایت',
    mimeType: 'image/jpeg',
    altText: 'دکتر محمدرضا شریفی رئیس پژوهشکده هوش مصنوعی',
    uploadedAt: '۱۴۰۵/۰۹/۱۰',
    uploaderName: 'مدیر سیستم',
    isPrivate: false
  },
  {
    id: 'media-2',
    name: 'sina-logo.png',
    url: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=200&q=80',
    category: 'logos',
    displayName: 'لوگوی اصلی مؤسسه سینا',
    fileSize: '۹۸ کیلوبایت',
    mimeType: 'image/png',
    altText: 'لوگوی رسمی مؤسسه پژوهش‌های پیشرفته سینا',
    uploadedAt: '۱۴۰۵/۰۸/۱۵',
    uploaderName: 'مدیر هویت',
    isPrivate: false
  },
  {
    id: 'media-3',
    name: 'ai-center.jpg',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
    category: 'centers',
    displayName: 'تصویر پژوهشکده هوش مصنوعی',
    fileSize: '۱.۲ مگابایت',
    mimeType: 'image/jpeg',
    altText: 'آزمایشگاه تخصصی هوش مصنوعی و پردازش داده',
    uploadedAt: '۱۴۰۵/۰۹/۰۱',
    uploaderName: 'مدیر رسانه',
    isPrivate: false
  }
];

export const initialMenus: MenuItem[] = [
  { id: 'm-1', title: 'صفحه اصلی', path: '/', isEnabled: true, displayOrder: 1, isExternal: false, targetGroup: 'public' },
  { id: 'm-2', title: 'پژوهشکده‌ها', path: '/centers', isEnabled: true, displayOrder: 2, isExternal: false, targetGroup: 'public' },
  { id: 'm-3', title: 'اعضای علمی', path: '/people', isEnabled: true, displayOrder: 3, isExternal: false, targetGroup: 'public' },
  { id: 'm-4', title: 'نشریه علمی', path: '/journal', isEnabled: true, displayOrder: 4, isExternal: false, targetGroup: 'public' },
  { id: 'm-5', title: 'فراخوان‌ها', path: '/calls', isEnabled: true, displayOrder: 5, isExternal: false, targetGroup: 'public' },
  { id: 'm-6', title: 'اطلاعیه‌ها', path: '/announcements', isEnabled: true, displayOrder: 6, isExternal: false, targetGroup: 'public' },
  { id: 'm-7', title: 'تماس با ما', path: '/contact', isEnabled: true, displayOrder: 7, isExternal: false, targetGroup: 'public' },
  { id: 'um-1', title: 'داشبورد پژوهشی', path: '/user/dashboard', isEnabled: true, displayOrder: 1, isExternal: false, targetGroup: 'user_panel' },
  { id: 'um-2', title: 'ثبت پروپوزال', path: '/user/proposals', isEnabled: true, displayOrder: 2, isExternal: false, targetGroup: 'user_panel' },
  { id: 'um-3', title: 'پروفایل من', path: '/user/profile', isEnabled: true, displayOrder: 3, isExternal: false, targetGroup: 'user_panel' }
];

export const initialAnnouncements: Announcement[] = [
  {
    id: 'call-1',
    type: 'call',
    title: 'فراخوان ملی جذب طرح‌های پژوهشی در حوزه هوش مصنوعی مولد',
    content: 'مؤسسه سینا از اساتید، پژوهشگران و شرکت‌های دانش‌بنیان دعوت می‌کند طرح‌های پژوهشی کاربردی خود را تا پایان دی ماه ۱۴۰۵ ارسال نمایند.',
    imageUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80',
    startDate: '1405/09/01',
    endDate: '1405/10/30',
    status: 'published',
    isActiveCall: true
  },
  {
    id: 'ann-1',
    type: 'announcement',
    title: 'برگزاری همایش بین‌المللی فناوری‌های کوانتومی در بهار ۱۴۰۵',
    content: 'دومین همایش بین‌المللی فناوری‌های کوانتومی با حضور دانشمندان برجسته جهان در محل پردیس مرکزی برگزار خواهد شد.',
    imageUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80',
    startDate: '1405/09/15',
    endDate: '1405/12/20',
    status: 'published',
    isActiveCall: false
  }
];

export const initialAppearance: AppearanceSettings = {
  primaryColor: '#142B4A', // Navy
  secondaryColor: '#244A70', // Blue
  fontFamily: 'Vazirmatn',
  visibleSections: initialSections.reduce((acc, sec) => ({ ...acc, [sec.id]: sec.isEnabled }), {}),
  seoTitle: 'مؤسسه پژوهش‌های پیشرفته سینا | سامانه جامع پژوهشی',
  seoDescription: 'مرجع پیشتاز پژوهش‌های بنیادین، فناوری‌های نوین و هدایت علمی نخبگان دانشگاهی.',
  ogImage: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1200&q=80'
};

export const initialAuditLogs: AuditLogEntry[] = [
  {
    id: 'log-1',
    actorName: 'دکتر علیرضا مدیری',
    actorRole: 'مدیر کل سیستم',
    action: 'publish',
    resourceType: 'homepage',
    resourceId: 'home-config',
    oldValue: 'عنوان قبلی سایت',
    newValue: 'عنوان جدید سایت',
    timestamp: '۱۴۰۵/۰۹/۱۴ - ۱۲:۳۰',
    isPublished: true
  },
  {
    id: 'log-2',
    actorName: 'سارا سعادت',
    actorRole: 'مدیر بخش افراد',
    action: 'update',
    resourceType: 'person',
    resourceId: 'p-1',
    oldValue: 'استاد یار',
    newValue: 'استاد تمام',
    timestamp: '۱۴۰۵/۰۹/۱۳ - ۱۰:۱۵',
    isPublished: false
  }
];

export const initialSnapshots: VersionSnapshot[] = [
  {
    id: 'snap-1',
    timestamp: '۱۴۰۵/۰۹/۱۰ - ۰۸:۰۰',
    author: 'مدیر سیستم',
    changesSummary: 'نسخه پایدار اولیه سامانه و تنظیمات پیش‌فرض مؤسسه',
    identity: initialIdentity,
    sections: initialSections,
    homepage: initialHomepageConfig,
    menus: initialMenus,
    appearance: initialAppearance,
    status: 'published'
  }
];
