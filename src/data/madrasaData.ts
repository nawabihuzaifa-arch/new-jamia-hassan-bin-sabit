import { 
  Course, 
  ClassItem, 
  Teacher, 
  Student,
  ClassEnrollment,
  ZakatFund, 
  StudentGuardian, 
  AttendanceNotification, 
  WeeklyProgram, 
  MediaItem, 
  QRPaymentConfig, 
  PaymentRecord,
  WeekdayName,
  PaymentAuditLog,
  CourseSubject,
  BookItem,
  MadrasaHoliday,
  ClassScheduleSlot,
  VideoLesson,
  FreeTrialConfig,
  StudentTrialClaim,
  DigitalBoardState,
  Advertisement,
  FeeInvoice,
  FinancialLedgerEntry,
  AccountantPermissionConfig,
  ZakatImdadPolicyConfig,
  DailyIslamicContent
} from '../types';

export const MADRASA_INFO = {
  name: 'جامعہ حسّان بن ثابتؓ',
  name_en: 'JAMIA HASSAN BIN SABIT',
  name_hi: 'जामिया हस्सान बिन साबित',
  short_name: 'JHB',
  president_en: 'Qari Muhammad Huzaifa Nawabi',
  president_hi: 'क़ारी मुहम्मद हुज़ैफ़ा नवाबी',
  president_ur: 'قاری محمد حذیفہ نوابی',
  address_en: 'B-20/21/1, Okhla Vihar, Shaheen Bagh, New Delhi, India',
  address_hi: 'B-20/21/1, ओखला विहार, शाहीन बाग़, नई दिल्ली, भारत',
  address_ur: 'بی-۲۰/۲۱/۱، اوکھلا وہار، شاہین باغ، نئی دہلی، بھارت',
  currency_code: 'INR',
  currency_symbol: '₹',
  tagline: 'Knowledge • Character • Service',
  tagline_ur: 'علم • کردار • خدمت',
  tagline_hi: 'इल्म • किरदार • ख़िदमत',
  pillars: ['ILM', 'TARBIYA', 'AKHLAQ', 'KHIDMAT'],
  pillars_ur: ['علم', 'تربیت', 'اخلاق', 'خدمت'],
  pillars_hi: ['इल्म', 'तरबियत', 'अख़लाक़', 'ख़िदमत'],
  arabic_quote_1: 'وَقُل رَّبِّ زِدْنِي عِلْمًا',
  arabic_quote_1_meaning: 'And say: My Lord! Increase me in knowledge. (Surah Taha: 114)',
  arabic_quote_2: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
  arabic_quote_2_meaning: 'The best among you are those who learn the Quran and teach it. (Sahih al-Bukhari)',
  contact_note_ur: 'تعلیمی و دفتری معلومات کے لیے پورٹل کے ذریعے رابطہ فرمائیں',
  contact_note_en: 'For institutional inquiries, please contact through the official portal',
  contact_note_hi: 'शैक्षणिक एवं कार्यालयी जानकारी के लिए कृपया आधिकारिक पोर्टल के माध्यम से संपर्क करें'
};

// Phase 3.3: All Seven Selectable Weekdays with English, Urdu & Hindi labels
export const WEEKDAY_OPTIONS: {
  id: WeekdayName;
  name_en: string;
  name_ur: string;
  name_hi: string;
}[] = [
  { id: 'Saturday', name_en: 'Saturday', name_ur: 'ہفتہ', name_hi: 'शनिवार' },
  { id: 'Sunday', name_en: 'Sunday', name_ur: 'اتوار', name_hi: 'रविवार' },
  { id: 'Monday', name_en: 'Monday', name_ur: 'پیر', name_hi: 'सोमवार' },
  { id: 'Tuesday', name_en: 'Tuesday', name_ur: 'منگل', name_hi: 'मंगलवार' },
  { id: 'Wednesday', name_en: 'Wednesday', name_ur: 'بدھ', name_hi: 'बुधवार' },
  { id: 'Thursday', name_en: 'Thursday', name_ur: 'جمعرات', name_hi: 'गुरुवार' },
  { id: 'Friday', name_en: 'Friday', name_ur: 'جمعہ', name_hi: 'शुक्रवार' }
];

export const OFFICIAL_COURSES: Course[] = [
  {
    id: 'diniyat',
    code: 'DIN-101',
    name: 'Diniyat — 5 Years',
    name_ur: 'دینیات (پانچ سالہ نصابِ تعلیم)',
    name_hi: 'दीनियात — ५ वर्षीय पाठ्यक्रम',
    description: 'Comprehensive 5-year structured Islamic foundational program covering belief (Aqeedah), essential Fiqh of worship, Seerat-un-Nabi, daily Sunnahs, and Islamic ethics across five progressive annual levels.',
    description_ur: '۵ سالہ باضابطہ و جامع بنیادی دینی نصاب: عقائد، طہارت و نماز، روزہ و زکوٰۃ، سیرتِ طیبہ اور اسلامی اخلاق و آداب۔',
    description_hi: 'पाँच वर्षीय संरचित इस्लामी आधारभूत पाठ्यक्रम जिसमें अक़ीदा, इबादत के मसाइल, सीरत-उन-नबी ﷺ और इस्लामी नैतिकता शामिल हैं।',
    duration: '5 Years',
    duration_ur: '۵ سالہ (۵ درجات)',
    duration_hi: '५ वर्ष (५ स्तर)',
    is_alima_only: false,
    total_levels: 5,
    category: 'core',
    learning_mode: 'both',
    levels: [
      {
        id: 'din-lvl-1',
        course_id: 'diniyat',
        level_number: 1,
        level_name: 'Year 1: Sal-e-Awwal (Foundation)',
        level_name_ur: 'سالِ اول: بنیادی عقائد و طہارت',
        level_name_hi: 'प्रथम वर्ष: बुनियादी अक़ीदा व तहारत',
        description: 'Iman & Aqeedah essentials, Taharah rules, daily Adhkar and basic Sunnahs.',
        description_ur: 'ایمان و عقائد، وضو و طہارت کے بنیادی احکام، اور روزمرہ مسنون دعائیں۔',
        description_hi: 'ईमान व अक़ीदा, वुज़ू व तहारत के आवश्यक नियम और दैनिक मसनून दुआएं।'
      },
      {
        id: 'din-lvl-2',
        course_id: 'diniyat',
        level_number: 2,
        level_name: 'Year 2: Sal-e-Domi (Worship & Seerat)',
        level_name_ur: 'سالِ دوم: احکامِ نماز و روزہ، سیرتِ طیبہ',
        level_name_hi: 'द्वितीय वर्ष: नमाज़, रोज़ा व सीरत-ए-तैयबा',
        description: 'Detailed Salah & Sawm rulings, Seerat-un-Nabi, and practical Islamic living.',
        description_ur: 'نماز و روزے کے تفصیلی احکام، سیرت خاتم النبیینﷺ، اور عملی دینی زندگی۔',
        description_hi: 'नमाज़ और रोज़े के विस्तृत मसाइल, सीरत-उन-नबी ﷺ और व्यावहारिक इस्लामी जीवन।'
      },
      {
        id: 'din-lvl-3',
        course_id: 'diniyat',
        level_number: 3,
        level_name: 'Year 3: Sal-e-Sevvam (Muamalat & Quranic Arabic)',
        level_name_ur: 'سالِ سوم: زکوٰۃ و معاملات، قرآنی عربی مبادیات',
        level_name_hi: 'तृतीय वर्ष: ज़कात, मामलात व क़ुरआनी अरबी',
        description: 'Zakat, Halal transactions, rights of parents & neighbours, introductory Arabic vocabulary.',
        description_ur: 'زکوٰۃ و صدقات، حلال و حرام کے مسائل، حقوق العباد اور ابتدائی قرآنی عربی۔',
        description_hi: 'ज़कात व सदक़ात, हलाल-हराम के नियम, हुक़ूक़-उल-इबाद और प्रारंभिक अरबी।'
      },
      {
        id: 'din-lvl-4',
        course_id: 'diniyat',
        level_number: 4,
        level_name: 'Year 4: Sal-e-Chaharam (Tafseer & Masnoon Duas)',
        level_name_ur: 'سالِ چہارم: منتخب تفسیری اسباق و مسنون دعائیں',
        level_name_hi: 'चतुर्थ वर्ष: चयनित तफ़सीर व मसनून दुआएं',
        description: 'Selected Quranic Surahs translation, essential Hadith collection, and community ethics.',
        description_ur: 'منتخب سورتوں کا ترجمہ و فہم، مسنون دعائیں اور اسلامی معاشرت کے آداب۔',
        description_hi: 'चयनित सूरतों का अनुवाद, मसनून दुआएं और सामाजिक इस्लामी आदाब।'
      },
      {
        id: 'din-lvl-5',
        course_id: 'diniyat',
        level_number: 5,
        level_name: 'Year 5: Sal-e-Panjam (Hadith & Completion)',
        level_name_ur: 'سالِ پنجم: حدیث شریف، اخلاقیات و تکمیلِ نصاب',
        level_name_hi: 'पंचम वर्ष: हदीस शरीफ़ व पाठ्यक्रम समापन',
        description: 'Forty Hadiths of Imam Nawawi, Islamic civilization, comparative ethics, and Sanad-e-Takmeel.',
        description_ur: 'اربعین نووی احادیث مبارکہ، اسلامی تاریخ و تہذیب اور سندِ تکمیلِ نصاب۔',
        description_hi: 'अर्बईन नववी हदीसें, इस्लामी इतिहास और सनद-ए-तक्मील।'
      }
    ]
  },
  {
    id: 'nazra-ul-quran',
    code: 'NQ-102',
    name: 'Nazra-ul-Quran — 1 Year',
    name_ur: 'ناظرہ قرآن کریم (۱ سالہ)',
    name_hi: 'नाज़रा-उल-क़ुरआन — १ वर्ष',
    description: 'Accurate reading of the Holy Quran from basic Qaida through complete recitation with standard phonetic rules.',
    description_ur: 'نورانی قاعدہ سے لے کر مکمل قرآن مجید کی درست مخارج اور روانی کے ساتھ ناظرہ قراءت۔',
    description_hi: 'नूरानी क़ायदा से लेकर पूर्ण क़ुरआन मजीद की सही मख़ारिज और प्रवाह के साथ तिलावत।',
    duration: '1 Year',
    duration_ur: '۱ سالہ',
    duration_hi: '१ वर्ष',
    is_alima_only: false,
    total_levels: 1,
    category: 'quran',
    learning_mode: 'both'
  },
  {
    id: 'hifz-ul-quran',
    code: 'HQ-103',
    name: 'Hifz-ul-Quran — 3 Years',
    name_ur: 'حفظ القرآن الکریم (۳ سالہ)',
    name_hi: 'हिफ़्ज़-उल-क़ुरआन — ३ वर्ष',
    description: 'Complete memorization of the Holy Quran with structured daily Sabaq, Sabqi, and Manzil revisions.',
    description_ur: 'قرآن مجید کا باقاعدہ حفظ، مع روزانہ سبق، سبقی اور منزل کا مستحکم و منظم نظام۔',
    description_hi: 'संपूर्ण क़ुरआन मजीद का नियमित हिफ़्ज़, दैनिक सबक़, सबक़ी और मंज़िल दोहराव के साथ।',
    duration: '3 Years',
    duration_ur: '۳ سالہ',
    duration_hi: '३ वर्ष',
    is_alima_only: false,
    total_levels: 3,
    category: 'quran',
    learning_mode: 'both'
  },
  {
    id: 'tajweed-qiraat',
    code: 'TQ-104',
    name: 'Tajweed & Qiraat — 1 Year',
    name_ur: 'تجوید و قراءت (۱ سالہ)',
    name_hi: 'तजवीद व क़िराअत — १ वर्ष',
    description: 'Classical science of phonetics, articulation points (Makharij), rules of Waqf, and recitation excellence.',
    description_ur: 'مخارج و صفات، احکامِ وقف و وصل اور لحنِ جلی و خفی سے پاک تجوید و قراءت کی باضابطہ مشق۔',
    description_hi: 'मख़ारिज व सिफ़ात, वक़्फ़ के नियम और शुद्ध उच्चारण के साथ क़िराअत का प्रशिक्षण।',
    duration: '1 Year',
    duration_ur: '۱ سالہ',
    duration_hi: '१ वर्ष',
    is_alima_only: false,
    total_levels: 1,
    category: 'quran',
    learning_mode: 'both'
  },
  {
    id: 'alima-course',
    code: 'AC-501',
    name: '5-Year Alima Course for Women — 5 Years',
    name_ur: '۵ سالہ عالمہ کورس برائے طالبات',
    name_hi: 'छात्राओं हेतु ५ वर्षीय आलिमा पाठ्यक्रम',
    description: 'Comprehensive 5-year classical Islamic scholar curriculum exclusively designed for female students across five authentic academic levels.',
    description_ur: 'طالبات کے لیے ۵ سالہ مستند و باضابطہ عالمہ کورس: تفسیر، حدیث شریف، فقہ اور عربی گرائمر۔',
    description_hi: 'केवल छात्राओं के लिए ५ वर्षीय प्रामाणिक आलिमा पाठ्यक्रम: तफ़सीर, हदीस, फ़िक़्ह और अरबी व्याकरण।',
    duration: '5 Years',
    duration_ur: '۵ سالہ (۵ درجات)',
    duration_hi: '५ वर्ष (५ स्तर)',
    is_alima_only: true,
    total_levels: 5,
    category: 'girls',
    learning_mode: 'both',
    levels: [
      {
        id: 'alima-lvl-1',
        course_id: 'alima-course',
        level_number: 1,
        level_name: 'Level 1: I’dadiyah (Preparatory Year)',
        level_name_ur: 'درجہ اول: اعدادیہ (ابتدائی عربی و تجوید)',
        level_name_hi: 'स्तर १: इदादिया (प्रारंभिक अरबी व तजवीद)',
        description: 'Preparatory Arabic morphology (Sarf), introductory grammar (Nahw), Tajweed recitation, and foundational Fiqh.',
        description_ur: 'ابتدائی علم الصرف، بنیادی علم النحو، ناظرہ مع تجوید، اور ضروریاتِ دین و طہارت۔',
        description_hi: 'प्रारंभिक सर्फ़ व नह्व, तजवीद के साथ तिलावत और बुनियादी फ़िक़्ह।'
      },
      {
        id: 'alima-lvl-2',
        course_id: 'alima-course',
        level_number: 2,
        level_name: 'Level 2: Ula (Year 1)',
        level_name_ur: 'درجہ دوم: اولیٰ (قدوری و نحو میر)',
        level_name_hi: 'स्तर २: ऊला (क़ुदूरी व नह्व मीर)',
        description: 'Mukhtasar al-Quduri (Taharah & Salah), Nahw Meer, Tas-heel al-Mantiq, and Seerat-un-Nabi.',
        description_ur: 'مختصر القدوری (طہارت و نماز)، نحو میر، تیسیر المنطق اور سیرت خاتم النبیینﷺ۔',
        description_hi: 'मुख़्तसर अल-क़ुदूरी, नह्व मीर, तसहील-उल-मंतिक़ और सीरत-उन-नबी ﷺ।'
      },
      {
        id: 'alima-lvl-3',
        course_id: 'alima-course',
        level_number: 3,
        level_name: 'Level 3: Saniyah (Year 2)',
        level_name_ur: 'درجہ سوم: ثانیہ (کنز الدقائق و ترجمہ قرآن)',
        level_name_hi: 'स्तर ३: सानिया (कंज़-उद-दक़ाइक़ व तर्जुमा क़ुरआन)',
        description: 'Kanz al-Daqaiq, Quran translation with grammatical analysis, Usul ash-Shashi, and Balaghah.',
        description_ur: 'کنز الدقائق (معاملات)، ترجمۃ القرآن الکریم، اصول الشاشی، اور بنیادی عربی بلاغت۔',
        description_hi: 'कंज़-उद-दक़ाइक़, क़ुरआन अनुवाद, उसूल-अश-शाशी और अरबी बलाग़त।'
      },
      {
        id: 'alima-lvl-4',
        course_id: 'alima-course',
        level_number: 4,
        level_name: 'Level 4: Salisah (Year 3)',
        level_name_ur: 'درجہ چہارم: ثالثہ (مشکوۃ المصابیح و جلالین)',
        level_name_hi: 'स्तर ४: सालिसा (मिश्कात व जलालैन)',
        description: 'Mishkat al-Masabih (Hadith), Tafseer al-Jalalayn, al-Hidayah, and contemporary Fiqhi matters.',
        description_ur: 'مشکوٰۃ المصابیح (احادیث مبارکہ)، تفسیر جلالین، اور فقہ کی کتاب الہدایہ۔',
        description_hi: 'मिश्कात-उल-मसाबीह, तफ़सीर जलालैन, अल-हिदाया और समकालीन फ़िक़्ही मसाइल।'
      },
      {
        id: 'alima-lvl-5',
        course_id: 'alima-course',
        level_number: 5,
        level_name: 'Level 5: Dawrah (Final Hadith Year)',
        level_name_ur: 'درجہ پنجم: دورہ (دورۂ حدیث شریف و سندِ فراغت)',
        level_name_hi: 'स्तर ५: दौरा-ए-हदीस (अंतिम वर्ष व सनद)',
        description: 'The Sahihayn (Sahih al-Bukhari, Sahih Muslim), Sunan collections, and conferring of the Sanad-e-Fazilat.',
        description_ur: 'صحیح بخاری، صحیح مسلم اور سنن اربعہ کی تدریس مع سندِ فضیلت و فراغت۔',
        description_hi: 'सहीह बुख़ारी, सहीह मुस्लिम व सिहाह सित्ता का अध्ययन एवं सनद-ए-फ़ज़ीलत।'
      }
    ]
  },
  {
    id: 'urdu-language',
    code: 'UL-105',
    name: 'Urdu Language — 6 Months',
    name_ur: 'اردو زبان (۶ ماہ)',
    name_hi: 'उर्दू भाषा पाठ्यक्रम — ६ माह',
    description: 'Reading, comprehension, fluent speaking, composition, and classical Islamic literature reading in Urdu.',
    description_ur: 'اردو زبان کی درست قراءت، تفہیم، تحریر، املا اور اسلامی ادب کا مطالعہ۔',
    description_hi: 'उर्दू पठन, लेखन, शुद्ध उच्चारण और क्लासिकल इस्लामी साहित्य का अध्ययन।',
    duration: '6 Months',
    duration_ur: '۶ ماہ',
    duration_hi: '६ माह',
    is_alima_only: false,
    total_levels: 1,
    category: 'specialized',
    learning_mode: 'both'
  },
  {
    id: 'arabic-language',
    code: 'AL-106',
    name: 'Arabic Language — 1 Year',
    name_ur: 'عربی زبان (۱ سالہ)',
    name_hi: 'अरबी भाषा पाठ्यक्रम — १ वर्ष',
    description: 'Classical and conversational Arabic, grammar (Sarf & Nahw), and reading classical Islamic texts.',
    description_ur: 'قرآنی اور روایتی عربی بول چال، صرف، نحو اور کتبِ اسلامیہ کے فہم کی باقاعدہ تربیت۔',
    description_hi: 'क़ुरआनी और संवादात्मक अरबी, सर्फ़ व नह्व और इस्लामी ग्रंथों के अध्ययन का प्रशिक्षण।',
    duration: '1 Year',
    duration_ur: '۱ سالہ',
    duration_hi: '१ वर्ष',
    is_alima_only: false,
    total_levels: 1,
    category: 'specialized',
    learning_mode: 'both'
  },
  {
    id: 'english-language',
    code: 'EL-107',
    name: 'English Language — 1 Year',
    name_ur: 'انگریزی زبان (۱ سالہ)',
    name_hi: 'अंग्रेज़ी भाषा पाठ्यक्रम — १ वर्ष',
    description: 'English communication, grammar, functional writing, and contemporary Islamic discourse presentation.',
    description_ur: 'انگریزی زبان میں گفتگو، گرائمر، تحریر اور عصرِ حاضر میں اسلامی افکار کے ابلاغ کی مہارت۔',
    description_hi: 'अंग्रेज़ी संवाद, व्याकरण, लेखन और आधुनिक संदर्भ में इस्लामी विचारों की प्रस्तुति।',
    duration: '1 Year',
    duration_ur: '۱ سالہ',
    duration_hi: '१ वर्ष',
    is_alima_only: false,
    total_levels: 1,
    category: 'specialized',
    learning_mode: 'both'
  }
];

