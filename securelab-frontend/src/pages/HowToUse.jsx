import { useTranslation } from "react-i18next";
import {
  UserPlus, LogIn, Search, FileText, Download, BookOpen,
  ChevronRight, Play, Shield, Zap, CheckCircle,
} from "lucide-react";
import { Link } from "react-router-dom";

export default function HowToUse() {
  const { t, i18n } = useTranslation();
  const dir = i18n.language === "ar" ? "rtl" : "ltr";
  const isAr = dir === "rtl";

  const steps = [
    {
      num: t("step1Num"),
      titleKey: "step1Title",
      descKey: "step1Desc",
      actionKey: "step1Action",
      actionLink: "/register",
      icon: <UserPlus className="w-5 h-5" />,
      color: '#2563eb',
      glow: 'rgba(37,99,235,0.3)',
    },
    {
      num: t("step2Num"),
      titleKey: "step2Title",
      descKey: "step2Desc",
      actionKey: "step2Action",
      actionLink: "/login",
      icon: <LogIn className="w-5 h-5" />,
      color: '#7c3aed',
      glow: 'rgba(124,58,237,0.3)',
    },
    {
      num: t("step3Num"),
      titleKey: "step3Title",
      descKey: "step3Desc",
      actionKey: "step3Action",
      actionLink: "/scan",
      icon: <Search className="w-5 h-5" />,
      color: '#ea580c',
      glow: 'rgba(234,88,12,0.3)',
    },
    {
      num: t("step4Num"),
      titleKey: "step4Title",
      descKey: "step4Desc",
      actionKey: "step4Action",
      actionLink: null,
      icon: <FileText className="w-5 h-5" />,
      color: '#10b981',
      glow: 'rgba(16,185,129,0.3)',
    },
    {
      num: t("step5Num"),
      titleKey: "step5Title",
      descKey: "step5Desc",
      actionKey: "step5Action",
      actionLink: null,
      icon: <Download className="w-5 h-5" />,
      color: '#f43f5e',
      glow: 'rgba(244,63,94,0.3)',
    },
    {
      num: t("step6Num"),
      titleKey: "step6Title",
      descKey: "step6Desc",
      actionKey: "step6Action",
      actionLink: "/education",
      icon: <BookOpen className="w-5 h-5" />,
      color: '#0ea5e9',
      glow: 'rgba(14,165,233,0.3)',
    },
  ];

  const quickTips = [
    { icon: <Shield size={16} />, textKey: "tip1", color: '#60a5fa' },
    { icon: <Zap size={16} />, textKey: "tip2", color: '#fbbf24' },
    { icon: <CheckCircle size={16} />, textKey: "tip3", color: '#6ee7b7' },
  ];

  const cardStyle = {
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 16,
    transition: 'all 0.2s',
  };

  return (
    <div
      dir={dir}
      className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10"
      style={{ color: '#f1f5f9' }}
    >
      {/* رأس الصفحة */}
      <div className="text-center mb-12">
        <div
          className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 mx-auto"
          style={{ background: 'rgba(37,99,235,0.2)', border: '1px solid rgba(37,99,235,0.35)' }}
        >
          <BookOpen size={30} style={{ color: '#60a5fa' }} />
        </div>
        <h1 className="text-3xl md:text-4xl font-bold mb-3" style={{ color: '#f1f5f9' }}>
          {t("howToUseTitle")}
        </h1>
        <p className="max-w-2xl mx-auto" style={{ color: '#94a3b8' }}>
          {t("howToUseDesc")}
        </p>
      </div>

      {/* نصائح سريعة */}
      <div
        className="rounded-xl p-4 mb-10 flex flex-wrap gap-5 justify-center"
        style={{
          background: 'rgba(37,99,235,0.08)',
          border: '1px solid rgba(37,99,235,0.2)',
        }}
      >
        {quickTips.map((tip, i) => (
          <div key={i} className="flex items-center gap-2 text-sm" style={{ color: tip.color }}>
            {tip.icon}
            <span style={{ color: '#cbd5e1' }}>{t(tip.textKey)}</span>
          </div>
        ))}
      </div>

      {/* الخطوات */}
      <div className="space-y-6">
        {steps.map((step, index) => (
          <div key={index} className="relative flex gap-5 items-start">
            {/* الخط الرابط */}
            {index < steps.length - 1 && (
              <div
                className={`absolute ${isAr ? "right-6" : "left-6"} top-14 bottom-[-24px] w-px hidden md:block`}
                style={{ background: 'rgba(255,255,255,0.07)' }}
              />
            )}

            {/* رقم الخطوة */}
            <div
              className="flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg z-10"
              style={{
                background: `${step.color}22`,
                border: `2px solid ${step.color}55`,
                color: step.color,
                boxShadow: `0 0 18px ${step.glow}`,
              }}
            >
              {step.num}
            </div>

            {/* المحتوى */}
            <div
              className="flex-1 p-6 rounded-2xl"
              style={cardStyle}
              onMouseEnter={e => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.07)';
                e.currentTarget.style.borderColor = `${step.color}44`;
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.04)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)';
              }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                <h3
                  className="text-lg font-bold flex items-center gap-2"
                  style={{ color: '#f1f5f9' }}
                >
                  <span style={{ color: step.color }}>{step.icon}</span>
                  {t(step.titleKey)}
                </h3>
                <div
                  className="text-sm px-3 py-1 rounded-lg"
                  style={{
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  {step.actionLink ? (
                    <Link
                      to={step.actionLink}
                      className="flex items-center gap-1 font-semibold no-underline transition"
                      style={{ color: '#60a5fa', textDecoration: 'none' }}
                    >
                      <ChevronRight size={14} className={isAr ? "rotate-180" : ""} />
                      {t(step.actionKey)}
                    </Link>
                  ) : (
                    <span style={{ color: '#64748b' }}>{t(step.actionKey)}</span>
                  )}
                </div>
              </div>
              <p style={{ color: '#94a3b8' }}>{t(step.descKey)}</p>
            </div>
          </div>
        ))}
      </div>

      {/* الأسئلة الشائعة */}
      <div className="mt-16 rounded-2xl p-8" style={cardStyle}>
        <h3
          className="text-xl font-bold mb-6 text-center"
          style={{ color: '#f1f5f9' }}
        >
          {t("faqTitle")}
        </h3>
        <div className="space-y-5">
          {[
            { qKey: "faq1Q", aKey: "faq1A" },
            { qKey: "faq2Q", aKey: "faq2A" },
            { qKey: "faq3Q", aKey: "faq3A" },
          ].map((faq, i) => (
            <div
              key={i}
              className="pb-5"
              style={{
                borderBottom: i < 2 ? '1px solid rgba(255,255,255,0.06)' : 'none',
              }}
            >
              <p className="font-semibold mb-2" style={{ color: '#f1f5f9' }}>{t(faq.qKey)}</p>
              <p className="text-sm" style={{ color: '#94a3b8' }}>{t(faq.aKey)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* زر البدء */}
      <div className="mt-12 text-center">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 px-8 py-3 rounded-xl font-semibold shadow-lg transition"
          style={{
            background: '#2563eb',
            color: '#fff',
            textDecoration: 'none',
            boxShadow: '0 0 24px rgba(37,99,235,0.4)',
          }}
          onMouseEnter={e => e.currentTarget.style.background = '#1d4ed8'}
          onMouseLeave={e => e.currentTarget.style.background = '#2563eb'}
        >
          <Play size={18} /> {t("startNow")}
        </Link>
        <p className="text-sm mt-4" style={{ color: '#64748b' }}>
          {t("needHelp")}{" "}
          <Link
            to="/education"
            style={{ color: '#60a5fa', textDecoration: 'none' }}
            onMouseEnter={e => e.currentTarget.style.textDecoration = 'underline'}
            onMouseLeave={e => e.currentTarget.style.textDecoration = 'none'}
          >
            {t("visitEducation")}
          </Link>
        </p>
      </div>
    </div>
  );
}