import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';

export default function LanguageToggle() {
  const { i18n, t } = useTranslation();
  
  const toggleLanguage = () => {
    const newLang = i18n.language === 'ar' ? 'en' : 'ar';
    i18n.changeLanguage(newLang);
    document.documentElement.dir = newLang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = newLang;
  };

  // نستخدم مفتاح 'toggleLang' من ملف الترجمة لعرض اسم اللغة الأخرى
  const nextLangLabel = t('toggleLang'); 

  return (
    <button
      onClick={toggleLanguage}
      className="border-primary-200 flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm font-medium text-primary-700 shadow-sm transition-all hover:bg-primary-50"
      aria-label="Toggle Language"
    >
      <Globe size={16} />
      <span>{nextLangLabel}</span>
    </button>
  );
}