// Preserved separate Tafseer-e-Quran Live halaqah (NOT a ninth official course)
// Along with separate Online and Offline class records for all 8 official courses
export const INITIAL_CLASSES: ClassItem[] = [
  // Preserved Tafseer Live Halaqah (Online)
  {
    id: 'cls-on-tafseer',
    name: 'Tafseer-e-Quran Live Halaqah',
    name_ur: 'تفسیر القرآن لائیو حلقہ مبارکہ',
    course_id: 'tarjuma-tafseer',
    teacher_id: 'tch-001',
    teacher_name: 'Hazrat Maulana Dr. Saeed Ahmad',
    teacher_name_ur: 'حضرت مولانا ڈاکٹر سعید احمد',
    class_type: 'online',
    schedule_days: ['Saturday', 'Sunday'],
    schedule_time: '08:00 PM - 09:30 PM IST',
    meeting_link: 'https://meet.google.com/hbn-tafs-live',
    status: 'scheduled',
    is_alima_only: false,
    room_number: 'Online Halaqah Hall'
  },
  // 1. Diniyat — 5 Years (Offline Class)
  {
    id: 'cls-diniyat-morning',
    name: 'Diniyat Foundation Circle (Offline)',
    name_ur: 'دینیات بنیادی کلاس (حضوری - کیمپس)',
    course_id: 'diniyat',
    teacher_id: 'tch-002',
    teacher_name: 'Qari Muhammad Bilal',
    teacher_name_ur: 'قاری محمد بلال',
    class_type: 'offline',
    schedule_days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'],
    schedule_time: '08:00 AM - 09:30 AM',
    status: 'scheduled',
    is_alima_only: false,
    room_number: 'Room 101 (Main Campus)'
  },
  // 1. Diniyat — 5 Years (Online Class)
  {
    id: 'cls-diniyat-online',
    name: 'Diniyat 5-Year Global Academy (Online)',
    name_ur: 'دینیات ۵ سالہ اکیڈمی (آن لائن شفٹ)',
    course_id: 'diniyat',
    teacher_id: 'tch-003',
    teacher_name: 'Mufti Tariq Mahmood',
    teacher_name_ur: 'مفتی طارق محمود',
    class_type: 'online',
    schedule_days: ['Monday', 'Wednesday', 'Friday'],
    schedule_time: '06:00 PM - 07:30 PM IST',
    meeting_link: 'https://meet.google.com/jhb-din-live',
    status: 'scheduled',
    is_alima_only: false,
    room_number: 'Virtual Classroom D1'
  },
  // 2. Nazra-ul-Quran (Offline Class)
  {
    id: 'cls-nazra-offline',
    name: 'Nazra-ul-Quran Campus Circle (Offline)',
    name_ur: 'ناظرہ قرآن کریم (حضوری کلاس)',
    course_id: 'nazra-ul-quran',
    teacher_id: 'tch-002',
    teacher_name: 'Qari Muhammad Bilal',
    teacher_name_ur: 'قاری محمد بلال',
    class_type: 'offline',
    schedule_days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'],
    schedule_time: '09:30 AM - 11:00 AM',
    status: 'scheduled',
    is_alima_only: false,
    room_number: 'Room 102 (Main Campus)'
  },
  // 2. Nazra-ul-Quran (Online Class)
  {
    id: 'cls-nazra-online',
    name: 'Nazra-ul-Quran Evening Batch (Online)',
    name_ur: 'ناظرہ قرآن کریم (آن لائن شام شفٹ)',
    course_id: 'nazra-ul-quran',
    teacher_id: 'tch-002',
    teacher_name: 'Qari Muhammad Bilal',
    teacher_name_ur: 'قاری محمد بلال',
    class_type: 'online',
    schedule_days: ['Saturday', 'Sunday'],
    schedule_time: '04:00 PM - 05:30 PM IST',
    meeting_link: 'https://meet.google.com/jhb-nazra-live',
    status: 'scheduled',
    is_alima_only: false,
    room_number: 'Virtual Room N1'
  },
  // 3. Hifz-ul-Quran (Offline Class)
  {
    id: 'cls-hifz-morning',
    name: 'Hifz-ul-Quran Morning Circle (Offline)',
    name_ur: 'حفظ القرآن الکریم: صبح کی شفٹ (سبق و سبقی)',
    course_id: 'hifz-ul-quran',
    teacher_id: 'tch-002',
    teacher_name: 'Qari Muhammad Bilal',
    teacher_name_ur: 'قاری محمد بلال',
    class_type: 'offline',
    schedule_days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Saturday'],
    schedule_time: '06:30 AM - 09:30 AM',
    status: 'scheduled',
    is_alima_only: false,
    room_number: 'Hifz Hall (Main Campus)'
  },
  // 3. Hifz-ul-Quran (Online Class)
  {
    id: 'cls-hifz-online',
    name: 'Hifz-ul-Quran Global Revision (Online)',
    name_ur: 'حفظ القرآن الکریم: آن لائن منزل و سبقی',
    course_id: 'hifz-ul-quran',
    teacher_id: 'tch-002',
    teacher_name: 'Qari Muhammad Bilal',
    teacher_name_ur: 'قاری محمد بلال',
    class_type: 'online',
    schedule_days: ['Monday', 'Wednesday', 'Friday'],
    schedule_time: '05:00 PM - 07:00 PM IST',
    meeting_link: 'https://meet.google.com/jhb-hifz-live',
    status: 'scheduled',
    is_alima_only: false,
    room_number: 'Virtual Hifz Room'
  },
  // 4. Tajweed & Qiraat (Offline Class)
  {
    id: 'cls-tajweed-offline',
    name: 'Tajweed & Qiraat Studio (Offline)',
    name_ur: 'تجوید و قراءت کیمپس کلاس (مخارج و صفات)',
    course_id: 'tajweed-qiraat',
    teacher_id: 'tch-003',
    teacher_name: 'Mufti Tariq Mahmood',
    teacher_name_ur: 'مفتی طارق محمود',
    class_type: 'offline',
    schedule_days: ['Tuesday', 'Thursday'],
    schedule_time: '11:00 AM - 12:30 PM',
    status: 'scheduled',
    is_alima_only: false,
    room_number: 'Qiraat Studio (Room 103)'
  },
  // 4. Tajweed & Qiraat (Online Class)
  {
    id: 'cls-tajweed-online',
    name: 'Tajweed & Phonetics Live (Online)',
    name_ur: 'تجوید و قراءت لائیو سرکل (آن لائن)',
    course_id: 'tajweed-qiraat',
    teacher_id: 'tch-003',
    teacher_name: 'Mufti Tariq Mahmood',
    teacher_name_ur: 'مفتی طارق محمود',
    class_type: 'online',
    schedule_days: ['Friday', 'Sunday'],
    schedule_time: '07:30 PM - 09:00 PM IST',
    meeting_link: 'https://meet.google.com/jhb-tjw-live',
    status: 'scheduled',
    is_alima_only: false,
    room_number: 'Virtual Qiraat Hall'
  },
  // 5. 5-Year Alima Course for Women (Online Level 1)
  {
    id: 'cls-alima-idadia',
    name: 'Alima Class Level 1: I’dadiyah (Online)',
    name_ur: 'طالبات درجہ اعدادیہ: علم الصرف و النحو (آن لائن)',
    course_id: 'alima-course',
    teacher_id: 'tch-004',
    teacher_name: 'Mohtarma Ustaza Fatima Zahra',
    teacher_name_ur: 'محترمہ استاد فاطمہ زہرا صاحبہ',
    class_type: 'online',
    schedule_days: ['Monday', 'Wednesday', 'Friday'],
    schedule_time: '03:00 PM - 05:00 PM IST',
    meeting_link: 'https://meet.google.com/banat-idadia-priv',
    status: 'scheduled',
    is_alima_only: true,
    room_number: 'Banat Digital Wing - Room B1'
  },
  // 5. 5-Year Alima Course for Women (Offline Level 2)
  {
    id: 'cls-alima-offline-ula',
    name: 'Alima Class Level 2: Ula (Offline)',
    name_ur: 'طالبات درجہ اولیٰ: قدوری و نحو میر (حضوری شعبۂ بنات)',
    course_id: 'alima-course',
    teacher_id: 'tch-004',
    teacher_name: 'Mohtarma Ustaza Fatima Zahra',
    teacher_name_ur: 'محترمہ استاد فاطمہ زہرا صاحبہ',
    class_type: 'offline',
    schedule_days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'],
    schedule_time: '09:00 AM - 12:00 PM',
    status: 'scheduled',
    is_alima_only: true,
    room_number: 'Banat Campus Wing - Hall A'
  },
  // 5. 5-Year Alima Course for Women (Online Level 5)
  {
    id: 'cls-alima-dawrah',
    name: 'Alima Class Level 5: Dawrah (Online)',
    name_ur: 'طالبات درجہ دورہ: صحیح بخاری شریف (آن لائن)',
    course_id: 'alima-course',
    teacher_id: 'tch-004',
    teacher_name: 'Mohtarma Ustaza Fatima Zahra',
    teacher_name_ur: 'محترمہ استاد فاطمہ زہرا صاحبہ',
    class_type: 'online',
    schedule_days: ['Tuesday', 'Thursday'],
    schedule_time: '04:00 PM - 06:00 PM IST',
    meeting_link: 'https://meet.google.com/banat-dawrah-priv',
    status: 'scheduled',
    is_alima_only: true,
    room_number: 'Banat Digital Wing - Room B5'
  },
  // 6. Urdu Language (Offline Class)
  {
    id: 'cls-urdu-offline',
    name: 'Urdu Language & Composition (Offline)',
    name_ur: 'اردو زبان و نگارش (حضوری کلاس)',
    course_id: 'urdu-language',
    teacher_id: 'tch-003',
    teacher_name: 'Mufti Tariq Mahmood',
    teacher_name_ur: 'مفتی طارق محمود',
    class_type: 'offline',
    schedule_days: ['Monday', 'Wednesday'],
    schedule_time: '02:00 PM - 03:30 PM',
    status: 'scheduled',
    is_alima_only: false,
    room_number: 'Language Lab - Room 201'
  },
  // 6. Urdu Language (Online Class)
  {
    id: 'cls-urdu-online',
    name: 'Urdu Discourse & Literature (Online)',
    name_ur: 'اردو زبان و ادبیات (آن لائن ویبینار)',
    course_id: 'urdu-language',
    teacher_id: 'tch-003',
    teacher_name: 'Mufti Tariq Mahmood',
    teacher_name_ur: 'مفتی طارق محمود',
    class_type: 'online',
    schedule_days: ['Saturday', 'Sunday'],
    schedule_time: '03:00 PM - 04:30 PM IST',
    meeting_link: 'https://meet.google.com/jhb-urdu-live',
    status: 'scheduled',
    is_alima_only: false,
    room_number: 'Virtual Language Lab'
  },
  // 7. Arabic Language (Offline Class)
  {
    id: 'cls-arabic-offline',
    name: 'Arabic Grammar & Classical Lexicon (Offline)',
    name_ur: 'عربی زبان و قواعد (حضوری کلاس)',
    course_id: 'arabic-language',
    teacher_id: 'tch-003',
    teacher_name: 'Mufti Tariq Mahmood',
    teacher_name_ur: 'مفتی طارق محمود',
    class_type: 'offline',
    schedule_days: ['Tuesday', 'Thursday'],
    schedule_time: '02:00 PM - 03:30 PM',
    status: 'scheduled',
    is_alima_only: false,
    room_number: 'Language Lab - Room 202'
  },
  // 7. Arabic Language (Online Class)
  {
    id: 'cls-arabic-spoken',
    name: 'Arabic Spoken & Quranic Syntax (Online)',
    name_ur: 'عربی بول چال و قرآنی نحوی مشق (آن لائن)',
    course_id: 'arabic-language',
    teacher_id: 'tch-003',
    teacher_name: 'Mufti Tariq Mahmood',
    teacher_name_ur: 'مفتی طارق محمود',
    class_type: 'online',
    schedule_days: ['Friday', 'Saturday'],
    schedule_time: '06:00 PM - 07:30 PM IST',
    meeting_link: 'https://meet.google.com/arab-spk-live',
    status: 'scheduled',
    is_alima_only: false,
    room_number: 'Virtual Arabic Studio'
  },
  // 8. English Language (Offline Class)
  {
    id: 'cls-english-offline',
    name: 'English Functional Writing & Speech (Offline)',
    name_ur: 'انگریزی مواصلات و تقریر (حضوری کلاس)',
    course_id: 'english-language',
    teacher_id: 'tch-003',
    teacher_name: 'Mufti Tariq Mahmood',
    teacher_name_ur: 'مفتی طارق محمود',
    class_type: 'offline',
    schedule_days: ['Monday', 'Wednesday'],
    schedule_time: '03:30 PM - 05:00 PM',
    status: 'scheduled',
    is_alima_only: false,
    room_number: 'Language Lab - Room 203'
  },
  // 8. English Language (Online Class)
  {
    id: 'cls-english-online',
    name: 'English Discourse & Communication (Online)',
    name_ur: 'انگریزی تحریر و ابلاغ (آن لائن کلاس)',
    course_id: 'english-language',
    teacher_id: 'tch-003',
    teacher_name: 'Mufti Tariq Mahmood',
    teacher_name_ur: 'مفتی طارق محمود',
    class_type: 'online',
    schedule_days: ['Tuesday', 'Friday'],
    schedule_time: '08:00 PM - 09:30 PM IST',
    meeting_link: 'https://meet.google.com/jhb-eng-live',
    status: 'scheduled',
    is_alima_only: false,
    room_number: 'Virtual English Room'
  }
];

export const INITIAL_TEACHERS: Teacher[] = [
  {
    id: 'tch-001',
    profile_id: 'prf-tch-001',
    employee_id: 'EMP-001',
    name: 'Dr. Saeed Ahmad',
    name_ur: 'ڈاکٹر سعید احمد (استاذ الحدیث)',
    specialization: 'Tafseer & Hadith',
    specialization_ur: 'شعبہ تفسیر و حدیث شریف',
    qualification: 'Shahadat-ul-Alimiyyah, Ph.D. Islamic Studies',
    qualification_ur: 'شہادۃ العالمیہ، پی ایچ ڈی علومِ اسلامیہ',
    email: '',
    phone: '',
    teaching_mode: 'both',
    is_alima_teacher: false,
    is_active: true,
    employment_status: 'active',
    avatar_url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    assigned_course_ids: ['diniyat', 'tarjuma-tafseer'],
    assigned_classes_names: ['Diniyat Morning Batch', 'Tafseer Halaqah Live']
  },
  {
    id: 'tch-002',
    profile_id: 'prf-tch-002',
    employee_id: 'EMP-002',
    name: 'Qari Muhammad Bilal',
    name_ur: 'قاری محمد بلال (استاذ التجوید)',
    specialization: 'Qiraat & Hifz',
    specialization_ur: 'شعبہ قراءت و تحفیظ القرآن',
    qualification: 'Ijazah in Hafs & Qiraat-e-Saba',
    qualification_ur: 'اجازہ فی روایۃ حفص و قراءاتِ سبعہ',
    email: '',
    phone: '',
    teaching_mode: 'both',
    is_alima_teacher: false,
    is_active: true,
    employment_status: 'active',
    avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    assigned_course_ids: ['nazra-ul-quran', 'hifz-ul-quran'],
    assigned_classes_names: ['Hifz-ul-Quran Morning', 'Nazra-ul-Quran Evening']
  },
  {
    id: 'tch-003',
    profile_id: 'prf-tch-003',
    employee_id: 'EMP-003',
    name: 'Maulana Tariq Jamil Qasmi',
    name_ur: 'مولانا طارق جمیل قاسمی',
    specialization: 'Arabic Language & Fiqh',
    specialization_ur: 'عربی زبان و علومِ فقہ',
    qualification: 'Fazil Dars-e-Nizami (Wafaq-ul-Madaris)',
    qualification_ur: 'فاضل درسِ نظامی (وفاق المدارس العربیہ)',
    email: '',
    phone: '',
    teaching_mode: 'offline',
    is_alima_teacher: false,
    is_active: true,
    employment_status: 'active',
    avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    assigned_course_ids: ['arabic-language', 'diniyat'],
    assigned_classes_names: ['Arabic Grammar & Speaking (Main Campus)']
  },
  {
    id: 'tch-004',
    profile_id: 'prf-tch-004',
    employee_id: 'EMP-004',
    name: 'Ustadha Fatima Zahra',
    name_ur: 'استادہ فاطمہ زہرا (صدر معلمات)',
    specialization: 'Banat Studies & Hadith',
    specialization_ur: 'شعبہ تعلیم البنات (عالمہ کورس)',
    qualification: 'Alimiyyah Degree with Honors, Banat Academy',
    qualification_ur: 'شہادۃ العالمیہ للبنات، جامعہ حسّان بن ثابتؓ',
    email: '',
    phone: '',
    teaching_mode: 'both',
    is_alima_teacher: true,
    is_active: true,
    employment_status: 'active',
    avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    assigned_course_ids: ['alima-course'],
    assigned_classes_names: ['Alima Course — Dawrah Hadith & Ula']
  },
  {
    id: 'tch-005',
    profile_id: 'prf-tch-005',
    employee_id: 'EMP-005',
    name: 'Mufti Muhammad Arshad',
    name_ur: 'مفتی محمد ارشد (صدرِ جامعہ)',
    specialization: 'Islamic Jurisprudence & Fatawa',
    specialization_ur: 'شعبہ افتاء و فقہ اسلامی',
    qualification: 'Takhassus Fil Fiqh, Shahadat-ul-Alimiyyah',
    qualification_ur: 'تخصص فی الفقہ الاسلامی، دار العلوم',
    email: '',
    phone: '',
    teaching_mode: 'both',
    is_alima_teacher: false,
    is_active: true,
    employment_status: 'active',
    avatar_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
    assigned_course_ids: ['diniyat', 'tarjuma-tafseer'],
    assigned_classes_names: ['Advanced Fiqh & Fatawa Council']
  },
  {
    id: 'tch-006',
    profile_id: 'prf-tch-006',
    employee_id: 'EMP-006',
    name: 'Qari Abdul Rasheed',
    name_ur: 'قاری عبد الرشید (استاذ التجوید)',
    specialization: 'Tajweed & Qiraat-e-Saba',
    specialization_ur: 'تجویدِ متقنہ و قراءاتِ سبعہ',
    qualification: 'Sanad Tajweed & Qiraat, Jamia Ashrafia',
    qualification_ur: 'سند تجوید و قراءات، جامعہ اشرفیہ',
    email: '',
    phone: '',
    teaching_mode: 'online',
    is_alima_teacher: false,
    is_active: true,
    employment_status: 'active',
    avatar_url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
    assigned_course_ids: ['tajweed-qiraat'],
    assigned_classes_names: ['Special Tajweed Intensive Online']
  },
  {
    id: 'tch-007',
    profile_id: 'prf-tch-007',
    employee_id: 'EMP-007',
    name: 'Maulana Hafiz Zubair',
    name_ur: 'مولانا حافظ زبیر احمد',
    specialization: 'Urdu & Islamic Literature',
    specialization_ur: 'اردو زبان، ادب و دینی اخلاقیات',
    qualification: 'M.A. Urdu & Dars-e-Nizami',
    qualification_ur: 'ایم اے اردو و درسِ نظامی',
    email: '',
    phone: '',
    teaching_mode: 'offline',
    is_alima_teacher: false,
    is_active: true,
    employment_status: 'active',
    avatar_url: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80',
    assigned_course_ids: ['urdu-language'],
    assigned_classes_names: ['Urdu Language & Classical Insha']
  },
  {
    id: 'tch-008',
    profile_id: 'prf-tch-008',
    employee_id: 'EMP-008',
    name: 'Ustadha Maryam Siddiqa',
    name_ur: 'استادہ مریم صدیقہ (معلمہ بنات)',
    specialization: 'English & Basic Islamic Sciences',
    specialization_ur: 'انگریزی زبان و ابتدائی علومِ اسلامیہ',
    qualification: 'B.S. English Linguistics, Alimah Fazilah',
    qualification_ur: 'بی ایس لسانیات، فاضلہ عالمہ',
    email: '',
    phone: '',
    teaching_mode: 'online',
    is_alima_teacher: true,
    is_active: true,
    employment_status: 'active',
    avatar_url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    assigned_course_ids: ['english-language', 'alima-course'],
    assigned_classes_names: ['English Language for Islamic Scholars (Online)']
  }
];

export const ZAKAT_FUNDS: ZakatFund[] = [
  {
    id: 'zk-students',
    title: 'Deserving Students Education Fund',
    title_ur: 'مستحق طلبہ کی کفالت فنڈ',
    title_hi: 'ज़रूरतमंद छात्र शिक्षा कोष',
    category: 'talib_ilm',
    balance: 485000,
    target_amount: 1200000,
    description: 'Direct support for deserving students covering textbooks, tuition, and living costs.',
    description_ur: 'قرآن و علومِ اسلامیہ کے مستحق طلبہ و طالبات کے تعلیمی اخراجات اور کتب کی کفالت۔',
    description_hi: 'क़ुरआन व इस्लामी उलूम के ज़रूरतमंद छात्र-छात्राओं की पुस्तकों, ट्यूशन और आवास का सीधा सहयोग।'
  },
  {
    id: 'zk-books',
    title: 'Books & Educational Resources Fund',
    title_ur: 'مکتبہ کتب و نصاب فنڈ',
    title_hi: 'पुस्तक एवं शैक्षणिक संसाधन कोष',
    category: 'kutub',
    balance: 140000,
    target_amount: 350000,
    description: 'Provision of textbooks and reference works for registered students.',
    description_ur: 'طلبہ اور طالبات کے لیے نصابی و دینی کتب کی فراہمی۔',
    description_hi: 'पंजीकृत छात्र-छात्राओं के लिए पाठ्यक्रम और संदर्भ पुस्तकों की व्यवस्था।'
  },
  {
    id: 'zk-imdad-emergency',
    title: 'Welfare & Emergency Relief Fund',
    title_ur: 'امدادِ مساکین و رفاہی فنڈ',
    title_hi: 'कल्याण एवं आपातकालीन राहत कोष',
    category: 'general',
    balance: 310000,
    target_amount: 800000,
    description: 'Emergency assistance for deserving families and medical relief.',
    description_ur: 'مستحق و نادار خاندانوں کے لیے شرعی قواعد کے مطابق امداد۔',
    description_hi: 'ज़रूरतमंद परिवारों के लिए शरई नियमों के अनुसार आपातकालीन एवं चिकित्सा सहायता।'
  }
];

