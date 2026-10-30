// ====================================================================
// JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
// Institutional Homepage
// ====================================================================

import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { 
  BookOpen, 
  Award, 
  Users, 
  Sparkles, 
  ArrowLeft, 
  ArrowRight, 
  ShieldCheck, 
  GraduationCap, 
  CheckCircle2, 
  Building2, 
  FileCheck2 
} from 'lucide-react';

export const HomePage: React.FC = () => {
  const { t, language } = useLanguage();
  const { role } = useAuth();

  const ArrowIcon = language === 'ur' ? ArrowLeft : ArrowRight;

  const courses = [
    {
      id: 'deeniyat',
      titleUr: 'دینیات کورس (۵ سالہ)',
      titleEn: 'Deeniyat Course (5 Years)',
      durationUr: '۵ سال',
      durationEn: '5 Years',
      descUr: 'اسلامی عقائد، احادیث، فقہ اور ابتدائی عربی کی جامع پانچ سالہ تعلیم۔',
      descEn: 'Foundational 5-year curriculum in Islamic theology, Fiqh, and Arabic.',
      icon: BookOpen,
      badgeUr: 'کیمپس و آن لائن',
      badgeEn: 'Campus & Online',
    },
    {
      id: 'alima',
      titleUr: 'عالمہ کورس (۵ سالہ)',
      titleEn: 'Alima Course (5 Years)',
      durationUr: '۵ سال',
      durationEn: '5 Years',
      descUr: 'شعبہ طالبات کے لیے تفسیر، حدیث، اصولِ فقہ اور عربی ادب کا اعلیٰ نصاب۔',
      descEn: 'Dedicated female higher Islamic curriculum covering Tafseer, Hadith, and Fiqh.',
      icon: GraduationCap,
      badgeUr: 'خصوصی شعبہ طالبات',
      badgeEn: 'Dedicated Alima Dept',
    },
    {
      id: 'nazra',
      titleUr: 'ناظرہ قرآن کریم (۱ سالہ)',
      titleEn: 'Nazra-ul-Quran (1 Year)',
      durationUr: '۱ سال',
      durationEn: '1 Year',
      descUr: 'مخارج اور تجوید کے مستند اصولوں کے ساتھ قرآن مجید کی درست قراءت۔',
      descEn: 'Quranic recitation phonetics with foundational Tajweed articulation.',
      icon: BookOpen,
      badgeUr: 'بنیادی شعبہ',
      badgeEn: 'Foundational',
    },
    {
      id: 'hifz',
      titleUr: 'حفظ القرآن الکریم (۳ سالہ)',
      titleEn: 'Hifz-ul-Quran (3 Years)',
      durationUr: '۳ سال',
      durationEn: '3 Years',
      descUr: 'کامل حفظ کلام پاک مع دورہ و حسن قراءت اور شبینہ مشق۔',
      descEn: 'Full Holy Quran memorization with rigorous retention routines.',
      icon: Award,
      badgeUr: 'شعبہ تحفیظ',
      badgeEn: 'Tahfeez Dept',
    },
    {
      id: 'tajweed',
      titleUr: 'تجوید و قراءت (۱ سالہ)',
      titleEn: 'Tajweed & Qiraat (1 Year)',
      durationUr: '۱ سال',
      durationEn: '1 Year',
      descUr: 'قواعد تجوید اور سبعہ عشرہ قراءات کی خصوصی مہارت۔',
      descEn: 'Advanced phonetics and classical modes of recitation.',
      icon: Sparkles,
      badgeUr: 'تخصص قراءت',
      badgeEn: 'Specialized',
    },
    {
      id: 'urdu',
      titleUr: 'اردو کورس (۶ ماہ)',
      titleEn: 'Urdu Course (6 Months)',
      durationUr: '۶ ماہ',
      durationEn: '6 Months',
      descUr: 'اردو زبان کی تدریس، خوش خطی، اور بنیادی نگارشات۔',
      descEn: 'Urdu literacy, orthography, and classical prose expression.',
      icon: BookOpen,
      badgeUr: 'زبان و ادب',
      badgeEn: 'Language Dept',
    },
    {
      id: 'arabic',
      titleUr: 'عربی زبان و ادب (۱ سالہ)',
      titleEn: 'Arabic Language (1 Year)',
      durationUr: '۱ سال',
      durationEn: '1 Year',
      descUr: 'صرف و نحو اور فصیح عربی بول چال و تحریر کی عملی تربیت۔',
      descEn: 'Classical Arabic grammar, conversation, and literary comprehension.',
      icon: BookOpen,
      badgeUr: 'لغۃ القرآن',
      badgeEn: 'Language Dept',
    },
    {
      id: 'english',
      titleUr: 'انگریزی زبان (۱ سالہ)',
      titleEn: 'English Language (1 Year)',
      durationUr: '۱ سال',
      durationEn: '1 Year',
      descUr: 'علماء اور طلبہ کے لیے عملی انگریزی ابلاغ و تحریری مہارتیں۔',
      descEn: 'Functional communication and writing skills for Islamic scholars.',
      icon: BookOpen,
      badgeUr: 'جدید ابلاغ',
      badgeEn: 'Communication',
    },
  ];

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-950 text-white overflow-hidden py-20 px-4 sm:px-6 lg:px-8 border-b border-amber-500/30">
        <div className="absolute inset-0 bg-[radial-gradient(#d97706_1px,transparent_1px)] [background-size:24px_24px] opacity-10" />
        
        <div className="max-w-7xl mx-auto relative z-10 text-center space-y-6">
          {/* Emblem & Motto */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold backdrop-blur-sm">
            <Sparkles className="w-4 h-4" />
            <span className="font-arabic text-sm">العِلْمُ نُورٌ يَقْذِفُهُ اللهُ فِي قَلْبِ مَنْ يَشَاءُ</span>
          </div>

          <div className="space-y-3">
            <h1 className="font-urdu text-4xl sm:text-5xl lg:text-6xl font-black text-amber-300 drop-shadow-sm tracking-tight leading-tight">
              جامعہ حسّان بن ثابتؓ
            </h1>
            <p className="text-xl sm:text-2xl font-bold tracking-widest text-emerald-100 uppercase">
              JAMIYA HASSAN BIN SABIT
            </p>
            <p className="text-sm font-semibold text-amber-200 tracking-wider">
              Knowledge • Character • Service
            </p>
          </div>

          <p className="max-w-3xl mx-auto text-base sm:text-lg text-emerald-100/90 font-urdu leading-relaxed pt-2">
            قرآن و سنت کی مستند تعلیم، تزکیۂ نفس، اور خدمتِ خلق کا ایک عظیم الشان اسلامی تعلیمی ادارہ۔
            ۵,۰۰۰ طلبہ اور ۲,۰۰۰ اساتذہ کی باقاعدہ صلاحیت کے ساتھ کیمپس اور عالمی آن لائن نظامِ تعلیم۔
          </p>

          {/* Quick CTA Buttons */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/books"
              className="bg-amber-500 hover:bg-amber-600 text-emerald-950 font-bold text-sm px-7 py-3.5 rounded-2xl flex items-center gap-2.5 transition-all shadow-xl hover:shadow-amber-500/30 group"
            >
              <BookOpen className="w-5 h-5" />
              <span>{t('کتب و نصاب کا مطالعہ کریں', 'Explore Books & Syllabus')}</span>
              <ArrowIcon className="w-4 h-4 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" />
            </Link>

            <Link
              to="/portal/books-management"
              className="bg-white/10 hover:bg-white/20 text-white font-semibold text-sm px-6 py-3.5 rounded-2xl flex items-center gap-2 transition-all border border-white/20 backdrop-blur-sm"
            >
              <FileCheck2 className="w-5 h-5 text-amber-400" />
              <span>{t('نظامتِ کتب و منظوری پینل', 'Books Directorate & Approvals')}</span>
            </Link>
          </div>

          {/* Institutional KPI Badges */}
          <div className="pt-8 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-4xl mx-auto">
            {[
              { valUr: '۵,۰۰۰', valEn: '5,000', labelUr: 'طلبہ کی باضابطہ گنجائش', labelEn: 'Students Capacity' },
              { valUr: '۲,۰۰۰', valEn: '2,000', labelUr: 'اساتذہ کی باضابطہ گنجائش', labelEn: 'Teachers Capacity' },
              { valUr: '۸', valEn: '8', labelUr: 'باضابطہ تعلیمی کورسز', labelEn: 'Core Academic Programs' },
              { valUr: '۱۰۰٪', valEn: '100%', labelUr: 'کلاؤڈ سیکیورٹی و ڈیٹا تحفّظ', labelEn: 'Supabase RLS Persistence' },
            ].map((kpi, idx) => (
              <div key={idx} className="bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-sm">
                <div className="text-2xl sm:text-3xl font-extrabold text-amber-400 font-sans">{language === 'ur' ? kpi.valUr : kpi.valEn}</div>
                <div className="text-xs text-emerald-200 font-urdu mt-1">{t(kpi.labelUr, kpi.labelEn)}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Values Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-2 mb-10">
          <span className="text-xs font-bold text-emerald-800 uppercase tracking-widest bg-emerald-100 px-3 py-1 rounded-full">
            {t('ہمارا مشن و وژن', 'Mission & Vision')}
          </span>
          <h2 className="font-urdu text-3xl font-bold text-emerald-950">
            {t('ادارے کی چار بنیادی اقدار (Core Values)', 'Four Institutional Core Values')}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              titleUr: 'عِلْم (ILM)',
              titleEn: 'Knowledge',
              descUr: 'قرآن و سنت اور سلف صالحین کے فہم کے مطابق نافع و مستند علم کی اشاعت۔',
              descEn: 'Authentic knowledge anchored in Quran, Sunnah, and classical scholarship.',
              icon: BookOpen,
              color: 'from-emerald-800 to-emerald-950',
            },
            {
              titleUr: 'تَرْبِیَت (TARBIYA)',
              titleEn: 'Character & Spiritual Growth',
              descUr: 'تزکیۂ نفس، تقویٰ اور سنتِ نبوی پر استقامت کی عملی تربیت۔',
              descEn: 'Holistic moral refinement, Taqwa, and spiritual steadfastness.',
              icon: Award,
              color: 'from-amber-700 to-amber-900',
            },
            {
              titleUr: 'اَخْلَاق (AKHLAQ)',
              titleEn: 'Ethics & Nobility',
              descUr: 'حسنِ سلوک، دیانت داری، عاجزی اور اسلامی آدابِ زندگی کا مظاہرہ۔',
              descEn: 'Exemplary ethics, humility, integrity, and gracious conduct.',
              icon: Sparkles,
              color: 'from-emerald-900 to-emerald-950',
            },
            {
              titleUr: 'خِدْمَت (KHIDMAT)',
              titleEn: 'Selfless Community Service',
              descUr: 'امت اور انسانیت کی بلا تفریق بے لوث خدمت اور خیر خواہی۔',
              descEn: 'Compassionate service and benevolent community uplift.',
              icon: Building2,
              color: 'from-amber-600 to-amber-800',
            },
          ].map((val, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition-all group"
            >
              <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${val.color} text-white flex items-center justify-center mb-4 shadow-sm`}>
                <val.icon className="w-6 h-6" />
              </div>
              <h3 className="font-urdu text-xl font-bold text-emerald-950 mb-1">
                {val.titleUr}
              </h3>
              <p className="text-xs font-semibold text-slate-500 mb-2 font-sans">{val.titleEn}</p>
              <p className="text-xs text-slate-600 leading-relaxed font-urdu">
                {t(val.descUr, val.descEn)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Academic Courses Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-bold text-amber-700 uppercase tracking-widest bg-amber-100 px-3 py-1 rounded-full">
              {t('نظامِ تعلیم و نصاب', 'Curriculum & Programs')}
            </span>
            <h2 className="font-urdu text-3xl font-bold text-emerald-950 mt-2">
              {t('منظور شدہ تعلیمی کورسز و درجات', 'Approved Academic Programs')}
            </h2>
          </div>
          <Link
            to="/books"
            className="text-xs font-bold text-emerald-800 hover:text-emerald-900 flex items-center gap-1.5 self-start"
          >
            <span>{t('تمام کتب و نصاب دیکھیں', 'View All Curriculum Books')}</span>
            <ArrowIcon className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {courses.map(course => (
            <div
              key={course.id}
              className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hover:border-emerald-300 transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-800 px-2.5 py-0.5 rounded-full">
                    {t(course.badgeUr, course.badgeEn)}
                  </span>
                  <span className="text-xs font-bold text-amber-600 font-sans">
                    {t(course.durationUr, course.durationEn)}
                  </span>
                </div>

                <h3 className="font-urdu text-xl font-bold text-emerald-950 group-hover:text-emerald-800 transition-colors mb-1">
                  {course.titleUr}
                </h3>
                <p className="text-xs font-medium text-slate-500 mb-3 font-sans">
                  {course.titleEn}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed font-urdu mb-4">
                  {t(course.descUr, course.descEn)}
                </p>
              </div>

              <Link
                to={`/books?course=${course.id}`}
                className="pt-3 border-t border-slate-100 text-xs font-semibold text-emerald-800 hover:text-emerald-950 flex items-center justify-between"
              >
                <span>{t('کتب و نصابی مواد', 'Books & Syllabus')}</span>
                <ArrowIcon className="w-3.5 h-3.5 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Dual Authority Books System Feature Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-emerald-900 to-emerald-950 text-white rounded-3xl p-8 shadow-xl flex flex-col lg:flex-row items-center justify-between gap-8 border border-amber-500/20">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/20 text-amber-300 rounded-full text-xs font-semibold">
              <ShieldCheck className="w-4 h-4" />
              <span>{t('خصوصی فیچر: دو رخی منظوری کا نظام', 'Featured: Dual-Authority Approval Engine')}</span>
            </div>
            <h3 className="font-urdu text-2xl sm:text-3xl font-bold text-amber-200">
              {t('اساتذہ کی تجاویز برائے کتب و صدارتی توثیق', 'Teacher Book Requests with Presidential & Directorate Approval')}
            </h3>
            <p className="text-xs sm:text-sm text-emerald-100/90 font-urdu leading-relaxed">
              {t(
                'کیمپس اور آن لائن کے اساتذہ اپنی تفویض کردہ جماعتوں کے لیے نصابی کتب کے اندراج یا تبدیلی کی تجاویز جمع کراتے ہیں، جس پر صدر محترم یا ناظم تعلیمات یکساں طور پر جائزہ لے کر منظوری یا رد کرتے ہیں۔',
                'Faculty submit book additions or updates for assigned cohorts. Changes require authorization from either the President or Nazim-e-Taleemaat before publishing.'
              )}
            </p>
          </div>

          <Link
            to="/portal/books-management"
            className="bg-amber-500 hover:bg-amber-600 text-emerald-950 font-bold text-xs px-6 py-3.5 rounded-2xl flex items-center gap-2 transition-all shadow-md flex-shrink-0"
          >
            <FileCheck2 className="w-4 h-4" />
            <span>{t('منظوری پینل کھولیں', 'Open Books Approval Panel')}</span>
          </Link>
        </div>
      </section>
    </div>
  );
};