// Preserved Institutional Modules Data:
export const NOTICES_AND_EVENTS = [
  {
    id: 'ntc-01',
    title: 'Annual Admissions Open for Academic Session',
    title_ur: 'سالانہ نئے داخلوں کا باقاعدہ آغاز برائے تعلیمی سیشن',
    title_hi: 'नए शैक्षणिक सत्र के लिए वार्षिक प्रवेश प्रारंभ',
    date: '1448 AH / 2026',
    category: 'Admission',
    is_urgent: true
  },
  {
    id: 'ntc-02',
    title: 'Weekly Tafseer-e-Quran Live Halaqah Resumes Saturday',
    title_ur: 'ہفتہ وار تفسیر القرآن لائیو حلقہ مبارکہ ہفتہ کی شب جاری ہوگا',
    title_hi: 'साप्ताहिक तफ़सीर-ए-क़ुरआन लाइव हल्क़ा शनिवार रात्रि जारी रहेगा',
    date: 'Every Saturday & Sunday',
    category: 'Live Stream',
    is_urgent: false
  },
  {
    id: 'ntc-03',
    title: 'Quarterly Academic Evaluation & Attendance Review',
    title_ur: 'سہ ماہی تدریسی جائزہ اور حاضری ریکارڈ کی توثیق',
    title_hi: 'त्रैमासिक शैक्षणिक मूल्यांकन व उपस्थिति रिकॉर्ड समीक्षा',
    date: 'Academic Directorate',
    category: 'Taleemaat',
    is_urgent: false
  }
];

export const DAILY_HADITH = {
  arabic: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
  translation_ur: 'تم میں سب سے بہتر وہ شخص ہے جس نے قرآن سیکھا اور دوسروں کو سکھایا۔',
  translation_en: 'The best among you are those who learn the Quran and teach it.',
  translation_hi: 'तुम में सबसे बेहतर वह व्यक्ति है जिसने क़ुरआन सीखा और दूसरों को सिखाया।',
  source: 'صحیح البخاری: ۵۰۲۷'
};

export const DAILY_DUA = {
  arabic: 'رَبِّ زِدْنِي عِلْمًا وَارْزُقْنِي فَهْمًا',
  translation_ur: 'اے میرے رب! میرے علم میں اضافہ فرما اور مجھے صحیح فہم عطا فرما۔',
  translation_en: 'O my Lord! Increase me in knowledge and grant me true understanding.',
  translation_hi: 'ऐ मेरे रब! मेरे इल्म में इज़ाफ़ा फ़रमा और मुझे सही समझ अता फ़रमा।'
};

export const ISLAMIC_CALENDAR_INFO = {
  hijri_date: '۱۵ ربیع الثانی ۱۴۴۸ ھ',
  hijri_date_en: '15 Rabi al-Thani 1448 AH',
  hijri_date_hi: '१५ रबी-उस-सानी १४४८ हिजरी',
  gregorian_date: 'October 2026',
  upcoming_event: 'شعبان المعظم سالانہ امتحانات و ختمِ بخاری شریف',
  upcoming_event_en: 'Sha’ban Annual Examinations & Khatm-e-Bukhari',
  upcoming_event_hi: 'शाबान वार्षिक परीक्षाएँ व ख़त्म-ए-बुख़ारी शरीफ़'
};

// Verified Student Registry for Jamia Hassan Bin Sabit
export const INITIAL_STUDENTS: Student[] = [
  { id: 'std-001', profile_id: 'prf-std-001', student_registration_no: 'JHBS-2026-8801', name: 'Usman Ali', name_ur: 'محمد عثمان علی', father_name: 'Muhammad Tariq Ali', father_name_ur: 'محمد طارق علی', course_id: 'diniyat', current_level: 'Year 2', status: 'active', is_alima: false, enrollment_date: '2026-08-01' },
  { id: 'std-002', profile_id: 'prf-std-002', student_registration_no: 'JHBS-2026-8802', name: 'Hamza Farooq', name_ur: 'حمزہ فاروق', father_name: 'Farooq Ahmad Din', father_name_ur: 'فاروق احمد دین', course_id: 'diniyat', current_level: 'Year 1', status: 'active', is_alima: false, enrollment_date: '2026-08-01' },
  { id: 'std-003', profile_id: 'prf-std-003', student_registration_no: 'JHBS-2026-8803', name: 'Bilal Hassan', name_ur: 'بلال حسن', father_name: 'Hassan Raza', father_name_ur: 'حسن رضا', course_id: 'diniyat', current_level: 'Year 2', status: 'active', is_alima: false, enrollment_date: '2026-08-01' },
  { id: 'std-004', profile_id: 'prf-std-004', student_registration_no: 'JHBS-2026-8804', name: 'Saad Ur Rehman', name_ur: 'سعد الرحمن', father_name: 'Abdur Rehman', father_name_ur: 'عبد الرحمن', course_id: 'diniyat', current_level: 'Year 1', status: 'active', is_alima: false, enrollment_date: '2026-08-01' },
  { id: 'std-005', profile_id: 'prf-std-005', student_registration_no: 'JHBS-2026-8805', name: 'Zainab Bint Tariq', name_ur: 'زینب بنت طارق', father_name: 'Tariq Mahmood', father_name_ur: 'طارق محمود', course_id: 'alima-course', current_level: 'Level 1: I’dadiyah', status: 'active', is_alima: true, enrollment_date: '2026-08-01' },
  { id: 'std-006', profile_id: 'prf-std-006', student_registration_no: 'JHBS-2026-8806', name: 'Ayesha Siddiqa', name_ur: 'عائشہ صدیقہ', father_name: 'Muhammad Siddiq', father_name_ur: 'محمد صدیق', course_id: 'alima-course', current_level: 'Level 1: I’dadiyah', status: 'active', is_alima: true, enrollment_date: '2026-08-01' },
  { id: 'std-007', profile_id: 'prf-std-007', student_registration_no: 'JHBS-2026-8807', name: 'Muhammad Umar', name_ur: 'محمد عمر', father_name: 'Umar Farooq', father_name_ur: 'عمر فاروق', course_id: 'diniyat', current_level: 'Year 1', status: 'active', is_alima: false, enrollment_date: '2026-08-01' },
  { id: 'std-008', profile_id: 'prf-std-008', student_registration_no: 'JHBS-2026-8808', name: 'Abdullah Tariq', name_ur: 'عبد اللہ طارق', father_name: 'Tariq Jamil', father_name_ur: 'طارق جمیل', course_id: 'diniyat', current_level: 'Year 1', status: 'active', is_alima: false, enrollment_date: '2026-08-01' },
  { id: 'std-009', profile_id: 'prf-std-009', student_registration_no: 'JHBS-2026-8809', name: 'Salman Farisi', name_ur: 'سلمان فارسی', father_name: 'Faris Ahmad', father_name_ur: 'فارس احمد', course_id: 'diniyat', current_level: 'Year 2', status: 'active', is_alima: false, enrollment_date: '2026-08-01' },
  { id: 'std-010', profile_id: 'prf-std-010', student_registration_no: 'JHBS-2026-8810', name: 'Ibrahim Khalil', name_ur: 'ابراہیم خلیل', father_name: 'Khalil-ur-Rehman', father_name_ur: 'خلیل الرحمن', course_id: 'tarjuma-tafseer', current_level: 'General', status: 'active', is_alima: false, enrollment_date: '2026-08-01' },
  { id: 'std-011', profile_id: 'prf-std-011', student_registration_no: 'JHBS-2026-8811', name: 'Ahmad Raza', name_ur: 'احمد رضا', father_name: 'Raza Muhammad', father_name_ur: 'رضا محمد', course_id: 'nazra-ul-quran', current_level: 'Year 1', status: 'active', is_alima: false, enrollment_date: '2026-08-01' },
  { id: 'std-012', profile_id: 'prf-std-012', student_registration_no: 'JHBS-2026-8812', name: 'Muhammad Qasim', name_ur: 'محمد قاسم', father_name: 'Qasim Ali', father_name_ur: 'قاسم علی', course_id: 'nazra-ul-quran', current_level: 'Year 1', status: 'active', is_alima: false, enrollment_date: '2026-08-01' },
  { id: 'std-013', profile_id: 'prf-std-013', student_registration_no: 'JHBS-2026-8813', name: 'Huzaifa Khan', name_ur: 'حذیفہ خان', father_name: 'Arshad Khan', father_name_ur: 'ارشد خان', course_id: 'nazra-ul-quran', current_level: 'Year 1', status: 'active', is_alima: false, enrollment_date: '2026-08-01' },
  { id: 'std-014', profile_id: 'prf-std-014', student_registration_no: 'JHBS-2026-8814', name: 'Talha Zubair', name_ur: 'طلحہ زبیر', father_name: 'Zubair Ahmad', father_name_ur: 'زبیر احمد', course_id: 'nazra-ul-quran', current_level: 'Year 1', status: 'active', is_alima: false, enrollment_date: '2026-08-01' },
  { id: 'std-015', profile_id: 'prf-std-015', student_registration_no: 'JHBS-2026-8815', name: 'Anas bin Malik', name_ur: 'انس بن مالک', father_name: 'Malik Din', father_name_ur: 'مالک دین', course_id: 'hifz-ul-quran', current_level: 'Year 1', status: 'active', is_alima: false, enrollment_date: '2026-08-01' },
  { id: 'std-016', profile_id: 'prf-std-016', student_registration_no: 'JHBS-2026-8816', name: 'Zayd bin Harithah', name_ur: 'زید بن حارثہ', father_name: 'Harithah Muhammad', father_name_ur: 'حارثہ محمد', course_id: 'hifz-ul-quran', current_level: 'Year 2', status: 'active', is_alima: false, enrollment_date: '2026-08-01' },
  { id: 'std-017', profile_id: 'prf-std-017', student_registration_no: 'JHBS-2026-8817', name: 'Fatima Bint Khalid', name_ur: 'فاطمہ بنت خالد', father_name: 'Khalid Saifullah', father_name_ur: 'خالد سیف اللہ', course_id: 'alima-course', current_level: 'Level 1: I’dadiyah', status: 'active', is_alima: true, enrollment_date: '2026-08-01' },
  { id: 'std-018', profile_id: 'prf-std-018', student_registration_no: 'JHBS-2026-8818', name: 'Maryam Bint Imran', name_ur: 'مریم بنت عمران', father_name: 'Imran Ahmad', father_name_ur: 'عمران احمد', course_id: 'alima-course', current_level: 'Level 2: Ula', status: 'active', is_alima: true, enrollment_date: '2026-08-01' },
  { id: 'std-019', profile_id: 'prf-std-019', student_registration_no: 'JHBS-2026-8819', name: 'Khadijah Bint Ali', name_ur: 'خدیجہ بنت علی', father_name: 'Ali Asghar', father_name_ur: 'علی اصغر', course_id: 'alima-course', current_level: 'Level 2: Ula', status: 'active', is_alima: true, enrollment_date: '2026-08-01' },
  { id: 'std-020', profile_id: 'prf-std-020', student_registration_no: 'JHBS-2026-8820', name: 'Asma Bint Abi Bakr', name_ur: 'اسماء بنت ابی بکر', father_name: 'Abu Bakr Siddiq', father_name_ur: 'ابوبکر صدیق', course_id: 'alima-course', current_level: 'Level 5: Dawrah', status: 'active', is_alima: true, enrollment_date: '2026-08-01' },
  { id: 'std-021', profile_id: 'prf-std-021', student_registration_no: 'JHBS-2026-8821', name: 'Hafsa Bint Umar', name_ur: 'حفصہ بنت عمر', father_name: 'Umar Farooq', father_name_ur: 'عمر فاروق', course_id: 'alima-course', current_level: 'Level 5: Dawrah', status: 'active', is_alima: true, enrollment_date: '2026-08-01' },
  { id: 'std-022', profile_id: 'prf-std-022', student_registration_no: 'JHBS-2026-8822', name: 'Zeeshan Akram', name_ur: 'ذیشان اکرم', father_name: 'Muhammad Akram', father_name_ur: 'محمد اکرم', course_id: 'tajweed-qiraat', current_level: 'Year 1', status: 'active', is_alima: false, enrollment_date: '2026-08-01' },
  { id: 'std-023', profile_id: 'prf-std-023', student_registration_no: 'JHBS-2026-8823', name: 'Mohsin Raza', name_ur: 'محسن رضا', father_name: 'Raza Ahmad', father_name_ur: 'رضا احمد', course_id: 'tajweed-qiraat', current_level: 'Year 1', status: 'active', is_alima: false, enrollment_date: '2026-08-01' },
  { id: 'std-024', profile_id: 'prf-std-024', student_registration_no: 'JHBS-2026-8824', name: 'Tariq Aziz', name_ur: 'طارق عزیز', father_name: 'Abdul Aziz', father_name_ur: 'عبد العزیز', course_id: 'urdu-language', current_level: '6 Months', status: 'active', is_alima: false, enrollment_date: '2026-08-01' },
  { id: 'std-025', profile_id: 'prf-std-025', student_registration_no: 'JHBS-2026-8825', name: 'Junaid Alam', name_ur: 'جنید عالم', father_name: 'Alamgir Khan', father_name_ur: 'عالمگیر خان', course_id: 'arabic-language', current_level: 'Year 1', status: 'active', is_alima: false, enrollment_date: '2026-08-01' },
  { id: 'std-026', profile_id: 'prf-std-026', student_registration_no: 'JHBS-2026-8826', name: 'Rehan Shabbir', name_ur: 'ریحان شبیر', father_name: 'Shabbir Hussain', father_name_ur: 'شبیر حسین', course_id: 'english-language', current_level: 'Year 1', status: 'active', is_alima: false, enrollment_date: '2026-08-01' }
];

// Official Class Enrollments: Linking real students to specific online and offline classes
export const INITIAL_CLASS_ENROLLMENTS: ClassEnrollment[] = [
  // 1. Diniyat Morning (Offline) - cls-diniyat-morning
  { id: 'enr-din-off-1', class_id: 'cls-diniyat-morning', student_id: 'std-001', student_name: 'Usman Ali', student_name_ur: 'محمد عثمان علی', student_reg: 'JHBS-2026-8801', father_name: 'Muhammad Tariq Ali', father_name_ur: 'محمد طارق علی', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-001' },
  { id: 'enr-din-off-2', class_id: 'cls-diniyat-morning', student_id: 'std-002', student_name: 'Hamza Farooq', student_name_ur: 'حمزہ فاروق', student_reg: 'JHBS-2026-8802', father_name: 'Farooq Ahmad Din', father_name_ur: 'فاروق احمد دین', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-002' },
  { id: 'enr-din-off-3', class_id: 'cls-diniyat-morning', student_id: 'std-003', student_name: 'Bilal Hassan', student_name_ur: 'بلال حسن', student_reg: 'JHBS-2026-8803', father_name: 'Hassan Raza', father_name_ur: 'حسن رضا', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-003' },
  { id: 'enr-din-off-4', class_id: 'cls-diniyat-morning', student_id: 'std-004', student_name: 'Saad Ur Rehman', student_name_ur: 'سعد الرحمن', student_reg: 'JHBS-2026-8804', father_name: 'Abdur Rehman', father_name_ur: 'عبد الرحمن', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-004' },

  // 1. Diniyat Online Academy - cls-diniyat-online
  { id: 'enr-din-on-1', class_id: 'cls-diniyat-online', student_id: 'std-007', student_name: 'Muhammad Umar', student_name_ur: 'محمد عمر', student_reg: 'JHBS-2026-8807', father_name: 'Umar Farooq', father_name_ur: 'عمر فاروق', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-007' },
  { id: 'enr-din-on-2', class_id: 'cls-diniyat-online', student_id: 'std-008', student_name: 'Abdullah Tariq', student_name_ur: 'عبد اللہ طارق', student_reg: 'JHBS-2026-8808', father_name: 'Tariq Jamil', father_name_ur: 'طارق جمیل', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-008' },
  { id: 'enr-din-on-3', class_id: 'cls-diniyat-online', student_id: 'std-009', student_name: 'Salman Farisi', student_name_ur: 'سلمان فارسی', student_reg: 'JHBS-2026-8809', father_name: 'Faris Ahmad', father_name_ur: 'فارس احمد', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-009' },

  // Tafseer Halaqah Live (Online) - cls-on-tafseer
  { id: 'enr-taf-1', class_id: 'cls-on-tafseer', student_id: 'std-001', student_name: 'Usman Ali', student_name_ur: 'محمد عثمان علی', student_reg: 'JHBS-2026-8801', father_name: 'Muhammad Tariq Ali', father_name_ur: 'محمد طارق علی', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-001' },
  { id: 'enr-taf-2', class_id: 'cls-on-tafseer', student_id: 'std-003', student_name: 'Bilal Hassan', student_name_ur: 'بلال حسن', student_reg: 'JHBS-2026-8803', father_name: 'Hassan Raza', father_name_ur: 'حسن رضا', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-003' },
  { id: 'enr-taf-3', class_id: 'cls-on-tafseer', student_id: 'std-007', student_name: 'Muhammad Umar', student_name_ur: 'محمد عمر', student_reg: 'JHBS-2026-8807', father_name: 'Umar Farooq', father_name_ur: 'عمر فاروق', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-007' },
  { id: 'enr-taf-4', class_id: 'cls-on-tafseer', student_id: 'std-010', student_name: 'Ibrahim Khalil', student_name_ur: 'ابراہیم خلیل', student_reg: 'JHBS-2026-8810', father_name: 'Khalil-ur-Rehman', father_name_ur: 'خلیل الرحمن', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-010' },

  // 2. Nazra-ul-Quran (Offline) - cls-nazra-offline
  { id: 'enr-nzr-off-1', class_id: 'cls-nazra-offline', student_id: 'std-011', student_name: 'Ahmad Raza', student_name_ur: 'احمد رضا', student_reg: 'JHBS-2026-8811', father_name: 'Raza Muhammad', father_name_ur: 'رضا محمد', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-011' },
  { id: 'enr-nzr-off-2', class_id: 'cls-nazra-offline', student_id: 'std-012', student_name: 'Muhammad Qasim', student_name_ur: 'محمد قاسم', student_reg: 'JHBS-2026-8812', father_name: 'Qasim Ali', father_name_ur: 'قاسم علی', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-012' },

  // 2. Nazra-ul-Quran (Online) - cls-nazra-online
  { id: 'enr-nzr-on-1', class_id: 'cls-nazra-online', student_id: 'std-013', student_name: 'Huzaifa Khan', student_name_ur: 'حذیفہ خان', student_reg: 'JHBS-2026-8813', father_name: 'Arshad Khan', father_name_ur: 'ارشد خان', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-013' },
  { id: 'enr-nzr-on-2', class_id: 'cls-nazra-online', student_id: 'std-014', student_name: 'Talha Zubair', student_name_ur: 'طلحہ زبیر', student_reg: 'JHBS-2026-8814', father_name: 'Zubair Ahmad', father_name_ur: 'زبیر احمد', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-014' },

  // 3. Hifz-ul-Quran Morning (Offline) - cls-hifz-morning
  { id: 'enr-hfz-off-1', class_id: 'cls-hifz-morning', student_id: 'std-002', student_name: 'Hamza Farooq', student_name_ur: 'حمزہ فاروق', student_reg: 'JHBS-2026-8802', father_name: 'Farooq Ahmad Din', father_name_ur: 'فاروق احمد دین', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-002' },
  { id: 'enr-hfz-off-2', class_id: 'cls-hifz-morning', student_id: 'std-003', student_name: 'Bilal Hassan', student_name_ur: 'بلال حسن', student_reg: 'JHBS-2026-8803', father_name: 'Hassan Raza', father_name_ur: 'حسن رضا', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-003' },
  { id: 'enr-hfz-off-3', class_id: 'cls-hifz-morning', student_id: 'std-015', student_name: 'Anas bin Malik', student_name_ur: 'انس بن مالک', student_reg: 'JHBS-2026-8815', father_name: 'Malik Din', father_name_ur: 'مالک دین', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-015' },

  // 3. Hifz-ul-Quran (Online) - cls-hifz-online
  { id: 'enr-hfz-on-1', class_id: 'cls-hifz-online', student_id: 'std-007', student_name: 'Muhammad Umar', student_name_ur: 'محمد عمر', student_reg: 'JHBS-2026-8807', father_name: 'Umar Farooq', father_name_ur: 'عمر فاروق', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-007' },
  { id: 'enr-hfz-on-2', class_id: 'cls-hifz-online', student_id: 'std-016', student_name: 'Zayd bin Harithah', student_name_ur: 'زید بن حارثہ', student_reg: 'JHBS-2026-8816', father_name: 'Harithah Muhammad', father_name_ur: 'حارثہ محمد', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-016' },

  // 4. Tajweed & Qiraat (Offline) - cls-tajweed-offline
  { id: 'enr-taj-off-1', class_id: 'cls-tajweed-offline', student_id: 'std-022', student_name: 'Zeeshan Akram', student_name_ur: 'ذیشان اکرم', student_reg: 'JHBS-2026-8822', father_name: 'Muhammad Akram', father_name_ur: 'محمد اکرم', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-022' },
  { id: 'enr-taj-off-2', class_id: 'cls-tajweed-offline', student_id: 'std-023', student_name: 'Mohsin Raza', student_name_ur: 'محسن رضا', student_reg: 'JHBS-2026-8823', father_name: 'Raza Ahmad', father_name_ur: 'رضا احمد', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-023' },

  // 4. Tajweed & Qiraat (Online) - cls-tajweed-online
  { id: 'enr-taj-on-1', class_id: 'cls-tajweed-online', student_id: 'std-008', student_name: 'Abdullah Tariq', student_name_ur: 'عبد اللہ طارق', student_reg: 'JHBS-2026-8808', father_name: 'Tariq Jamil', father_name_ur: 'طارق جمیل', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-008' },
  { id: 'enr-taj-on-2', class_id: 'cls-tajweed-online', student_id: 'std-023', student_name: 'Mohsin Raza', student_name_ur: 'محسن رضا', student_reg: 'JHBS-2026-8823', father_name: 'Raza Ahmad', father_name_ur: 'رضا احمد', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-023' },

  // 5. Alima Level 1: I’dadiyah (Online) - cls-alima-idadia (Female Only)
  { id: 'enr-alm-id-1', class_id: 'cls-alima-idadia', student_id: 'std-005', student_name: 'Zainab Bint Tariq', student_name_ur: 'زینب بنت طارق', student_reg: 'JHBS-2026-8805', father_name: 'Tariq Mahmood', father_name_ur: 'طارق محمود', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: true, guardian_id: 'grd-005' },
  { id: 'enr-alm-id-2', class_id: 'cls-alima-idadia', student_id: 'std-006', student_name: 'Ayesha Siddiqa', student_name_ur: 'عائشہ صدیقہ', student_reg: 'JHBS-2026-8806', father_name: 'Muhammad Siddiq', father_name_ur: 'محمد صدیق', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: true, guardian_id: 'grd-006' },
  { id: 'enr-alm-id-3', class_id: 'cls-alima-idadia', student_id: 'std-017', student_name: 'Fatima Bint Khalid', student_name_ur: 'فاطمہ بنت خالد', student_reg: 'JHBS-2026-8817', father_name: 'Khalid Saifullah', father_name_ur: 'خالد سیف اللہ', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: true, guardian_id: 'grd-017' },

  // 5. Alima Level 2: Ula (Offline) - cls-alima-offline-ula (Female Only)
  { id: 'enr-alm-ula-1', class_id: 'cls-alima-offline-ula', student_id: 'std-018', student_name: 'Maryam Bint Imran', student_name_ur: 'مریم بنت عمران', student_reg: 'JHBS-2026-8818', father_name: 'Imran Ahmad', father_name_ur: 'عمران احمد', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: true, guardian_id: 'grd-018' },
  { id: 'enr-alm-ula-2', class_id: 'cls-alima-offline-ula', student_id: 'std-019', student_name: 'Khadijah Bint Ali', student_name_ur: 'خدیجہ بنت علی', student_reg: 'JHBS-2026-8819', father_name: 'Ali Asghar', father_name_ur: 'علی اصغر', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: true, guardian_id: 'grd-019' },

  // 5. Alima Level 5: Dawrah (Online) - cls-alima-dawrah (Female Only)
  { id: 'enr-alm-dwr-1', class_id: 'cls-alima-dawrah', student_id: 'std-020', student_name: 'Asma Bint Abi Bakr', student_name_ur: 'اسماء بنت ابی بکر', student_reg: 'JHBS-2026-8820', father_name: 'Abu Bakr Siddiq', father_name_ur: 'ابوبکر صدیق', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: true, guardian_id: 'grd-020' },
  { id: 'enr-alm-dwr-2', class_id: 'cls-alima-dawrah', student_id: 'std-021', student_name: 'Hafsa Bint Umar', student_name_ur: 'حفصہ بنت عمر', student_reg: 'JHBS-2026-8821', father_name: 'Umar Farooq', father_name_ur: 'عمر فاروق', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: true, guardian_id: 'grd-021' },

  // 6. Urdu Language (Offline) - cls-urdu-offline
  { id: 'enr-urd-off-1', class_id: 'cls-urdu-offline', student_id: 'std-001', student_name: 'Usman Ali', student_name_ur: 'محمد عثمان علی', student_reg: 'JHBS-2026-8801', father_name: 'Muhammad Tariq Ali', father_name_ur: 'محمد طارق علی', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-001' },
  { id: 'enr-urd-off-2', class_id: 'cls-urdu-offline', student_id: 'std-024', student_name: 'Tariq Aziz', student_name_ur: 'طارق عزیز', student_reg: 'JHBS-2026-8824', father_name: 'Abdul Aziz', father_name_ur: 'عبد العزیز', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-024' },

  // 6. Urdu Language (Online) - cls-urdu-online
  { id: 'enr-urd-on-1', class_id: 'cls-urdu-online', student_id: 'std-007', student_name: 'Muhammad Umar', student_name_ur: 'محمد عمر', student_reg: 'JHBS-2026-8807', father_name: 'Umar Farooq', father_name_ur: 'عمر فاروق', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-007' },
  { id: 'enr-urd-on-2', class_id: 'cls-urdu-online', student_id: 'std-024', student_name: 'Tariq Aziz', student_name_ur: 'طارق عزیز', student_reg: 'JHBS-2026-8824', father_name: 'Abdul Aziz', father_name_ur: 'عبد العزیز', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-024' },

  // 7. Arabic Language (Offline) - cls-arabic-offline
  { id: 'enr-arb-off-1', class_id: 'cls-arabic-offline', student_id: 'std-003', student_name: 'Bilal Hassan', student_name_ur: 'بلال حسن', student_reg: 'JHBS-2026-8803', father_name: 'Hassan Raza', father_name_ur: 'حسن رضا', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-003' },
  { id: 'enr-arb-off-2', class_id: 'cls-arabic-offline', student_id: 'std-025', student_name: 'Junaid Alam', student_name_ur: 'جنید عالم', student_reg: 'JHBS-2026-8825', father_name: 'Alamgir Khan', father_name_ur: 'عالمگیر خان', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-025' },

  // 7. Arabic Spoken (Online) - cls-arabic-spoken
  { id: 'enr-arb-spk-1', class_id: 'cls-arabic-spoken', student_id: 'std-009', student_name: 'Salman Farisi', student_name_ur: 'سلمان فارسی', student_reg: 'JHBS-2026-8809', father_name: 'Faris Ahmad', father_name_ur: 'فارس احمد', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-009' },
  { id: 'enr-arb-spk-2', class_id: 'cls-arabic-spoken', student_id: 'std-025', student_name: 'Junaid Alam', student_name_ur: 'جنید عالم', student_reg: 'JHBS-2026-8825', father_name: 'Alamgir Khan', father_name_ur: 'عالمگیر خان', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-025' },

  // 8. English Language (Offline) - cls-english-offline
  { id: 'enr-eng-off-1', class_id: 'cls-english-offline', student_id: 'std-004', student_name: 'Saad Ur Rehman', student_name_ur: 'سعد الرحمن', student_reg: 'JHBS-2026-8804', father_name: 'Abdur Rehman', father_name_ur: 'عبد الرحمن', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-004' },
  { id: 'enr-eng-off-2', class_id: 'cls-english-offline', student_id: 'std-026', student_name: 'Rehan Shabbir', student_name_ur: 'ریحان شبیر', student_reg: 'JHBS-2026-8826', father_name: 'Shabbir Hussain', father_name_ur: 'شبیر حسین', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-026' },

  // 8. English Language (Online) - cls-english-online
  { id: 'enr-eng-on-1', class_id: 'cls-english-online', student_id: 'std-008', student_name: 'Abdullah Tariq', student_name_ur: 'عبد اللہ طارق', student_reg: 'JHBS-2026-8808', father_name: 'Tariq Jamil', father_name_ur: 'طارق جمیل', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-008' },
  { id: 'enr-eng-on-2', class_id: 'cls-english-online', student_id: 'std-026', student_name: 'Rehan Shabbir', student_name_ur: 'ریحان شبیر', student_reg: 'JHBS-2026-8826', father_name: 'Shabbir Hussain', father_name_ur: 'شبیر حسین', status: 'active', enrolled_at: '2026-08-01T08:00:00Z', is_alima: false, guardian_id: 'grd-026' }
];

// Verified Parent / Guardian Records for Notification System
export const INITIAL_GUARDIANS: StudentGuardian[] = [
  { id: 'grd-001', student_id: 'std-001', student_name: 'Usman Ali', guardian_name: 'Muhammad Tariq Ali', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-15T10:00:00Z' },
  { id: 'grd-002', student_id: 'std-002', student_name: 'Hamza Farooq', guardian_name: 'Farooq Ahmad Din', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-16T11:30:00Z' },
  { id: 'grd-003', student_id: 'std-003', student_name: 'Bilal Hassan', guardian_name: 'Hassan Raza', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-17T09:15:00Z' },
  { id: 'grd-004', student_id: 'std-004', student_name: 'Saad Ur Rehman', guardian_name: 'Abdur Rehman', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: false, created_at: '2026-08-18T14:00:00Z' },
  { id: 'grd-005', student_id: 'std-005', student_name: 'Zainab Bint Tariq', guardian_name: 'Tariq Mahmood', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-19T10:00:00Z' },
  { id: 'grd-006', student_id: 'std-006', student_name: 'Ayesha Siddiqa', guardian_name: 'Muhammad Siddiq', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-20T11:00:00Z' },
  { id: 'grd-007', student_id: 'std-007', student_name: 'Muhammad Umar', guardian_name: 'Umar Farooq', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-21T09:00:00Z' },
  { id: 'grd-008', student_id: 'std-008', student_name: 'Abdullah Tariq', guardian_name: 'Tariq Jamil', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-21T09:30:00Z' },
  { id: 'grd-009', student_id: 'std-009', student_name: 'Salman Farisi', guardian_name: 'Faris Ahmad', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-21T10:00:00Z' },
  { id: 'grd-010', student_id: 'std-010', student_name: 'Ibrahim Khalil', guardian_name: 'Khalil-ur-Rehman', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-21T10:30:00Z' },
  { id: 'grd-011', student_id: 'std-011', student_name: 'Ahmad Raza', guardian_name: 'Raza Muhammad', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-21T11:00:00Z' },
  { id: 'grd-012', student_id: 'std-012', student_name: 'Muhammad Qasim', guardian_name: 'Qasim Ali', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-21T11:30:00Z' },
  { id: 'grd-013', student_id: 'std-013', student_name: 'Huzaifa Khan', guardian_name: 'Arshad Khan', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-21T12:00:00Z' },
  { id: 'grd-014', student_id: 'std-014', student_name: 'Talha Zubair', guardian_name: 'Zubair Ahmad', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-21T12:30:00Z' },
  { id: 'grd-015', student_id: 'std-015', student_name: 'Anas bin Malik', guardian_name: 'Malik Din', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-21T13:00:00Z' },
  { id: 'grd-016', student_id: 'std-016', student_name: 'Zayd bin Harithah', guardian_name: 'Harithah Muhammad', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-21T13:30:00Z' },
  { id: 'grd-017', student_id: 'std-017', student_name: 'Fatima Bint Khalid', guardian_name: 'Khalid Saifullah', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-21T14:00:00Z' },
  { id: 'grd-018', student_id: 'std-018', student_name: 'Maryam Bint Imran', guardian_name: 'Imran Ahmad', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-21T14:30:00Z' },
  { id: 'grd-019', student_id: 'std-019', student_name: 'Khadijah Bint Ali', guardian_name: 'Ali Asghar', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-21T15:00:00Z' },
  { id: 'grd-020', student_id: 'std-020', student_name: 'Asma Bint Abi Bakr', guardian_name: 'Abu Bakr Siddiq', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-21T15:30:00Z' },
  { id: 'grd-021', student_id: 'std-021', student_name: 'Hafsa Bint Umar', guardian_name: 'Umar Farooq', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-21T16:00:00Z' },
  { id: 'grd-022', student_id: 'std-022', student_name: 'Zeeshan Akram', guardian_name: 'Muhammad Akram', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-21T16:30:00Z' },
  { id: 'grd-023', student_id: 'std-023', student_name: 'Mohsin Raza', guardian_name: 'Raza Ahmad', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-21T17:00:00Z' },
  { id: 'grd-024', student_id: 'std-024', student_name: 'Tariq Aziz', guardian_name: 'Abdul Aziz', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-21T17:30:00Z' },
  { id: 'grd-025', student_id: 'std-025', student_name: 'Junaid Alam', guardian_name: 'Alamgir Khan', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-21T18:00:00Z' },
  { id: 'grd-026', student_id: 'std-026', student_name: 'Rehan Shabbir', guardian_name: 'Shabbir Hussain', guardian_phone: '', guardian_email: '', guardian_relation: 'Father', is_verified: true, created_at: '2026-08-21T18:30:00Z' }
];

// Preserved & Audited Attendance Notification Logs
export const INITIAL_ATTENDANCE_NOTIFICATIONS: AttendanceNotification[] = [
  {
    id: 'notif-101',
    attendance_id: 'att-1',
    class_id: 'cls-diniyat-morning',
    class_name: 'Diniyat Foundation Circle (Offline)',
    student_id: 'std-001',
    student_name: 'Usman Ali',
    class_mode: 'offline',
    session_date: '2026-10-14',
    status: 'present',
    recipient_phone: '',
    recipient_email: '',
    delivery_status: 'simulated',
    message_body: 'جامعہ حسّان بن ثابتؓ: آپ کے فرزند Usman Ali کو آج بتاریخ 2026-10-14 کے Diniyat — Offline کلاس سیشن میں باقاعدہ حاضر (PRESENT) درج کیا گیا ہے۔',
    sent_at: '2026-10-14T09:35:00Z',
    is_correction: false,
    retry_count: 0
  },
  {
    id: 'notif-102',
    attendance_id: 'att-4',
    class_id: 'cls-diniyat-morning',
    class_name: 'Diniyat Foundation Circle (Offline)',
    student_id: 'std-004',
    student_name: 'Saad Ur Rehman',
    class_mode: 'offline',
    session_date: '2026-10-14',
    status: 'absent',
    recipient_phone: '',
    recipient_email: '',
    delivery_status: 'no_verified_contact',
    message_body: 'جامعہ حسّان بن ثابتؓ: آپ کے فرزند Saad Ur Rehman کو آج بتاریخ 2026-10-14 کے Diniyat — Offline کلاس سیشن میں غیر حاضر (ABSENT) درج کیا گیا ہے۔',
    sent_at: '2026-10-14T09:35:00Z',
    is_correction: false,
    retry_count: 0
  }
];

// Phase 3.1: Public Weekly Programs & Events
export const INITIAL_WEEKLY_PROGRAMS: WeeklyProgram[] = [
  {
    id: 'prog-01',
    title: 'Weekly Dars-e-Quran (Tafseer-ul-Quran)',
    title_hi: 'साप्ताहिक दर्स-ए-क़ुरआन (तफ़सीर-उल-क़ुरआन)',
    title_ur: 'ہفتہ وار درسِ قرآن مجید (تفسیر سورۃ الکہف و فہمِ دین)',
    speaker: 'Hazrat Maulana Dr. Saeed Ahmad (Hafizahullah)',
    speaker_hi: 'हज़रत मौलाना डॉ. सईद अहमद (हफ़िज़हुल्लाह)',
    speaker_ur: 'حضرت مولانا ڈاکٹر سعید احمد (حفظہ اللہ)',
    day_time: 'Every Sunday after Asr (5:00 PM - 6:30 PM)',
    day_time_hi: 'प्रत्येक रविवार असर के बाद (शाम 5:00 - 6:30 बजे)',
    day_time_ur: 'ہر اتوار بعد نمازِ عصر تا مغرب',
    location: 'Jamia Central Auditorium & Online Live Stream',
    location_hi: 'जामिया केंद्रीय सभागार एवं ऑनलाइन लाइव प्रसारण',
    location_ur: 'مرکزی آڈیٹوریم جامعہ حسّان بن ثابتؓ و لائیو نشریات',
    mode: 'hybrid',
    category: 'dars',
    status: 'upcoming',
    audience: 'all',
    live_stream_url: 'https://www.youtube.com',
    description: 'Weekly comprehensive verse-by-verse Quranic reflection, modern life guidance, and spiritual purification.',
    description_hi: 'क़ुरआन मजीद की आयतों का क्रमबद्ध चिंतन, दैनिक जीवन मार्गदर्शन एवं आध्यात्मिक शुद्धि।',
    description_ur: 'قرآن مجید کے معارف و حقائق، سیرت و اخلاقیات اور روزمرہ زندگی کے عملی مسائل کا فہم۔'
  },
  {
    id: 'prog-02',
    title: 'Juma Bayan & Central Halaqah',
    title_hi: 'जुमा बयान एवं केंद्रीय हल्क़ा',
    title_ur: 'خطبہ و بیان جمعۃ المبارک (اصلاحِ معاشرہ و تزکیۂ نفس)',
    speaker: 'Hazrat Maulana Mufti Abdul Quddus',
    speaker_hi: 'हज़रत मौलाना मुफ़्ती अब्दुल क़ुद्दूस साहब',
    speaker_ur: 'حضرت مولانا مفتی عبد القدوس صاحب',
    day_time: 'Every Friday at 12:45 PM',
    day_time_hi: 'प्रत्येक शुक्रवार दोपहर 12:45 बजे',
    day_time_ur: 'ہر جمعۃ المبارک دوپہر ۱۲:۴۵ بجے',
    location: 'Jamia Central Jami Mosque',
    location_hi: 'जामिया केंद्रीय जामा मस्जिद',
    location_ur: 'جامع مسجد حسّان بن ثابتؓ، مرکزی کیمپس',
    mode: 'offline',
    category: 'halaqah',
    status: 'upcoming',
    audience: 'brothers',
    description: 'Weekly Friday sermon and community guidance on social ethics, mutual rights, and Islamic brotherhood.',
    description_hi: 'सामाजिक नैतिकता, पारस्परिक अधिकारों और इस्लामी भाईचारे पर साप्ताहिक जुमा उपदेश।',
    description_ur: 'معاشرتی ذمہ داریاں، حقوق العباد کی ادائیگی، اور سنتِ نبویﷺ کے مطابق زندگی گزارنے کی ترغیب۔'
  },
  {
    id: 'prog-03',
    title: 'Monthly Tarbiyati Majlis for Families & Youth',
    title_hi: 'परिवारों एवं युवाओं के लिए मासिक तरबियती मजलिस',
    title_ur: 'ماہانہ تربیتی مجلس برائے نوجوانان و اصلاحِ احوال',
    speaker: 'Shaykh-ul-Hadith Hazrat Maulana Saeed Ahmad & Guest Ulama',
    speaker_hi: 'शैख़-उल-हदीस हज़रत मौलाना सईद अहमद एवं अतिथि उलमा',
    speaker_ur: 'شیخ الحدیث حضرت مولانا سعید احمد و معزز مہمان علمائے کرام',
    day_time: 'First Saturday of every Islamic Month (After Maghrib)',
    day_time_hi: 'प्रत्येक इस्लामी माह का प्रथम शनिवार (मग़रिब के बाद)',
    day_time_ur: 'ہر قمری ماہ کی پہلی ہفتہ کی شام بعد نمازِ مغرب',
    location: 'Main Conference Hall & Zoom Stream',
    location_hi: 'मुख्य सम्मेलन कक्ष एवं ज़ूम प्रसारण',
    location_ur: 'مرکزی سیمینار ہال و آن لائن زوم لنک',
    mode: 'hybrid',
    category: 'majlis',
    status: 'upcoming',
    audience: 'all',
    live_stream_url: 'https://zoom.us',
    description: 'Dedicated youth guidance, Q&A on faith and contemporary challenges, and collective dua.',
    description_hi: 'युवाओं का नैतिक मार्गदर्शन, समकालीन प्रश्नों के उत्तर एवं सामूहिक दुआ।',
    description_ur: 'نوجوان نسل کی اخلاقی رہنمائی، فکری شبہات کے جوابات اور اجتماعی دعا۔'
  },
  {
    id: 'prog-04',
    title: 'Annual Seerat-un-Nabi ﷺ & Dastar-e-Fazilat Conference',
    title_hi: 'वार्षिक सीरत-उन-नबी ﷺ एवं दस्तार-ए-फ़ज़ीलत सम्मेलन',
    title_ur: 'سالانہ کانفرنس سیرتِ خاتم النبیینﷺ و دستارِ فضیلت',
    speaker: 'Eminent Ulama-e-Kiram & Mashayikh of the Country',
    speaker_hi: 'देश के प्रतिष्ठित उलमा-ए-किराम एवं मशायख़',
    speaker_ur: 'ملک کے جید علمائے کرام، اکابرین و اساتذۂ دار العلوم',
    day_time: 'Annual 12th Rabi-ul-Awwal Session',
    day_time_hi: 'वार्षिक 12 रबी-उल-अव्वल सत्र',
    day_time_ur: 'سالانہ بتاریخ ۱۲ تا ۱۴ ربیع الاول',
    location: 'Grand Exhibition Ground & Central Madrasa Complex',
    location_hi: 'मुख्य प्रदर्शनी मैदान एवं केंद्रीय मदरसा परिसर',
    location_ur: 'مرکزی صحن و جامعہ کمپلیکس',
    mode: 'hybrid',
    category: 'conference',
    status: 'upcoming',
    audience: 'all',
    description: 'Grand annual gathering commemorating the life of the Prophet ﷺ and conferring completion turbans to Hifz and Alim graduates.',
    description_hi: 'पैग़म्बर ﷺ के जीवन के स्मरण और हिफ़्ज़ व आलिम स्नातकों को प्रमाण-पत्र प्रदान करने का भव्य वार्षिक सम्मेलन।',
    description_ur: 'فارغ التحصیل حفاظِ کرام اور علمائے کرام کی دستار بندی و تقسیمِ اسناد کی پروقار سالانہ تقریب۔'
  },
  {
    id: 'prog-05',
    title: 'Weekly Tajweed Excellence & Qiraat Circle',
    title_hi: 'साप्ताहिक तजवीद एवं क़िराअत उत्कृष्टता हल्क़ा',
    title_ur: 'ہفتہ وار حلقۂ اتقانِ تجوید و حسنِ قراءت',
    speaker: 'Qari Muhammad Bilal (Principal of Tajweed)',
    speaker_hi: 'क़ारी मुहम्मद बिलाल (तजवीद विभागाध्यक्ष)',
    speaker_ur: 'قاری محمد بلال صاحب (استاذِ تجوید و قراءت)',
    day_time: 'Every Tuesday & Thursday after Fajr (6:30 AM)',
    day_time_hi: 'प्रत्येक मंगलवार व गुरुवार फ़ज्र के बाद (सुबह 6:30 बजे)',
    day_time_ur: 'ہر منگل اور جمعرات بعد نمازِ فجر',
    location: 'Dar-ul-Quran Hall',
    location_hi: 'दार-उल-क़ुरआन हॉल',
    location_ur: 'دار القرآن ہال، جامعہ حسّان بن ثابتؓ',
    mode: 'offline',
    category: 'quran_circle',
    status: 'upcoming',
    audience: 'brothers',
    description: 'Intensive pronunciation (Makharij) and phonetics perfection for students and adults.',
    description_hi: 'छात्रों व बड़ों के लिए मख़ारिज व उच्चारण शुद्धता का विशेष अभ्यास हल्क़ा।',
    description_ur: 'مخارج و صفات کے عملی معائنے اور تلاوت کی خوبصورتی کا خصوصی حلقہ۔'
  }
];

// Phase 3.1: Public Media Gallery Items (Videos & High-Res Photography)
export const INITIAL_MEDIA_ITEMS: MediaItem[] = [
  {
    id: 'med-01',
    title: 'Dars-e-Hadith: Sincerity in Seeking Sacred Knowledge',
    title_hi: 'दर्स-ए-हदीस: इल्म की प्राप्ति में निष्ठा (इख़्लास)',
    title_ur: 'درسِ حدیث شریف: نیت کا اخلاص اور طلبِ علم کی فضیلت',
    category: 'lecture',
    media_type: 'video',
    url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    thumbnail_url: 'https://images.unsplash.com/photo-1584281722572-76b6d5195e34?auto=format&fit=crop&w=800&q=80',
    date: '2026-10-08',
    speaker: 'Hazrat Maulana Dr. Saeed Ahmad',
    speaker_hi: 'हज़रत मौलाना डॉ. सईद अहमद',
    speaker_ur: 'حضرت مولانا ڈاکٹر سعید احمد',
    duration: '42 mins',
    description: 'Expounding on the first Hadith of Sahih al-Bukhari (Innama al-a\'malu bin-niyyat) and ethical student dedication.',
    description_hi: 'सहीह बुख़ारी की पहली हदीस (इन्नमल आमालु बिन्नियात) की व्याख्या एवं छात्र समर्पण।',
    description_ur: 'صحیح بخاری کی پہلی حدیث (انما الاعمال بالنیات) کا تفصیلی درس اور علمِ دین کے آداب۔'
  },
  {
    id: 'med-02',
    title: 'Annual Khatm-ul-Quran & Dastar-e-Fazilat Ceremony',
    title_hi: 'वार्षिक ख़त्म-उल-क़ुरआन एवं दस्तार-ए-फ़ज़ीलत समारोह',
    title_ur: 'تقریبِ ختمِ قرآن مجید و دستارِ فضیلتِ حفاظِ کرام',
    category: 'conference',
    media_type: 'video',
    url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    thumbnail_url: 'https://images.unsplash.com/photo-1542816417-0983c9c9ad53?auto=format&fit=crop&w=800&q=80',
    date: '2026-09-25',
    speaker: 'Grand Delegation of Ulama',
    speaker_hi: 'प्रतिष्ठित उलमा प्रतिनिधिमंडल',
    speaker_ur: 'وفدِ معزز علمائے کرام',
    duration: '1 hr 15 mins',
    description: 'Highlights from the graduation assembly awarding Sanads to 28 memorizers of the Holy Quran.',
    description_hi: '२८ हुफ़्फ़ाज़-ए-किराम को सनद एवं सम्मान प्रदान किए जाने के समारोह की झलकियाँ।',
    description_ur: '۲۸ حفاظِ کرام کی تکمیلِ حفظ اور اسناد و انعامات کی تقسیم کے مناظر۔'
  },
  {
    id: 'med-03',
    title: 'Dar-ul-Kutub & Islamic Reference Library',
    title_hi: 'दार-उल-कुतुब एवं इस्लामी संदर्भ पुस्तकालय',
    title_ur: 'دار الکتب و کتب خانہ جامعہ حسّان بن ثابتؓ',
    category: 'campus',
    media_type: 'photo',
    url: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=1200&q=80',
    thumbnail_url: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=800&q=80',
    date: '2026-10-01',
    description: 'The central classical research library holding over 8,000 volumes in Fiqh, Tafseer, Hadith, and Arabic literature.',
    description_hi: 'फ़िक़्ह, तफ़सीर, हदीस और अरबी साहित्य की ८,००० से अधिक पुस्तकों वाला केंद्रीय पुस्तकालय।',
    description_ur: 'جامعہ کی مرکزی لائبریری جس میں ۸ ہزار سے زائد تفسیری، فقہی اور حدیثی کتب موجود ہیں۔'
  },
  {
    id: 'med-04',
    title: 'Quran Hifz Halaqah in Session',
    title_hi: 'क़ुरआन हिफ़्ज़ हल्क़ा सत्र',
    title_ur: 'حفظ القرآن کی کلاس اور تلاوتِ کلامِ پاک',
    category: 'campus',
    media_type: 'photo',
    url: 'https://images.unsplash.com/photo-1609599006353-e629aaabfeae?auto=format&fit=crop&w=1200&q=80',
    thumbnail_url: 'https://images.unsplash.com/photo-1609599006353-e629aaabfeae?auto=format&fit=crop&w=800&q=80',
    date: '2026-10-05',
    description: 'Talaba memorizing and revising their daily Manzil under the supervision of authorized Huffaz.',
    description_hi: 'योग्य हुफ़्फ़ाज़ की देखरेख में दैनिक सबक़ व मंज़िल की आवृत्ति करते छात्र।',
    description_ur: 'طلبۂ کرام اپنے اساتذہ کی زیرِ نگرانی روزانہ سبق اور منزل کا باقاعدہ دور کرتے ہوئے۔'
  },
  {
    id: 'med-05',
    title: 'Heartfelt Recitation of Surah Ar-Rahman',
    title_hi: 'सूरह अर-रहमान का भावपूर्ण तजवीद पाठ',
    title_ur: 'تلاوتِ پر سوز سورۃ الرحمن مع تجوید',
    category: 'recitation',
    media_type: 'video',
    url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    thumbnail_url: 'https://images.unsplash.com/photo-1585036156171-384164a8c675?auto=format&fit=crop&w=800&q=80',
    date: '2026-09-15',
    speaker: 'Qari Muhammad Bilal',
    speaker_hi: 'क़ारी मुहम्मद बिलाल साहब',
    speaker_ur: 'قاری محمد بلال صاحب',
    duration: '18 mins',
    description: 'Mesmerizing recitation conforming to standard Riwayah of Hafs \'an \'Asim.',
    description_hi: 'हफ़्स अन आसिम की प्रामाणिक शैली के अनुसार मनमोहक क़ुरआन तिलावत।',
    description_ur: 'روایتِ حفص عن عاصم کے مطابق انتہائی خوبصورت اور پُراثر قراءت۔'
  },
  {
    id: 'med-06',
    title: 'Central Campus Archway & Green Courtyard',
    title_hi: 'केंद्रीय परिसर मेहराब एवं हरा-भरा प्रांगण',
    title_ur: 'کیمپس کی خوبصورت عمارت اور پرسکون تعلیمی ماحول',
    category: 'campus',
    media_type: 'photo',
    url: 'https://images.unsplash.com/photo-1590076215667-875d4ef2d7ee?auto=format&fit=crop&w=1200&q=80',
    thumbnail_url: 'https://images.unsplash.com/photo-1590076215667-875d4ef2d7ee?auto=format&fit=crop&w=800&q=80',
    date: '2026-09-10',
    description: 'Peaceful learning environment designed for focus, spiritual reflection, and traditional scholarship.',
    description_hi: 'एकाग्रता, आध्यात्मिक चिंतन और पारंपरिक इस्लामी अध्ययन के लिए शांत शैक्षिक वातावरण।',
    description_ur: 'روحانی سکون اور دینی یکسوئی کے ساتھ علومِ اسلامیہ کے حصول کے لیے پرسکون فضا۔'
  }
];

// Phase 3.3 + Finance Dept: Official Segregated QR Payment Configurations (All 5 Categories)
// Unconfigured by default: "Payment details will be configured by the President."
// No fabricated bank details, UPI IDs or live QR destinations remain presented as official.
export const INITIAL_QR_CONFIGS: QRPaymentConfig[] = [
  {
    id: 'qr-imdad',
    type: 'imdad',
    title: 'General Imdad & Student Welfare Fund',
    title_ur: 'شعبۂ امدادِ طلبہ و رفاہی فنڈ (عام عطیات)',
    title_hi: 'इमदाद एवं छात्र कल्याण कोष',
    is_configured: false,
    upi_id: '',
    account_title: '',
    account_number: '',
    bank_name: '',
    branch: '',
    ifsc_or_iban: '',
    account_type: 'trust',
    qr_image_url: '',
    qr_storage_path: '',
    qr_storage_type: undefined,
    is_active: false,
    bank_enabled: true,
    upi_enabled: true,
    instructions: 'Payment details will be configured by the President.',
    instructions_ur: 'ادائیگی کے سرکاری کوائف صدرِ محترم کی باضابطہ تصدیق کے بعد فراہم کیے جائیں گے۔',
    instructions_hi: 'भुगतान विवरण अध्यक्ष महोदय द्वारा व्यवस्थित किए जाएंगे।',
    reference_prefix: 'IMD',
    provider_status: 'Awaiting President Setup',
    last_updated: '2026-10-15',
    last_updated_by: 'Presidential Governance'
  },
  {
    id: 'qr-zakat',
    type: 'zakat',
    title: 'Dedicated Shariah-Compliant Zakat Fund',
    title_ur: 'مخصوص شرعی زکوٰۃ و صدقاتِ واجبہ اکاؤنٹ',
    title_hi: 'पृथक शरई ज़कात कोष',
    is_configured: false,
    upi_id: '',
    account_title: '',
    account_number: '',
    bank_name: '',
    branch: '',
    ifsc_or_iban: '',
    account_type: 'zakat_dedicated',
    qr_image_url: '',
    qr_storage_path: '',
    qr_storage_type: undefined,
    is_active: false,
    bank_enabled: true,
    upi_enabled: true,
    instructions: 'Dedicated Zakat payment details will be configured by the President.',
    instructions_ur: 'مخصوص شرعی زکوٰۃ فنڈ کے کوائف صدرِ محترم کی تصدیق کے بعد فعال ہوں گے۔',
    instructions_hi: 'ज़कात कोष के आधिकारिक भुगतान विवरण अध्यक्ष महोदय द्वारा व्यवस्थित किए जाएंगे।',
    reference_prefix: 'ZKT',
    provider_status: 'Awaiting President Setup',
    last_updated: '2026-10-15',
    last_updated_by: 'Presidential Governance'
  },
  {
    id: 'qr-fees',
    type: 'fees',
    title: 'Student Fees & Academic Dues Counter',
    title_ur: 'طلبہ تعلیمی فیس کاؤنٹر (ماہانہ فیس و داخلہ چالان)',
    title_hi: 'छात्र शुल्क (फ़ीस) काउंटर',
    is_configured: false,
    upi_id: '',
    account_title: '',
    account_number: '',
    bank_name: '',
    branch: '',
    ifsc_or_iban: '',
    account_type: 'current',
    qr_image_url: '',
    qr_storage_path: '',
    qr_storage_type: undefined,
    is_active: false,
    bank_enabled: true,
    upi_enabled: true,
    instructions: 'Student fee payment channels will be configured by the President.',
    instructions_ur: 'فیس کاؤنٹر کے سرکاری کھاتے کے کوائف صدرِ محترم کی باضابطہ تصدیق کے بعد فعال ہوں گے۔',
    instructions_hi: 'छात्र शुल्क के भुगतान माध्यम अध्यक्ष महोदय द्वारा व्यवस्थित किए जाएंगे।',
    reference_prefix: 'FEE',
    provider_status: 'Awaiting President Setup',
    last_updated: '2026-10-15',
    last_updated_by: 'Presidential Governance'
  },
  {
    id: 'qr-donations',
    type: 'donations',
    title: 'General Donations & Sadaqah Jariyah',
    title_ur: 'عام عطیات و صدقۂ جاریہ فنڈ',
    title_hi: 'सामान्य दान एवं सदक़ा-ए-जारिया कोष',
    is_configured: false,
    upi_id: '',
    account_title: '',
    account_number: '',
    bank_name: '',
    branch: '',
    ifsc_or_iban: '',
    account_type: 'trust',
    qr_image_url: '',
    qr_storage_path: '',
    qr_storage_type: undefined,
    is_active: false,
    bank_enabled: true,
    upi_enabled: true,
    instructions: 'General donation payment details will be configured by the President.',
    instructions_ur: 'عام عطیات کے سرکاری کوائف صدرِ محترم کی باضابطہ تصدیق کے بعد فراہم کیے جائیں گے۔',
    instructions_hi: 'सामान्य दान के भुगतान विवरण अध्यक्ष महोदय द्वारा व्यवस्थित किए जाएंगे।',
    reference_prefix: 'DON',
    provider_status: 'Awaiting President Setup',
    last_updated: '2026-10-15',
    last_updated_by: 'Presidential Governance'
  },
  {
    id: 'qr-educational-support',
    type: 'educational_support',
    title: 'Educational Support, Books & Infrastructure Fund',
    title_ur: 'تعلیمی معاونت، کتب خانہ و تعمیراتی فنڈ',
    title_hi: 'शैक्षणिक सहायता एवं पुस्तक कोष',
    is_configured: false,
    upi_id: '',
    account_title: '',
    account_number: '',
    bank_name: '',
    branch: '',
    ifsc_or_iban: '',
    account_type: 'trust',
    qr_image_url: '',
    qr_storage_path: '',
    qr_storage_type: undefined,
    is_active: false,
    bank_enabled: true,
    upi_enabled: true,
    instructions: 'Educational Support Fund details will be configured by the President.',
    instructions_ur: 'تعلیمی معاونت و کتب فنڈ کے کوائف صدرِ محترم کی تصدیق کے بعد فعال ہوں گے۔',
    instructions_hi: 'शैक्षणिक सहायता कोष के विवरण अध्यक्ष महोदय द्वारा व्यवस्थित किए जाएंगे।',
    reference_prefix: 'EDU',
    provider_status: 'Awaiting President Setup',
    last_updated: '2026-10-15',
    last_updated_by: 'Presidential Governance'
  }
];

// Phase 3.3: Authorized Payment Configuration Change History
export const INITIAL_PAYMENT_AUDIT_LOGS: PaymentAuditLog[] = [
  {
    id: 'log-init-01',
    payment_type: 'imdad',
    action: 'clear',
    changed_by: 'System Governance Initializer',
    timestamp: '2026-10-15T00:00:00Z',
    details: 'Initial unconfigured state established. Awaiting verified institutional account details from President.'
  }
];

// Phase 3.3: Dynamic Academic Hierarchy Subjects
export const INITIAL_COURSE_SUBJECTS: CourseSubject[] = [
  // 1. Diniyat Subjects (Levels 1 to 5)
  { id: 'subj-din-aqd', course_id: 'diniyat', level_id: 'din-lvl-1', name: 'Aqeedah & Iman Essentials', name_hi: 'अक़ीदा व ईमानियात की मूल बातें', name_ur: 'عقائد و ایمانیات', code: 'DIN-AQD', order_index: 1 },
  { id: 'subj-din-tah', course_id: 'diniyat', level_id: 'din-lvl-1', name: 'Taharah & Daily Sunnahs', name_hi: 'तहारत व दैनिक सुन्नतें', name_ur: 'طہارت و مسنون آداب', code: 'DIN-TAH', order_index: 2 },
  { id: 'subj-din-fiq', course_id: 'diniyat', level_id: 'din-lvl-2', name: 'Practical Fiqh of Worship', name_hi: 'इबादत का व्यावहारिक फ़िक़्ह', name_ur: 'فقہ العبادات (نماز و روزہ)', code: 'DIN-FIQ', order_index: 3 },
  { id: 'subj-din-ser', course_id: 'diniyat', level_id: 'din-lvl-2', name: 'Seerat-un-Nabi ﷺ', name_hi: 'सीरत-उन-नबी ﷺ', name_ur: 'سیرت خاتم النبیینﷺ', code: 'DIN-SER', order_index: 4 },
  { id: 'subj-din-mua', course_id: 'diniyat', level_id: 'din-lvl-3', name: 'Islamic Muamalat & Ethics', name_hi: 'इस्लामी मामलात व नैतिकता', name_ur: 'معاملات و اسلامی اخلاقیات', code: 'DIN-MUA', order_index: 5 },
  { id: 'subj-din-had', course_id: 'diniyat', level_id: 'din-lvl-5', name: 'Selected Hadith & Adhkar', name_hi: 'चयनित हदीस व अज़कार', name_ur: 'منتخب احادیثِ مبارکہ', code: 'DIN-HAD', order_index: 6 },

  // 2. Nazra-ul-Quran Subjects
  { id: 'subj-nzr-qaida', course_id: 'nazra-ul-quran', name: 'Noorani Qaida & Phonetics', name_hi: 'नूरानी क़ायदा एवं ध्वनि विज्ञान', name_ur: 'نورانی قاعدہ و بنیادی تلفظ', code: 'NZR-QAD', order_index: 1 },
  { id: 'subj-nzr-quran', course_id: 'nazra-ul-quran', name: 'Quran Recitation & Fluency', name_hi: 'क़ुरआन नाज़रा एवं प्रवाह पाठ', name_ur: 'ناظرہ قرآن مجید مع روانی', code: 'NZR-QRN', order_index: 2 },

  // 3. Hifz-ul-Quran Subjects
  { id: 'subj-hfz-sabaq', course_id: 'hifz-ul-quran', name: 'Daily Sabaq & New Memorization', name_hi: 'दैनिक सबक़ व नवीन हिफ़्ज़', name_ur: 'سبق جدید (یادداشتِ نو)', code: 'HFZ-SBQ', order_index: 1 },
  { id: 'subj-hfz-sabqi', course_id: 'hifz-ul-quran', name: 'Sabqi (Recent Paras Revision)', name_hi: 'सबक़ी (हालिया पारों की पुनरावृत्ति)', name_ur: 'سبقی (حالیہ پاروں کی دہرائی)', code: 'HFZ-SBK', order_index: 2 },
  { id: 'subj-hfz-manzil', course_id: 'hifz-ul-quran', name: 'Manzil (Consolidated Revision)', name_hi: 'मंज़िल (समग्र पुनरावृत्ति)', name_ur: 'منزل (مستحکم دورِ قرآن)', code: 'HFZ-MNZ', order_index: 3 },

  // 4. Tajweed & Qiraat Subjects
  { id: 'subj-taj-makh', course_id: 'tajweed-qiraat', name: 'Makharij & Sifaat al-Huroof', name_hi: 'मख़ारिज व सिफ़ात-अल-हुरूफ़', name_ur: 'مخارج الحروف و صفات', code: 'TAJ-MKH', order_index: 1 },
  { id: 'subj-taj-ahkam', course_id: 'tajweed-qiraat', name: 'Ahkam-ul-Waqf wal-Ibtida', name_hi: 'अहकाम-उल-वक़्फ़ वल-इब्तिदा', name_ur: 'احکامِ وقف و ابتدا', code: 'TAJ-WQF', order_index: 2 },

  // 5. 5-Year Alima Course for Women Subjects
  { id: 'subj-alm-sarf', course_id: 'alima-course', level_id: 'alima-lvl-1', name: 'Ilm-us-Sarf (Morphology)', name_hi: 'इल्म-उस-सर्फ़ (शब्द-रचना विज्ञान)', name_ur: 'علم الصرف (اعدادیہ)', code: 'ALM-SRF', order_index: 1 },
  { id: 'subj-alm-nahw', course_id: 'alima-course', level_id: 'alima-lvl-1', name: 'Ilm-un-Nahw (Grammar)', name_hi: 'इल्म-उन-नह्व (अरबी व्याकरण)', name_ur: 'علم النحو (نحو میر)', code: 'ALM-NHW', order_index: 2 },
  { id: 'subj-alm-qud', course_id: 'alima-course', level_id: 'alima-lvl-2', name: 'Mukhtasar al-Quduri (Fiqh)', name_hi: 'मुख़्तसर अल-क़ुदूरी (फ़िक़्ह)', name_ur: 'مختصر القدوری (طہارت و نماز)', code: 'ALM-QUD', order_index: 3 },
  { id: 'subj-alm-kanz', course_id: 'alima-course', level_id: 'alima-lvl-3', name: 'Kanz al-Daqaiq & Usul', name_hi: 'कन्ज़-उद-दक़ाइक़ एवं उसूल-ए-फ़िक़्ह', name_ur: 'کنز الدقائق و اصول الشاشی', code: 'ALM-KNZ', order_index: 4 },
  { id: 'subj-alm-mish', course_id: 'alima-course', level_id: 'alima-lvl-4', name: 'Mishkat al-Masabih & Jalalayn', name_hi: 'मिश्कात-उल-मसाबीह एवं तफ़सीर जलालैन', name_ur: 'مشکوٰۃ المصابیح و تفسیر جلالین', code: 'ALM-MSH', order_index: 5 },
  { id: 'subj-alm-bukh', course_id: 'alima-course', level_id: 'alima-lvl-5', name: 'Sahih al-Bukhari & Sahih Muslim', name_hi: 'सहीह बुख़ारी एवं सहीह मुस्लिम (दौरह)', name_ur: 'صحیح البخاری و صحیح مسلم (دورہ)', code: 'ALM-BUK', order_index: 6 },

  // 6. Urdu Language Subjects
  { id: 'subj-urd-qirat', course_id: 'urdu-language', name: 'Urdu Reading & Orthography', name_hi: 'उर्दू पठन एवं वर्तनी', name_ur: 'اردو قراءت، املا و تفہیم', code: 'URD-QRT', order_index: 1 },

  // 7. Arabic Language Subjects
  { id: 'subj-arb-insha', course_id: 'arabic-language', name: 'Conversational & Classical Arabic', name_hi: 'संवादात्मक एवं शास्त्रीय अरबी', name_ur: 'المحادثة العربیة و الانشاء', code: 'ARB-NSH', order_index: 1 },

  // 8. English Language Subjects
  { id: 'subj-eng-comm', course_id: 'english-language', name: 'Functional English & Grammar', name_hi: 'व्यावहारिक अंग्रेज़ी व व्याकरण', name_ur: 'فنکشنل انگلش و مبادیات', code: 'ENG-FNC', order_index: 1 }
];

// Phase 3.3: Dynamic Books Library
// Initialized to ZERO books. The institution will add and assign books dynamically.
// "The system must work correctly even when no books have been uploaded yet. Support zero books."
export const INITIAL_BOOKS: BookItem[] = [];

// Phase 3.1: Initial Payment Transactions Ledger
export const INITIAL_PAYMENT_RECORDS: PaymentRecord[] = [
  {
    id: 'pay-001',
    payment_type: 'imdad',
    donor_or_student_name: 'Haji Muhammad Farooq',
    contact_phone: '',
    email: '',
    amount: 50000,
    transaction_id: 'TXN-IMD-9812450',
    reference_number: 'REF-IMD-2026-101',
    date: '2026-10-12',
    status: 'verified',
    notes: 'For Talaba monthly ration and library books endowment',
    receipt_number: 'REC-IMD-0041',
    verified_by: 'Bursar & Accountant Office',
    verified_at: '2026-10-12T15:20:00Z'
  },
  {
    id: 'pay-002',
    payment_type: 'zakat',
    donor_or_student_name: 'Anonymous Donor (Fi Sabilillah)',
    contact_phone: '',
    email: '',
    amount: 100000,
    transaction_id: 'TXN-ZKT-4412093',
    reference_number: 'REF-ZKT-2026-204',
    date: '2026-10-13',
    status: 'verified',
    notes: 'Zakat for deserving orphan students in Diniyat & Hifz',
    receipt_number: 'REC-ZKT-0089',
    verified_by: 'Shariah Audit Committee',
    verified_at: '2026-10-13T10:00:00Z'
  },
  {
    id: 'pay-003',
    payment_type: 'fees',
    donor_or_student_name: 'Muhammad Umar (Guardian: Tariq Ali)',
    contact_phone: '',
    email: '',
    amount: 2500,
    transaction_id: 'TXN-FEE-8821945',
    reference_number: 'REF-FEE-2026-301',
    date: '2026-10-14',
    status: 'verified',
    fee_invoice_id: 'RCP-101',
    student_reg_no: 'JHB-2026-101',
    course_name: 'Diniyat (Year 1)',
    notes: 'October 2026 Tuition Fee',
    receipt_number: 'REC-FEE-0101',
    verified_by: 'Accountant Office',
    verified_at: '2026-10-14T11:45:00Z'
  },
  {
    id: 'pay-004',
    payment_type: 'fees',
    donor_or_student_name: 'Abdullah Khan (Guardian: Asif Khan)',
    contact_phone: '',
    amount: 3000,
    transaction_id: 'TXN-FEE-7731245',
    reference_number: 'REF-FEE-2026-302',
    date: '2026-10-14',
    status: 'pending_verification',
    fee_invoice_id: 'RCP-102',
    student_reg_no: 'JHB-2026-102',
    course_name: 'Hifz-ul-Quran',
    notes: 'October 2026 Hifz Fee Submission'
  }
];

// Phase 3.3: Madrasa Calendar & Official Holidays
export const INITIAL_HOLIDAYS: MadrasaHoliday[] = [
  {
    id: 'hol-01',
    title: 'Weekly Jumu\'ah Holiday',
    title_hi: 'साप्ताहिक जुमा अवकाश',
    title_ur: 'ہفتہ وار تعطیلِ جمعۃ المبارک',
    hijri_date: 'Every Friday',
    hijri_date_hi: 'प्रत्येक शुक्रवार',
    hijri_date_ur: 'ہر جمعۃ المبارک',
    start_date: '2026-01-01',
    end_date: '2026-12-31',
    category: 'weekly_jumuah',
    is_recurring_weekly: true,
    recurring_day: 'Friday',
    applies_to: 'all',
    status: 'active',
    announcement: 'Weekly madrasa holiday on Friday for Jumu\'ah preparations and Sunnah observance.',
    announcement_hi: 'जुमा की नमाज़ की तैयारी व सुन्नतों के पालन हेतु प्रत्येक शुक्रवार को साप्ताहिक अवकाश।',
    announcement_ur: 'جمعۃ المبارک کے تقدس اور خطبہ و نماز کی تیاری کے پیش نظر ہفتہ وار تعطیل۔'
  },
  {
    id: 'hol-02',
    title: 'Ramadan Mubarak & Eid-ul-Fitr Break',
    title_hi: 'रमज़ान मुबारक एवं ईद-उल-फ़ित्र अवकाश',
    title_ur: 'تعطیلاتِ رمضان المبارک و عید الفطر',
    hijri_date: '20 Ramadan – 5 Shawwal 1447 AH',
    hijri_date_hi: '20 रमज़ान – 5 शव्वाल 1447 हिजरी',
    hijri_date_ur: '۲۰ رمضان تا ۵ شوال ۱۴۴۷ھ',
    start_date: '2027-03-09',
    end_date: '2027-03-24',
    category: 'islamic',
    applies_to: 'all',
    status: 'upcoming',
    announcement: 'Annual break for Laylat-ul-Qadr, Itikaf, Khatm-e-Quran, and Eid-ul-Fitr festivities.',
    announcement_hi: 'शब-ए-क़द्र, एतिकाफ़, ख़त्म-ए-क़ुरआन और ईद-उल-फ़ित्र हेतु वार्षिक अवकाश।',
    announcement_ur: 'اخیر عشرہ اعتکاف، ختم قرآنِ مجید اور عید الفطر کی سالانہ مبارک تعطیلات۔'
  },
  {
    id: 'hol-03',
    title: 'Eid-ul-Adha & Hajj Break',
    title_hi: 'ईद-उल-अज़हा एवं हज अवकाश',
    title_ur: 'تعطیلاتِ عید الاضحیٰ و ایامِ تشریق',
    hijri_date: '8 – 13 Dhul Hijjah 1447 AH',
    hijri_date_hi: '8 – 13 ज़िलहिज्जा 1447 हिजरी',
    hijri_date_ur: '۸ تا ۱۳ ذوالحجہ ۱۴۴۷ھ',
    start_date: '2027-05-16',
    end_date: '2027-05-21',
    category: 'islamic',
    applies_to: 'all',
    status: 'upcoming',
    announcement: 'Holidays for the Days of Tashreeq, Qurbani, and Sunnah of Hazrat Ibrahim (AS).',
    announcement_hi: 'अय्याम-ए-तशरीक़ और ईद-उल-अज़हा के अवसर पर वार्षिक अवकाश।',
    announcement_ur: 'ایامِ تشریق، سنتِ ابراہیمی اور قربانی کی سالانہ تعطیلات۔'
  },
  {
    id: 'hol-04',
    title: 'Ashura Break (Muharram-ul-Haram)',
    title_hi: 'आशूरा अवकाश (मुहर्रम-उल-हराम)',
    title_ur: 'تعطیلاتِ عاشوراء و شہادتِ امام حسینؓ',
    hijri_date: '9 – 10 Muharram 1448 AH',
    hijri_date_hi: '9 – 10 मुहर्रम 1448 हिजरी',
    hijri_date_ur: '۹ و ۱۰ محرم الحرام ۱۴۴۸ھ',
    start_date: '2026-07-25',
    end_date: '2026-07-26',
    category: 'islamic',
    applies_to: 'all',
    status: 'completed',
    announcement: 'Observance of the sacred 9th and 10th of Muharram fasts and reflection.',
    announcement_hi: 'मुहर्रम की 9 व 10 तारीख़ के पवित्र रोज़ों एवं चिंतन हेतु अवकाश।',
    announcement_ur: 'تاسوعاء و عاشوراء کے مسنون روزوں اور احترامِ محرم کے سلسلے میں تعطیل۔'
  },
  {
    id: 'hol-05',
    title: 'Rabi-ul-Awwal Seerat Conference Days',
    title_hi: 'रबी-उल-अव्वल सीरत सम्मेलन दिवस',
    title_ur: 'ہفتۂ سیرت خاتم النبیین ﷺ',
    hijri_date: '11 – 12 Rabi-ul-Awwal 1448 AH',
    hijri_date_hi: '11 – 12 रबी-उल-अव्वल 1448 हिजरी',
    hijri_date_ur: '۱۱ و ۱۲ ربیع الاول ۱۴۴۸ھ',
    start_date: '2026-09-24',
    end_date: '2026-09-25',
    category: 'islamic',
    applies_to: 'all',
    status: 'completed',
    announcement: 'Special sessions for Seerat-un-Nabi ﷺ, Durood circles, and public conferences.',
    announcement_hi: 'सीरत-उन-नबी ﷺ, दुरूद मजलिस व सार्वजनिक सम्मेलन हेतु विशेष सत्र।',
    announcement_ur: 'جامعہ کی مرکزی سیرت النبی ﷺ کانفرنس اور روح پرور محافلِ درود و سلام۔'
  },
  {
    id: 'hol-06',
    title: 'Nisf-us-Sanah Mid-Term Examinations',
    title_hi: 'अर्धवार्षिक परीक्षा अवधि (निस्फ़-उस-सना)',
    title_ur: 'ششماہی تحریری و زبانی امتحانات',
    hijri_date: '15 – 25 Jumada al-Ula 1448 AH',
    hijri_date_hi: '15 – 25 जुमादा अल-ऊला 1448 हिजरी',
    hijri_date_ur: '۱۵ تا ۲۵ جمادی الاولیٰ ۱۴۴۸ھ',
    start_date: '2026-11-25',
    end_date: '2026-12-05',
    category: 'exam_period',
    applies_to: 'all',
    status: 'upcoming',
    announcement: 'Mid-term written and viva examination sessions. Regular classes adjusted for exam timetables.',
    announcement_hi: 'अर्धवार्षिक लिखित एवं मौखिक परीक्षाएँ। परीक्षा समय-सारिणी के अनुसार कक्षाएँ समायोजित रहेंगी।',
    announcement_ur: 'تمام آٹھوں شعبہ جات کے ششماہی امتحانات۔ امتحانی شیڈول کے تحت تدریسی اوقات تبدیل ہوں گے۔'
  },
  {
    id: 'hol-07',
    title: 'Annual Academic Admissions Window',
    title_hi: 'वार्षिक शैक्षणिक प्रवेश अवधि',
    title_ur: 'نئے تعلیمی سال کے داخلہ جات کا دورانیہ',
    hijri_date: 'Shawwal 10 – Shawwal 25 1448 AH',
    hijri_date_hi: '10 – 25 शव्वाल 1448 हिजरी',
    hijri_date_ur: '۱۰ تا ۲۵ شوال المکرم ۱۴۴۸ھ',
    start_date: '2027-04-01',
    end_date: '2027-04-16',
    category: 'admissions_period',
    applies_to: 'all',
    status: 'upcoming',
    announcement: 'Open intake period for new enrollments across all 8 certified courses.',
    announcement_hi: 'सभी ८ मान्यता प्राप्त पाठ्यक्रमों में नए प्रवेश हेतु आधिकारिक आवेदन अवधि।',
    announcement_ur: 'تمام آٹھوں منظور شدہ کورسز کے داخلہ ٹیسٹ، انٹرویوز اور تصدیق کا باضابطہ دورانیہ۔'
  }
];

// Phase 3.3: Standard Timetable Time Slots
export const MADRASA_TIME_SLOTS: ClassScheduleSlot[] = [
  {
    slot_id: 'slot-morning-sabaq',
    time_range: '07:30 AM – 09:30 AM',
    time_range_ur: 'صبح ۰۷:۳۰ تا ۰۹:۳۰',
    name: 'Fajr Follow-Up & Primary Sabaq',
    name_ur: 'سبق جدید و صبح کا حلقہ'
  },
  {
    slot_id: 'slot-mid-morning',
    time_range: '10:00 AM – 11:30 AM',
    time_range_ur: 'صبح ۱۰:۰۰ تا ۱۱:۳۰',
    name: 'Dars-e-Nizami & Arabic Morphology / Nahw',
    name_ur: 'درسِ نظامی، نحو و صرف اور تجوید'
  },
  {
    slot_id: 'slot-dhuhr',
    time_range: '11:45 AM – 01:15 PM',
    time_range_ur: 'دوپہر ۱۱:۴۵ تا ۰۱:۱۵',
    name: 'Fiqh, Hadith & Qiraat Recitation',
    name_ur: 'فقہ، حدیث اور قراءت'
  },
  {
    slot_id: 'slot-dhuhr-break',
    time_range: '01:15 PM – 03:45 PM',
    time_range_ur: 'دوپہر ۰۱:۱۵ تا ۰۳:۴۵',
    name: 'Dhuhr Prayer, Qailulah & Lunch Break',
    name_ur: 'نمازِ ظہر، قیلولہ و طعام کا وقفہ',
    is_prayer_time: true
  },
  {
    slot_id: 'slot-asr',
    time_range: '04:30 PM – 05:45 PM',
    time_range_ur: 'عصر ۰۴:۳۰ تا ۰۵:۴۵',
    name: 'Asr Sabaq & Sabqi Revision Circle',
    name_ur: 'عصر کا سبق و سبقی دہرائی'
  },
  {
    slot_id: 'slot-maghrib',
    time_range: '06:30 PM – 07:45 PM',
    time_range_ur: 'مغرب ۰۶:۳۰ تا ۰۷:۴۵',
    name: 'Evening Nazra & Online Virtual Halaqahs',
    name_ur: 'شام کا ناظرہ و آن لائن ورچوئل حلقہ جات'
  },
  {
    slot_id: 'slot-isha',
    time_range: '08:30 PM – 09:45 PM',
    time_range_ur: 'عشاء ۰۸:۳۰ تا ۰۹:۴۵',
    name: 'Isha Special Halaqah & International Online Circle',
    name_ur: 'بین الاقوامی آن لائن کلاس و رات کا حلقہ'
  }
];

// ====================================================================
// PHASE 3.5: SEPARATE VIDEO LESSONS FOR EVERY CLASS & FREE TRIALS
// Organized strictly by: Course -> Year/Level/Darja -> Subject -> Class/Batch -> Video Lessons
// ====================================================================

export const INITIAL_VIDEO_LESSONS: VideoLesson[] = [
  // 1. Diniyat — Level 1 — Subject: Aqeedah — Class: cls-diniyat-online
  {
    id: 'vid-din-01',
    lesson_number: 1,
    order_index: 1,
    title: 'Foundations of Iman & Pillars of Islam',
    title_hi: 'ईमान के मूल सिद्धांत एवं इस्लाम के स्तंभ',
    title_ur: 'ارکانِ اسلام اور بنیادی عقائد کی تفہیم',
    description: 'A foundational masterclass detailing the core tenets of Islamic Tawheed, Prophethood, and the five pillars of worship.',
    description_hi: 'तौहीद, रिसालत, आख़िरत और इस्लाम के पाँच स्तंभों पर आधारभूत व्याख्यान।',
    description_ur: 'عقائد و ایمانیات کا بنیادی سبق: توحید، رسالت، آخرت اور ارکانِ خمسہ کا مفصل جائزہ۔',
    course_id: 'diniyat',
    level_id: 'din-lvl-1',
    subject_id: 'subj-din-aqd',
    class_id: 'cls-diniyat-online',
    assigned_teacher_id: 'tch-003',
    teacher_name: 'Mufti Tariq Mahmood',
    teacher_name_hi: 'मुफ़्ती तारिक़ महमूद',
    teacher_name_ur: 'مفتی طارق محمود',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    video_type: 'direct_url',
    storage_type: 'cloud',
    duration_minutes: 42,
    duration_formatted: '42:15',
    publication_status: 'published',
    access_type: 'free_in_full',
    preview_duration_seconds: 600,
    is_public_free: true,
    president_approved_free: true,
    president_approved_by: 'Qari Muhammad Huzaifa Nawabi (President)',
    president_approved_at: '2026-10-01T10:00:00Z',
    related_notes_title: 'خلاصۂ عقائد و سوالات (PDF Sheet)',
    created_at: '2026-10-01T10:00:00Z'
  },
  {
    id: 'vid-din-02',
    lesson_number: 2,
    order_index: 2,
    title: 'Practical Taharah, Wudu & Sunnahs of Purification',
    title_hi: 'व्यावहारिक तहारत, वुज़ू एवं शुद्धि की सुन्नतें',
    title_ur: 'طہارت و سننِ وضو کا عملی طریقہ و احکام',
    description: 'Detailed explanation of obligations (Faraid), Sunnahs, and nullifiers of Wudu and Ghusl with practical demonstrations.',
    description_hi: 'वुज़ू व ग़ुस्ल के फ़राइज़, सुन्नतों और उन्हें तोड़ने वाली बातों का व्यावहारिक विवरण।',
    description_ur: 'فرائضِ وضو، سنن و مستحبات، اور نواقضِ وضو کے فقہی احکام پر تفصیلی درس۔',
    course_id: 'diniyat',
    level_id: 'din-lvl-1',
    subject_id: 'subj-din-tah',
    class_id: 'cls-diniyat-online',
    assigned_teacher_id: 'tch-003',
    teacher_name: 'Mufti Tariq Mahmood',
    teacher_name_hi: 'मुफ़्ती तारिक़ महमूद',
    teacher_name_ur: 'مفتی طارق محمود',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    video_type: 'direct_url',
    storage_type: 'cloud',
    duration_minutes: 38,
    duration_formatted: '38:40',
    publication_status: 'published',
    access_type: 'free_trial',
    preview_duration_seconds: 600,
    is_public_free: false,
    president_approved_free: false,
    related_notes_title: 'جدولِ فرائض و نواقضِ طہارت',
    created_at: '2026-10-03T10:00:00Z'
  },
  {
    id: 'vid-din-03',
    lesson_number: 3,
    order_index: 3,
    title: 'Fiqh of Daily Salah (Arkaan, Shuroot & Wajibat)',
    title_hi: 'दैनिक नमाज़ का फ़िक़्ह (अर्कान, शर्तें एवं वाजिबात)',
    title_ur: 'نماز کے ارکان، شرائط اور واجبات کے مسائل',
    description: 'In-depth coverage of Salah prerequisites, bodily postures, recitation requirements, and Sajdah Sahw.',
    description_hi: 'नमाज़ की शर्तों, अर्कान, क़िराअत के नियमों एवं सजदा-ए-सह्व का विस्तृत अध्ययन।',
    description_ur: 'نماز کے فرائض، شروط، واجبات اور سجدۂ سہو کے تفصیلی مسائل کا بیان۔',
    course_id: 'diniyat',
    level_id: 'din-lvl-2',
    subject_id: 'subj-din-fiq',
    class_id: 'cls-diniyat-morning',
    assigned_teacher_id: 'tch-002',
    teacher_name: 'Qari Muhammad Bilal',
    teacher_name_hi: 'क़ारी मुहम्मद बिलाल',
    teacher_name_ur: 'قاری محمد بلال',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    video_type: 'direct_url',
    storage_type: 'cloud',
    duration_minutes: 50,
    duration_formatted: '50:10',
    publication_status: 'published',
    access_type: 'restricted',
    preview_duration_seconds: 300,
    is_public_free: false,
    president_approved_free: false,
    related_notes_title: 'نقشۂ ارکان و سننِ نماز',
    created_at: '2026-10-05T10:00:00Z'
  },

  // 2. Nazra-ul-Quran — Noorani Qaida & Phonetics — Class: cls-nazra-online
  {
    id: 'vid-nzr-01',
    lesson_number: 1,
    order_index: 1,
    title: 'Arabic Alphabets & Accurate Articulation Points (Makharij)',
    title_hi: 'अरबी वर्णमाला एवं उच्चारण स्थान (मख़ारिज)',
    title_ur: 'حروفِ تہجی اور مخارجِ حروف کا بنیادی تلفظ',
    description: 'Mastering the 29 Arabic letters, throat letters (Huroof-e-Halaqi), and tongue positions for beginners.',
    description_hi: '२९ अरबी अक्षरों, हुरूफ़-ए-हल्क़ी और सही उच्चारण स्थानों का प्रारंभिक प्रशिक्षण।',
    description_ur: 'حروفِ مفردات کی درست ادائیگی اور مخارجِ خمسہ کا بنیادی اصول۔',
    course_id: 'nazra-ul-quran',
    subject_id: 'subj-nzr-qaida',
    class_id: 'cls-nazra-online',
    assigned_teacher_id: 'tch-002',
    teacher_name: 'Qari Muhammad Bilal',
    teacher_name_hi: 'क़ारी मुहम्मद बिलाल',
    teacher_name_ur: 'قاری محمد بلال',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    video_type: 'direct_url',
    storage_type: 'cloud',
    duration_minutes: 25,
    duration_formatted: '25:30',
    publication_status: 'published',
    access_type: 'free_in_full',
    preview_duration_seconds: 600,
    is_public_free: true,
    president_approved_free: true,
    president_approved_by: 'Qari Muhammad Huzaifa Nawabi (President)',
    president_approved_at: '2026-10-02T11:00:00Z',
    related_notes_title: 'چارٹ مخارج و صفات الحروف',
    created_at: '2026-10-02T11:00:00Z'
  },
  {
    id: 'vid-nzr-02',
    lesson_number: 2,
    order_index: 2,
    title: 'Harakat, Maddah & Tanween Practice in Noorani Qaida',
    title_hi: 'नूरानी क़ायदा में हरकात, मद्दा एवं तनवीन का अभ्यास',
    title_ur: 'حرکات (زبر، زیر، پیش)، حروفِ مدہ اور تنوین کی مشق',
    description: 'Step-by-step guidance on short vowels, natural prolongations, and Tanween nasalization.',
    description_hi: 'ज़बर, ज़ेर, पेश, हुरूफ़-ए-मद्दा और तनवीन के उच्चारण का क्रमबद्ध अभ्यास।',
    description_ur: 'حرکات ثلاثہ، حروفِ مدہ اور تنوین کی مشق مع مثالیں از قرآن مجید۔',
    course_id: 'nazra-ul-quran',
    subject_id: 'subj-nzr-qaida',
    class_id: 'cls-nazra-online',
    assigned_teacher_id: 'tch-002',
    teacher_name: 'Qari Muhammad Bilal',
    teacher_name_hi: 'क़ारी मुहम्मद बिलाल',
    teacher_name_ur: 'قاری محمد بلال',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    video_type: 'direct_url',
    storage_type: 'cloud',
    duration_minutes: 32,
    duration_formatted: '32:00',
    publication_status: 'published',
    access_type: 'free_trial',
    preview_duration_seconds: 600,
    is_public_free: false,
    president_approved_free: false,
    created_at: '2026-10-04T11:00:00Z'
  },

  // 3. Hifz-ul-Quran — Class: cls-hifz-online
  {
    id: 'vid-hfz-01',
    lesson_number: 1,
    order_index: 1,
    title: 'Methodology of Memorization: Sabqi & Manzil Cycle',
    title_hi: 'क़ुरआन हिफ़्ज़ की पद्धति: सबक़, सबक़ी एवं मंज़िल चक्र',
    title_ur: 'حفظِ قرآن مجید کا مستحکم طریقہ: سبق، سبقی اور منزل کا نظام',
    description: 'Expert methodology for memorizing new verses, daily retention cycles, and strengthening the Quranic memory.',
    description_hi: 'नवीन आयतों के हिफ़्ज़, दैनिक सबक़ी दोहराव एवं मंज़िल सुदृढ़ीकरण की वैज्ञानिक पद्धति।',
    description_ur: 'حفظِ کلام اللہ کے بنیادی اصول: تکرار کی تعداد، روزانہ سبقی کی اہمیت اور پختہ منزل۔',
    course_id: 'hifz-ul-quran',
    subject_id: 'subj-hfz-sabaq',
    class_id: 'cls-hifz-online',
    assigned_teacher_id: 'tch-002',
    teacher_name: 'Qari Muhammad Bilal',
    teacher_name_hi: 'क़ारी मुहम्मद बिलाल',
    teacher_name_ur: 'قاری محمد بلال',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4',
    video_type: 'direct_url',
    storage_type: 'cloud',
    duration_minutes: 40,
    duration_formatted: '40:15',
    publication_status: 'published',
    access_type: 'free_in_full',
    preview_duration_seconds: 600,
    is_public_free: true,
    president_approved_free: true,
    president_approved_by: 'Qari Muhammad Huzaifa Nawabi (President)',
    president_approved_at: '2026-10-06T09:00:00Z',
    related_notes_title: 'ہدایات برائے حفاظِ کرام',
    created_at: '2026-10-06T09:00:00Z'
  },

  // 4. Tajweed & Qiraat — Class: cls-tajweed-online
  {
    id: 'vid-taj-01',
    lesson_number: 1,
    order_index: 1,
    title: 'Rules of Noon Sakinah & Tanween (Izhar, Idgham, Iqlab, Ikhfa)',
    title_hi: 'नून साकिन एवं तनवीन के नियम (इज़हार, इदग़ाम, इक़्लाब, इख़्फ़ा)',
    title_ur: 'احکامِ نون ساکنہ و تنوین: اظہار، ادغام، اقلاب اور اخفاء',
    description: 'Complete breakdown of Noon Sakinah rulings with vocal recordings and Quranic Ayat examples.',
    description_hi: 'क़ुरआनी उदाहरणों व ध्वनि अभ्यास के साथ नून साकिन व तनवीन के चारों तजवीद नियम।',
    description_ur: 'تجوید کا بنیادی قاعدہ: نون ساکن و تنوین کے چاروں احکام مع مثالیں اور قراءت۔',
    course_id: 'tajweed-qiraat',
    subject_id: 'subj-taj-makh',
    class_id: 'cls-tajweed-online',
    assigned_teacher_id: 'tch-002',
    teacher_name: 'Qari Muhammad Bilal',
    teacher_name_hi: 'क़ारी मुहम्मद बिलाल',
    teacher_name_ur: 'قاری محمد بلال',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
    video_type: 'direct_url',
    storage_type: 'cloud',
    duration_minutes: 36,
    duration_formatted: '36:20',
    publication_status: 'published',
    access_type: 'free_in_full',
    preview_duration_seconds: 600,
    is_public_free: true,
    president_approved_free: true,
    president_approved_by: 'Qari Muhammad Huzaifa Nawabi (President)',
    president_approved_at: '2026-10-07T08:00:00Z',
    related_notes_title: 'قواعد التجوید تفصیلی چارٹ',
    created_at: '2026-10-07T08:00:00Z'
  },

  // 5. 5-Year Alima Course for Women — Level 1: I'dadiyah — Class: cls-alima-idadia
  {
    id: 'vid-alm-01',
    lesson_number: 1,
    order_index: 1,
    title: 'Ilm-us-Sarf: Introduction to Arabic Root Words & Scales',
    title_hi: 'इल्म-उस-सर्फ़: अरबी मूल शब्द एवं गर्दान परिचय',
    title_ur: 'علم الصرف (درجہ اعدادیہ): اوزان و ابواب ثلاثی مجرد',
    description: 'Preparatory lecture on Arabic verb conjugations, Madi, Mudari, and basic Sarf tables for female scholars.',
    description_hi: 'आलिमा छात्राओं हेतु अरबी क्रिया रूपों (माज़ी, मुज़ारे) और सर्फ़ तालिका का प्रारंभिक पाठ।',
    description_ur: 'صرفِ میر کی روشنی میں ابوابِ ثلاثی مجرد، گردانیں اور علاماتِ فعل کا بیان۔',
    course_id: 'alima-course',
    level_id: 'alima-lvl-1',
    subject_id: 'subj-alm-sarf',
    class_id: 'cls-alima-idadia',
    assigned_teacher_id: 'tch-001',
    teacher_name: 'Hazrat Maulana Dr. Saeed Ahmad',
    teacher_name_hi: 'हज़रत मौलाना डॉ. सईद अहमद',
    teacher_name_ur: 'حضرت مولانا ڈاکٹر سعید احمد',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    video_type: 'direct_url',
    storage_type: 'cloud',
    duration_minutes: 48,
    duration_formatted: '48:12',
    publication_status: 'published',
    access_type: 'free_trial',
    preview_duration_seconds: 600,
    is_public_free: false,
    president_approved_free: false,
    related_notes_title: 'گردان نامۂ صرف (PDF Sheet)',
    created_at: '2026-10-08T14:00:00Z'
  },
  {
    id: 'vid-alm-02',
    lesson_number: 2,
    order_index: 2,
    title: 'Ilm-un-Nahw: Sentence Structure (Jumla Ismiyyah & Failiyyah)',
    title_hi: 'इल्म-उन-नह्व: अरबी वाक्य संरचना (जुमला इस्मिया व फ़ेलिया)',
    title_ur: 'علم النحو: جملہ اسمیہ اور جملہ فعلیہ کے بنیادی ارکان و اعراب',
    description: 'Syntactical analysis of Arabic nominal and verbal sentences with Quranic I’rab examples.',
    description_hi: 'क़ुरआनी उदाहरणों के साथ मुब्तदा-ख़बर और फ़ेल-फ़ाइल-मफ़ऊल का व्याकरणिक विश्लेषण।',
    description_ur: 'مبتدا و خبر اور فعل و فاعل و مفعول کا اعراب و تطبیق از قرآن کریم۔',
    course_id: 'alima-course',
    level_id: 'alima-lvl-1',
    subject_id: 'subj-alm-nahw',
    class_id: 'cls-alima-idadia',
    assigned_teacher_id: 'tch-001',
    teacher_name: 'Hazrat Maulana Dr. Saeed Ahmad',
    teacher_name_hi: 'हज़रत मौलाना डॉ. सईद अहमद',
    teacher_name_ur: 'حضرت مولانا ڈاکٹر سعید احمد',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackSeeTheWorld.mp4',
    video_type: 'direct_url',
    storage_type: 'cloud',
    duration_minutes: 44,
    duration_formatted: '44:30',
    publication_status: 'published',
    access_type: 'restricted',
    preview_duration_seconds: 300,
    is_public_free: false,
    president_approved_free: false,
    created_at: '2026-10-09T14:00:00Z'
  },

  // 6. Urdu Language — Class: cls-urdu-online
  {
    id: 'vid-urd-01',
    lesson_number: 1,
    order_index: 1,
    title: 'Urdu Script Fluency, Spelling Rules & Correct Pronunciation',
    title_hi: 'उर्दू लिपि प्रवाह, वर्तनी नियम एवं शुद्ध उच्चारण',
    title_ur: 'اردو رسم الخط، املا کے اصول اور درست تلفظ و ادائی',
    description: 'Mastering Urdu Nastaliq reading, joined letters, and vocabulary building for non-native speakers.',
    description_hi: 'नस्तालीक़ लिपि में उर्दू पठन, संयुक्त अक्षर एवं शब्द-भंडार विकास का पाठ।',
    description_ur: 'نستعلیق رسم الخط میں حروف کی اشکال، درست تلفظ اور بنیادی الفاظ کا ذخیرہ۔',
    course_id: 'urdu-language',
    subject_id: 'subj-urd-qirat',
    class_id: 'cls-urdu-online',
    assigned_teacher_id: 'tch-003',
    teacher_name: 'Mufti Tariq Mahmood',
    teacher_name_hi: 'मुफ़्ती तारिक़ महमूद',
    teacher_name_ur: 'مفتی طارق محمود',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    video_type: 'direct_url',
    storage_type: 'cloud',
    duration_minutes: 30,
    duration_formatted: '30:00',
    publication_status: 'published',
    access_type: 'free_in_full',
    preview_duration_seconds: 600,
    is_public_free: true,
    president_approved_free: true,
    president_approved_by: 'Qari Muhammad Huzaifa Nawabi (President)',
    president_approved_at: '2026-10-10T12:00:00Z',
    related_notes_title: 'اردو خوش خطی و املا کے بنیادی اصول',
    created_at: '2026-10-10T12:00:00Z'
  },

  // 7. Arabic Language — Class: cls-arabic-spoken
  {
    id: 'vid-arb-01',
    lesson_number: 1,
    order_index: 1,
    title: 'Durus al-Lughah: Conversational Greetings & Demonstratives (Hadha)',
    title_hi: 'दुरूस-उल-लुग़ा: अरबी अभिवादन एवं संकेतवाचक शब्द (हाज़ा)',
    title_ur: 'الدروس اللغوية: التعارف والمفردات اليومية واسماء الإشارة (هٰذا)',
    description: 'Introductory conversational Arabic using real-life situational dialogues and question particles.',
    description_hi: 'दैनिक संवाद व प्रश्नवाचक शब्दों के माध्यम से व्यावहारिक अरबी बोलचाल का प्रथम पाठ।',
    description_ur: 'عربی بول چال کا آغاز: تعارف، اسماے اشارہ اور روزمرہ کے بنیادی کلمات۔',
    course_id: 'arabic-language',
    subject_id: 'subj-arb-insha',
    class_id: 'cls-arabic-spoken',
    assigned_teacher_id: 'tch-001',
    teacher_name: 'Hazrat Maulana Dr. Saeed Ahmad',
    teacher_name_hi: 'हज़रत मौलाना डॉ. सईद अहमद',
    teacher_name_ur: 'حضرت مولانا ڈاکٹر سعید احمد',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
    video_type: 'direct_url',
    storage_type: 'cloud',
    duration_minutes: 35,
    duration_formatted: '35:10',
    publication_status: 'published',
    access_type: 'free_in_full',
    preview_duration_seconds: 600,
    is_public_free: true,
    president_approved_free: true,
    president_approved_by: 'Qari Muhammad Huzaifa Nawabi (President)',
    president_approved_at: '2026-10-11T16:00:00Z',
    related_notes_title: 'المحادثة العربية - الدرس الأول',
    created_at: '2026-10-11T16:00:00Z'
  },

  // 8. English Language — Class: cls-english-online
  {
    id: 'vid-eng-01',
    lesson_number: 1,
    order_index: 1,
    title: 'Functional English: Grammar Foundations & Essential Sentence Building',
    title_hi: 'व्यावहारिक अंग्रेज़ी: व्याकरण आधार एवं वाक्य निर्माण',
    title_ur: 'انگریزی زبان کی بنیادی گرامر اور جملہ سازی',
    description: 'Foundations of nouns, verbs, tenses, and presenting Islamic moral concepts clearly in English.',
    description_hi: 'संज्ञा, क्रिया, काल और अंग्रेज़ी में इस्लामी नैतिक विचार प्रस्तुत करने का अभ्यास।',
    description_ur: 'انگریزی بول چال، بنیادی قواعد اور روزمرہ رابطے کی عملی مشق۔',
    course_id: 'english-language',
    subject_id: 'subj-eng-comm',
    class_id: 'cls-english-online',
    assigned_teacher_id: 'tch-003',
    teacher_name: 'Mufti Tariq Mahmood',
    teacher_name_hi: 'मुफ़्ती तारिक़ महमूद',
    teacher_name_ur: 'مفتی طارق محمود',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WhatCarCanYouGetForAGrand.mp4',
    video_type: 'direct_url',
    storage_type: 'cloud',
    duration_minutes: 34,
    duration_formatted: '34:50',
    publication_status: 'published',
    access_type: 'free_trial',
    preview_duration_seconds: 600,
    is_public_free: false,
    president_approved_free: false,
    related_notes_title: 'Essential English Grammar for Islamic Students',
    created_at: '2026-10-12T15:00:00Z'
  },

  // Preserved Tafseer Live Halaqah Video
  {
    id: 'vid-taf-01',
    lesson_number: 1,
    order_index: 1,
    title: 'Surah Al-Fatihah: The Opening & Mother of the Book (Umm al-Kitab)',
    title_hi: 'सूरह अल-फ़ातिहा: उम्मुल-क़ुरआन की व्याख्या व मआरिफ़',
    title_ur: 'تفسیر سورۃ الفاتحہ: ام الکتاب اور اس کے جلیل القدر معارف',
    description: 'Detailed spiritual, linguistic, and doctrinal exegesis of Surah Al-Fatihah from Hazrat Maulana Dr. Saeed Ahmad.',
    description_hi: 'हज़रत मौलाना डॉ. सईद अहमद द्वारा सूरह अल-फ़ातिहा की आध्यात्मिक एवं भाषायी तफ़सीर।',
    description_ur: 'سورۃ الفاتحہ کی جامع و تفصیلی تفسیر: ربوبیت، رحمت، مالکیت اور صراطِ مستقیم کی رہنمائی۔',
    course_id: 'tarjuma-tafseer',
    subject_id: 'subj-din-had',
    class_id: 'cls-on-tafseer',
    assigned_teacher_id: 'tch-001',
    teacher_name: 'Hazrat Maulana Dr. Saeed Ahmad',
    teacher_name_hi: 'हज़रत मौलाना डॉ. सईद अहमद',
    teacher_name_ur: 'حضرت مولانا ڈاکٹر سعید احمد',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    video_type: 'direct_url',
    storage_type: 'cloud',
    duration_minutes: 58,
    duration_formatted: '58:00',
    publication_status: 'published',
    access_type: 'free_in_full',
    preview_duration_seconds: 600,
    is_public_free: true,
    president_approved_free: true,
    president_approved_by: 'Qari Muhammad Huzaifa Nawabi (President)',
    president_approved_at: '2026-10-13T20:00:00Z',
    related_notes_title: 'معارف القرآن - حواشی سورۃ الفاتحہ',
    created_at: '2026-10-13T20:00:00Z'
  }
];

// Phase 3.5: President-Controlled Free Trial Configuration
export const INITIAL_FREE_TRIAL_CONFIGS: FreeTrialConfig[] = [
  {
    id: 'ft-global-01',
    course_id: 'all',
    is_enabled: true,
    trial_duration_days: 3,
    trial_type: 'full_lesson',
    preview_limit_minutes: 10,
    terms_note: 'One-time institutional free trial granted by the President. Allows prospective students to access designated trial lessons before formal admission.',
    terms_note_ur: 'صدرِ جامعہ کی جانب سے مجاز ایک بار مفت آزمائشی کلاس کی سہولت، تاکہ داخلے سے قبل اسباق کا مکمل جائزہ لیا جا سکے۔',
    updated_by: 'Qari Muhammad Huzaifa Nawabi (President)',
    updated_at: '2026-10-15T00:00:00Z'
  }
];

// Initial Recorded Trial Claims for Audit
export const INITIAL_TRIAL_CLAIMS: StudentTrialClaim[] = [
  {
    id: 'tc-demo-01',
    student_id: 'demo-student-01',
    student_email: 'demo-student-01@demo.invalid',
    student_name: 'Muhammad Umar',
    target_type: 'lesson',
    target_id: 'vid-din-02',
    target_title: 'Practical Taharah, Wudu & Sunnahs of Purification',
    target_title_ur: 'طہارت و سننِ وضو کا عملی طریقہ و احکام',
    claimed_at: '2026-10-14T10:00:00Z',
    expires_at: '2026-10-17T10:00:00Z',
    status: 'active'
  }
];

// Initial Digital Board Seed State (One separate board for each class)
export const INITIAL_DIGITAL_BOARDS: { [classId: string]: DigitalBoardState } = {
  'cls-on-tafseer': {
    class_id: 'cls-on-tafseer',
    version: 1,
    background: 'green_chalkboard',
    elements: [
      {
        id: 'elem-bismillah',
        tool: 'text',
        startX: 400,
        startY: 50,
        color: '#fef08a', // Gold
        strokeWidth: 3,
        text: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ',
        fontSize: 32,
        createdAt: 1729000000000
      },
      {
        id: 'elem-ayah',
        tool: 'text',
        startX: 400,
        startY: 110,
        color: '#ffffff',
        strokeWidth: 2,
        text: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ۝ الرَّحْمَنِ الرَّحِيمِ',
        fontSize: 24,
        createdAt: 1729000001000
      }
    ],
    last_updated_at: '2026-10-15T08:00:00Z',
    updated_by_user_id: 'tch-001',
    updated_by_name: 'Hazrat Maulana Dr. Saeed Ahmad',
    active_teacher_present: true
  }
};

// ====================================================================
// PHASE 4: OFFICIAL ADVERTISEMENT MANAGEMENT (اشتہارات کا انتظام)
// President-governed advertisements with date/month/year/day scheduling
// ====================================================================
export const INITIAL_ADVERTISEMENTS: Advertisement[] = [
  // Monthly Rotation Slot 1: 1st through 10th of the month (Currently ACTIVE for Nov 1–10)
  {
    id: 'ad-rot-01',
    title: 'Admissions Open: Quran & Diniyat Intake (1st–10th Video Rotation)',
    title_ur: 'داخلہ مہم: شعبۂ ناظرہ و حفظ القرآن (۱ تا ۱۰ تاریخ کی ویڈیو گردش)',
    description: 'First 10-day monthly rotation period. Enrollment is open for Diniyat, Hifz, Nazra, and 5-Year Alima Course.',
    description_ur: 'ماہانہ گردش کا پہلا دورانیہ (۱ تا ۱۰ تاریخ)۔ شعبۂ دینیات، ناظرہ اور عالمہ کورس میں داخلے جاری ہیں۔',
    media_type: 'video',
    image_url: 'https://images.unsplash.com/photo-1585036156171-384164a8c675?auto=format&fit=crop&w=1200&q=80',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    video_loop: true,
    video_storage_type: 'cloud',
    destination_link: 'admissions',
    destination_type: 'in_app',
    cta_text: 'Apply Online',
    cta_text_ur: 'آن لائن داخلہ لیں',
    placement: 'top_banner',
    monthly_rotation_slot: 1,
    start_date: '2026-11-01',
    end_date: '2026-11-10',
    scheduled_month: 11,
    scheduled_year: 2026,
    duration_seconds: 10,
    display_frequency: 'continuous',
    status: 'active',
    created_at: '2026-10-25T08:00:00Z',
    created_by: 'Qari Muhammad Huzaifa Nawabi (President)',
    click_count: 142,
    impression_count: 1850
  },
  // Monthly Rotation Slot 2: 11th through 20th of the month (UPCOMING)
  {
    id: 'ad-rot-02',
    title: 'Special Tajweed & Makharij Intensive Workshop (11th–20th Rotation)',
    title_ur: 'خصوصی تجوید و مخارج ورکشاپ (۱۱ تا ۲۰ تاریخ کی گردش)',
    description: 'Second 10-day monthly rotation period. Live recitation, Makharij articulation, and Waqf rulings with certified Qaris.',
    description_ur: 'ماہانہ گردش کا دوسرا دورانیہ (۱۱ تا ۲۰ تاریخ)۔ ماہر قراء عظام کی زیرِ نگرانی مخارج و صفات کا تفصیلی مطالعہ۔',
    media_type: 'video',
    image_url: 'https://images.unsplash.com/photo-1609599006353-e629aaabfeae?auto=format&fit=crop&w=1200&q=80',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    video_loop: true,
    video_storage_type: 'cloud',
    destination_link: 'classes_directory',
    destination_type: 'in_app',
    cta_text: 'Explore Classes',
    cta_text_ur: 'کلاسوں کا جائزہ لیں',
    placement: 'top_banner',
    monthly_rotation_slot: 2,
    start_date: '2026-11-11',
    end_date: '2026-11-20',
    scheduled_month: 11,
    scheduled_year: 2026,
    duration_seconds: 10,
    display_frequency: 'continuous',
    status: 'upcoming',
    created_at: '2026-10-25T08:00:00Z',
    created_by: 'Qari Muhammad Huzaifa Nawabi (President)',
    click_count: 19,
    impression_count: 240
  },
  // Monthly Rotation Slot 3: 21st through End of Month (UPCOMING)
  {
    id: 'ad-rot-03',
    title: 'Student Welfare & Zakat Sponsorship Drive (21st–End of Month Rotation)',
    title_ur: 'کفالتِ طلبہ و شرعی زکوٰۃ مہم (۲۱ تا اختتامِ ماہ کی گردش)',
    description: 'Final monthly rotation period (21st to last calendar day). Sponsor deserving Talaba books, meals, and education.',
    description_ur: 'ماہانہ گردش کا آخری دورانیہ (۲۱ تا آخری تاریخ)۔ یتیم و نادار طلبۂ کرام کی ماہانہ تعلیمی کفالت میں حصہ لیں۔',
    media_type: 'video',
    image_url: 'https://images.unsplash.com/photo-1590076215667-875d4ef2d7ee?auto=format&fit=crop&w=1200&q=80',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    video_loop: true,
    video_storage_type: 'cloud',
    destination_link: 'zakat',
    destination_type: 'in_app',
    cta_text: 'Sponsor a Student',
    cta_text_ur: 'طالب علم کی کفالت کریں',
    placement: 'top_banner',
    monthly_rotation_slot: 3,
    start_date: '2026-11-21',
    end_date: '2026-11-30',
    scheduled_month: 11,
    scheduled_year: 2026,
    duration_seconds: 10,
    display_frequency: 'continuous',
    status: 'upcoming',
    created_at: '2026-10-25T08:00:00Z',
    created_by: 'Qari Muhammad Huzaifa Nawabi (President)',
    click_count: 8,
    impression_count: 115
  },
  // Deactivated decorative hero stock slot (replaced by Daily Islamic Reminder module on Home Screen)
  {
    id: 'ad-hero-01',
    title: 'Documentary Tour: Campus & Virtual Classrooms in Action',
    title_ur: 'جامعہ حسّان بن ثابتؓ: تعلیمی خدمات و ورچوئل کلاسز کی تصویری جھلکیاں',
    description: 'Watch our faculty and students engage in authentic classical Islamic scholarship and Quranic learning.',
    description_ur: 'اساتذۂ کرام اور طلبۂ عظام کے درسی حلقہ جات اور ورچوئل تدریس کا تعارفی ویڈیو معائنہ۔',
    media_type: 'banner',
    image_url: '',
    destination_link: 'free_lessons',
    destination_type: 'in_app',
    cta_text: 'Explore Free Lessons',
    cta_text_ur: 'مفت اسباق دیکھیں',
    placement: 'homepage_hero',
    start_date: '2026-11-01',
    end_date: '2026-11-30',
    scheduled_month: 11,
    scheduled_year: 2026,
    duration_seconds: 15,
    display_frequency: 'continuous',
    status: 'paused',
    created_at: '2026-10-28T09:00:00Z',
    created_by: 'Qari Muhammad Huzaifa Nawabi (President)',
    click_count: 67,
    impression_count: 1420
  },
  // Upcoming December Notice
  {
    id: 'ad-dec-01',
    title: 'Upcoming: Rabi-ul-Awwal Seerat-un-Nabi ﷺ Conference',
    title_ur: 'عنقریب: سالانہ مرکزی سیرت خاتم النبیین ﷺ کانفرنس',
    description: 'Distinguished Islamic scholars, spiritual sessions, and Quranic recitation in the central auditorium and live broadcast.',
    description_ur: 'نامور علمائے کرام اور قراء حضرات کی تشریف آوری، ایمان افروز بیانات اور محافل۔',
    media_type: 'image',
    image_url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80',
    destination_link: 'weekly_programs',
    destination_type: 'in_app',
    cta_text: 'View Program Schedule',
    cta_text_ur: 'پروگرام کا شیڈول دیکھیں',
    placement: 'courses_section',
    start_date: '2026-12-01',
    end_date: '2026-12-25',
    scheduled_month: 12,
    scheduled_year: 2026,
    duration_seconds: 10,
    display_frequency: 'once_per_session',
    status: 'upcoming',
    created_at: '2026-10-30T14:00:00Z',
    created_by: 'Qari Muhammad Huzaifa Nawabi (President)',
    click_count: 12,
    impression_count: 110
  }
];

export const INITIAL_FEE_INVOICES: FeeInvoice[] = [
  { id: 'RCP-101', student_id: 'std-007', student_name: 'Muhammad Umar', student_reg: 'JHB-2026-101', amount: 2500, due_date: '2026-10-10', status: 'paid', month_year: 'October 2026', invoice_no: 'RCP-101' },
  { id: 'RCP-102', student_id: 'std-008', student_name: 'Abdullah Khan', student_reg: 'JHB-2026-102', amount: 3000, due_date: '2026-10-11', status: 'paid', month_year: 'October 2026', invoice_no: 'RCP-102' },
  { id: 'RCP-103', student_id: 'std-003', student_name: 'Bilal Ahmad', student_reg: 'JHB-2026-103', amount: 2000, due_date: '2026-10-15', status: 'unpaid', month_year: 'October 2026', invoice_no: 'RCP-103' },
  { id: 'RCP-104', student_id: 'std-005', student_name: 'Zainab Bibi', student_reg: 'JHB-2026-204', amount: 3500, due_date: '2026-10-09', status: 'waived', month_year: 'October 2026', invoice_no: 'RCP-104' },
  { id: 'RCP-105', student_id: 'std-011', student_name: 'Tariq Mehmood', student_reg: 'JHB-2026-105', amount: 2000, due_date: '2026-10-15', status: 'unpaid', month_year: 'October 2026', invoice_no: 'RCP-105' },
  { id: 'RCP-106', student_id: 'std-002', student_name: 'Hamza Tariq', student_reg: 'JHB-2026-106', amount: 2200, due_date: '2026-10-18', status: 'unpaid', month_year: 'October 2026', invoice_no: 'RCP-106' }
];

export const INITIAL_FINANCIAL_LEDGER_ENTRIES: FinancialLedgerEntry[] = [
  {
    id: 'led-001',
    entry_type: 'income',
    category: 'imdad',
    title: 'Imdad Contribution — Haji Muhammad Farooq',
    title_hi: 'इमदाद योगदान — हाजी मुहम्मद फ़ारूक़',
    title_ur: 'امداد فنڈ وصولی — حاجی محمد فاروق',
    amount: 50000,
    date: '2026-10-12',
    payment_mode: 'bank_transfer',
    reference_no: 'REC-IMD-0041',
    linked_payment_id: 'pay-001',
    notes: 'For Talaba monthly ration and library books endowment',
    recorded_by: 'Accountant Office',
    created_at: '2026-10-12T15:25:00Z'
  },
  {
    id: 'led-002',
    entry_type: 'income',
    category: 'zakat',
    title: 'Segregated Zakat — Fi Sabilillah Donor',
    title_hi: 'पृथक ज़कात — फ़ी सबीलिल्लाह दाता',
    title_ur: 'مخصوص زکوٰۃ فنڈ وصولی — فی سبیل اللہ',
    amount: 100000,
    date: '2026-10-13',
    payment_mode: 'bank_transfer',
    reference_no: 'REC-ZKT-0089',
    linked_payment_id: 'pay-002',
    notes: 'Zakat for deserving orphan students in Diniyat & Hifz',
    recorded_by: 'Shariah Audit Committee',
    created_at: '2026-10-13T10:05:00Z'
  },
  {
    id: 'led-003',
    entry_type: 'income',
    category: 'fees',
    title: 'Monthly Tuition Fee — Muhammad Umar (JHB-2026-101)',
    title_hi: 'मासिक शिक्षण शुल्क — मुहम्मद उमर',
    title_ur: 'ماہانہ تعلیمی فیس — محمد عمر',
    amount: 2500,
    date: '2026-10-14',
    payment_mode: 'upi_qr',
    reference_no: 'REC-FEE-0101',
    linked_payment_id: 'pay-003',
    notes: 'October 2026 Tuition Fee',
    recorded_by: 'Accountant Office',
    created_at: '2026-10-14T11:50:00Z'
  },
  {
    id: 'led-004',
    entry_type: 'expense',
    category: 'kitchen_ration',
    title: 'Hostel Kitchen & Monthly Student Ration Purchase',
    title_hi: 'छात्रावास भोजनालय व मासिक राशन व्यय',
    title_ur: 'دار الاقامہ مطبخ و ماہانہ راشن اخراجات',
    amount: 28000,
    date: '2026-10-14',
    payment_mode: 'bank_transfer',
    reference_no: 'EXP-MAT-2026-01',
    notes: 'Monthly flour, pulses, and dining provisions for resident Talaba',
    recorded_by: 'Accountant Office',
    created_at: '2026-10-14T14:00:00Z'
  },
  {
    id: 'led-005',
    entry_type: 'expense',
    category: 'books_printing',
    title: 'Noorani Qaida & Diniyat Syllabus Textbooks Printing',
    title_hi: 'नूरानी क़ायदा व दीनियात पुस्तक मुद्रण व्यय',
    title_ur: 'نورانی قاعدہ و نصابی کتب طباعت اخراجات',
    amount: 12500,
    date: '2026-10-15',
    payment_mode: 'cash',
    reference_no: 'EXP-KTB-2026-02',
    notes: 'Distribution to new intake students',
    recorded_by: 'Accountant Office',
    created_at: '2026-10-15T09:30:00Z'
  },
  {
    id: 'led-006',
    entry_type: 'expense',
    category: 'utilities',
    title: 'Campus Electricity, Water & Classroom Internet Bills',
    title_hi: 'कैंपस बिजली, पानी व ऑनलाइन कक्षा इंटरनेट बिल',
    title_ur: 'کیمپس بجلی، پانی اور آن لائن کلاسز انٹرنیٹ بل',
    amount: 9400,
    date: '2026-10-15',
    payment_mode: 'bank_transfer',
    reference_no: 'EXP-UTL-2026-03',
    notes: 'October billing cycle',
    recorded_by: 'Accountant Office',
    created_at: '2026-10-15T11:00:00Z'
  }
];

export const DEFAULT_ACCOUNTANT_PERMISSIONS: AccountantPermissionConfig = {
  id: 'perm-accountant-default',
  can_view_submissions: true,
  can_verify_payments: true,
  can_reject_payments: true,
  can_manage_fees: true,
  can_generate_receipts: true,
  can_view_reports: true,
  can_view_income_expense: true,
  can_manage_payment_settings: false, // President exclusive by default
  can_register_imdad_applications: true,
  can_record_approved_disbursements: true, // Strictly post-President approval only
  can_manage_policies: false, // President governs Zakat/Imdad policies
  updated_by: 'Presidential Governance',
  updated_at: '2026-10-15T00:00:00Z'
};

export const DEFAULT_ZAKAT_IMDAD_POLICIES: ZakatImdadPolicyConfig = {
  id: 'policy-zakat-imdad-default',
  require_president_final_approval: true,
  allow_accountant_application_registration: true,
  allow_accountant_disbursement_after_approval: true,
  require_supporting_document: true,
  max_single_disbursement_inr: 50000,
  strict_shariah_segregation: true,
  active_categories: ['student_scholarship', 'monthly_ration', 'medical_aid', 'widow_support'],
  zakat_eligibility_rules_en:
    'Zakat funds are strictly disbursed with Shariah Tamleek solely to verified eligible recipients (Mustahiqeen) and never spent on salaries, construction, or general campus utilities.',
  zakat_eligibility_rules_hi:
    'ज़कात कोष केवल सत्यापित शरई पात्र (मुस्तहिक़) लाभार्थियों को तमलीक के साथ वितरित किया जाता है; इसे वेतन, निर्माण या सामान्य प्रशासन पर खर्च नहीं किया जाता।',
  zakat_eligibility_rules_ur:
    'زکوٰۃ فنڈ صرف شرعی مستحقین پر تملیک کے ساتھ خرچ کیا جاتا ہے؛ اسے اساتذہ کی تنخواہ، تعمیرات یا عام انتظامی اخراجات میں خرچ کرنا شرعاً ممنوع ہے۔',
  imdad_eligibility_rules_en:
    'Imdad applications require intake verification by Finance/Bursar Office, supporting proof documentation, and final President approval before any disbursement is recorded.',
  imdad_eligibility_rules_hi:
    'इमदाद आवेदनों के लिए लेखा कार्यालय द्वारा प्रारंभिक सत्यापन, सहायक दस्तावेज़ और वितरण से पूर्व अध्यक्ष की अंतिम स्वीकृति अनिवार्य है।',
  imdad_eligibility_rules_ur:
    'امداد کی ہر درخواست کے لیے دفترِ محاسب سے ابتدائی تصدیق، دستاویزی ثبوت اور ادائیگی سے قبل صدرِ جامعہ کی حتمی منظوری لازمی ہے۔',
  updated_by: 'Qari Muhammad Huzaifa Nawabi (President)',
  updated_at: '2026-11-14T00:00:00Z'
};

export const INITIAL_DAILY_ISLAMIC_CONTENT: DailyIslamicContent[] = [
  {
    id: 'dic-default-01',
    scheduled_date: '2026-11-14',
    status: 'published',
    is_active: true,
    hadith_arabic: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
    hadith_translation_en: 'The best among you are those who learn the Quran and teach it.',
    hadith_translation_hi: 'तुम में सबसे बेहतर वह व्यक्ति है जिसने क़ुरआन सीखा और दूसरों को सिखाया।',
    hadith_translation_ur: 'تم میں سب سے بہتر وہ شخص ہے جس نے قرآن سیکھا اور دوسروں کو سکھایا۔',
    hadith_source: 'Sahih al-Bukhari: 5027 | صحيح البخاري: ۵۰۲۷',
    reminder_title_en: 'Sincerity & Consistency in Sacred Knowledge',
    reminder_title_hi: 'इल्म-ए-दीन में इख़लास और निरंतरता',
    reminder_title_ur: 'طلبِ علم میں اخلاص اور مداومت',
    reminder_body_en:
      'Begin every day by renewing your intention solely for the pleasure of Allah. Daily engagement with the Book of Allah brings tranquility to the heart and barakah to the household.',
    reminder_body_hi:
      'हर दिन की शुरुआत केवल अल्लाह की रज़ा के लिए शुद्ध नीयत के साथ करें। क़ुरआन पाक से दैनिक जुड़ाव दिल को सुकून और घर में बरकत लाता है।',
    reminder_body_ur:
      'ہر روز اپنے دن کا آغاز اللہ تعالیٰ کی رضا کی خالص نیت کے ساتھ کریں۔ کلامِ الٰہی سے روزانہ کا تعلق قلب کو اطمینان اور گھر میں خیر و برکت عطا فرماتا ہے۔',
    quran_arabic: 'وَقُل رَّبِّ زِدْنِي عِلْمًا',
    quran_translation_en: 'And say, "My Lord, increase me in knowledge."',
    quran_translation_hi: 'और कहिए: ऐ मेरे रब! मेरे इल्म में इज़ाफ़ा फ़रमा।',
    quran_translation_ur: 'اور دعا کیجیے کہ اے میرے رب! میرے علم میں اضافہ فرما۔',
    quran_reference: 'Surah Taha 20:114 | سورة طه: ۱۱۴',
    dua_arabic: 'رَبِّ زِدْنِي عِلْمًا وَارْزُقْنِي فَهْمًا',
    dua_translation_en: 'O my Lord! Increase me in knowledge and grant me sound understanding.',
    dua_translation_hi: 'ऐ मेरे रब! मेरे इल्म में इज़ाफ़ा फ़रमा और मुझे सही समझ अता फ़रमा।',
    dua_translation_ur: 'اے میرے رب! میرے علم میں اضافہ فرما اور مجھے صحیح فہم عطا فرما۔',
    dua_reference: 'Derived from Surah Taha 20:114 | ماخوذ از سورة طه: ۱۱۴',
    created_by: 'Qari Muhammad Huzaifa Nawabi (President)',
    created_at: '2026-11-14T00:00:00Z'
  },
  {
    id: 'dic-default-02',
    scheduled_date: '2026-11-15',
    status: 'scheduled',
    is_active: true,
    hadith_arabic: 'إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى',
    hadith_translation_en: 'Actions are judged solely by intentions, and every person shall have what they intended.',
    hadith_translation_hi: 'निश्चय ही सभी कर्म नीयतों पर निर्भर हैं, और हर व्यक्ति को वही मिलेगा जिसकी उसने नीयत की।',
    hadith_translation_ur: 'اعمال کا دارومدار نیتوں پر ہے اور ہر شخص کے لیے وہی ہے جس کی اس نے نیت کی۔',
    hadith_source: 'Sahih al-Bukhari: 1, Sahih Muslim: 1907 | صحیح البخاری: ۱، صحیح مسلم: ۱۹۰۷',
    reminder_title_en: 'Guard Your Intention in Worship and Service',
    reminder_title_hi: 'इबादत और खिदमत में अपनी नीयत की हिफ़ाज़त करें',
    reminder_title_ur: 'عبادت و خدمتِ خلق میں نیت کی حفاظت',
    reminder_body_en:
      'Small acts of kindness, teaching, and charity carried out with a sincere heart carry immense weight in the sight of Allah.',
    reminder_body_hi:
      'सच्चे दिल से किया गया छोटा-सा नेक काम, तालीम और सदक़ा भी अल्लाह के नज़दीक बहुत बड़ा मक़ाम रखता है।',
    reminder_body_ur:
      'خالص نیت کے ساتھ انجام دیا جانے والا چھوٹا سا نیک عمل، تدریس اور صدقہ و خیرات بھی اللہ کے حضور عظیم قدر و منزلت رکھتا ہے۔',
    quran_arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    quran_translation_en: 'Our Lord, grant us good in this world and good in the Hereafter, and protect us from the torment of the Fire.',
    quran_translation_hi: 'ऐ हमारे रब! हमें दुनिया में भी भलाई अता फ़रमा और आख़िरत में भी भलाई अता फ़रमा, और हमें दोज़ख़ के अज़ाब से बचा।',
    quran_translation_ur: 'اے ہمارے رب! ہمیں دنیا میں بھی بھلائی عطا فرما اور آخرت میں بھی بھلائی عطا فرما اور ہمیں دوزخ کے عذاب سے محفوظ رکھ۔',
    quran_reference: 'Surah Al-Baqarah 2:201 | سورة البقرة: ۲۰۱',
    dua_arabic: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
    dua_translation_en: 'O Allah, help me to remember You, give thanks to You, and worship You in the best manner.',
    dua_translation_hi: 'ऐ अल्लाह! अपने ज़िक्र, अपने शुक्र और बेहतरीन इबादत की तौफ़ीक़ में मेरी मदद फ़रमा।',
    dua_translation_ur: 'اے اللہ! اپنے ذکر، اپنے شکر اور بہترین عبادت کی توفیق میں میری مدد فرما۔',
    dua_reference: 'Sunan Abi Dawud: 1522 | سنن أبي داود: ۱۵۲۲',
    created_by: 'Qari Muhammad Huzaifa Nawabi (President)',
    created_at: '2026-11-14T00:00:00Z'
  }
];



