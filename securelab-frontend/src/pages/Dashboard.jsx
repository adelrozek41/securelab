import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { getMyProfile } from "../utils/api";
import {
  Search, BookOpen, ShieldCheck, History, ArrowRight,
  Activity, Calendar, Shield, AlertCircle,
} from "lucide-react";

export default function Dashboard() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === "ar";

  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const response = await getMyProfile(t);
        let data = null;
        if (response?.success && response?.data) {
          data = response.data;
        } else if (response?.uid || response?.email) {
          data = response;
        }
        if (data) {
          setUserData(data);
          setError("");
        } else {
          setError(t("errorFetchingData"));
        }
      } catch (err) {
        console.error("Failed to fetch user data:", err);
        if (err?.network || err?.message?.includes("Failed to fetch")) {
          setError(t("backendOffline"));
        } else if (err?.status === 401) {
          setError(t("errorUnauthorized"));
        } else {
          setError(err?.message || t("errorFetchingData"));
        }
      } finally {
        setLoading(false);
      }
    };
    fetchUserData();
  }, [t]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div
          className="animate-spin rounded-full h-12 w-12 border-b-2"
          style={{ borderColor: '#2563eb' }}
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div
          className="p-4 rounded-xl flex items-start gap-3"
          style={{
            background: 'rgba(220,38,38,0.12)',
            border: '1px solid rgba(220,38,38,0.25)',
            color: '#fca5a5',
          }}
        >
          <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">{error}</p>
            {error.includes("localhost:8000") && (
              <p className="text-sm mt-1">
                {isAr ? "تأكد من تشغيل: " : "Make sure to run: "}
                <code
                  className="px-1 rounded"
                  style={{ background: 'rgba(220,38,38,0.2)' }}
                >
                  uvicorn app.main:app --reload
                </code>
              </p>
            )}
          </div>
        </div>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 text-sm transition"
          style={{ color: '#60a5fa' }}
        >
          {t("retry") || "إعادة المحاولة"}
        </button>
      </div>
    );
  }

  const cards = [
    {
      title: t("scanner"),
      desc: t("feature1Desc"),
      icon: <Search className="w-7 h-7" />,
      link: "/scan",
      color: '#2563eb',
      bg: 'rgba(37,99,235,0.15)',
    },
    {
      title: t("education"),
      desc: t("feature2Desc"),
      icon: <BookOpen className="w-7 h-7" />,
      link: "/education",
      color: '#10b981',
      bg: 'rgba(16,185,129,0.15)',
    },
    ...(userData?.role === 'admin' ? [{
      title: t("adminPanel"),
      desc: t("adminPanelDesc"),
      icon: <ShieldCheck className="w-7 h-7" />,
      link: "/admin",
      color: '#7c3aed',
      bg: 'rgba(124,58,237,0.15)',
    }] : []),
  ];

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return isAr
      ? date.toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' })
      : date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const cardStyle = {
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 16,
    transition: 'all 0.2s',
  };

  return (
    <div
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
      dir={isAr ? "rtl" : "ltr"}
      style={{ color: '#f1f5f9' }}
    >
      {/* بطاقة الترحيب */}
      <div
        className="rounded-2xl p-8 mb-8 flex flex-col md:flex-row justify-between items-center gap-6"
        style={cardStyle}
      >
        <div className={`${isAr ? "text-right" : "text-left"} text-center md:text-start`}>
          <h1 className="text-3xl font-bold mb-2" style={{ color: '#f1f5f9' }}>
            {t("welcome")},{" "}
            <span style={{ color: '#60a5fa' }}>{userData?.name || t("user")}</span> 👋
          </h1>
          <p style={{ color: '#94a3b8' }}>{t("dashboardDesc")}</p>
        </div>

        {/* إحصائيات سريعة */}
        <div className="flex gap-4 flex-wrap justify-center">
          <QuickStat
            value={userData?.scan_count || userData?.scanCount || 0}
            label={t("totalScans")}
            accent="#2563eb"
          />
          <QuickStat
            value={userData?.total_vulnerabilities || userData?.totalVulnerabilities || 0}
            label={t("vulnerabilitiesFound")}
            accent="#10b981"
          />
          <QuickStat
            value={userData?.role === 'admin' ? t("admin") : t("user")}
            label={t("currentRole")}
            accent="#7c3aed"
          />
        </div>
      </div>

      {/* البطاقات الرئيسية */}
      <div className="grid md:grid-cols-3 gap-5 mb-10">
        {cards.map((card, idx) => (
          <Link
            key={idx}
            to={card.link}
            className="group block rounded-2xl p-6 no-underline"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 16,
              transition: 'all 0.2s',
              textDecoration: 'none',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.07)';
              e.currentTarget.style.borderColor = `${card.color}55`;
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.04)';
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)';
            }}
          >
            <div className="flex justify-between items-start mb-5">
              <div
                className="p-3 rounded-xl"
                style={{ background: card.bg, color: card.color }}
              >
                {card.icon}
              </div>
              <ArrowRight size={18} style={{ color: '#64748b' }} />
            </div>
            <h3 className="text-xl font-bold mb-2" style={{ color: '#f1f5f9' }}>{card.title}</h3>
            <p className="text-sm" style={{ color: '#94a3b8' }}>{card.desc}</p>
          </Link>
        ))}
      </div>

      {/* قسم "هل تعلم؟" */}
      <div
        className="rounded-2xl p-8 text-white shadow-lg relative overflow-hidden mb-8"
        style={{
          background: 'linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 50%, #2563eb 100%)',
          border: '1px solid rgba(37,99,235,0.4)',
        }}
      >
        <div
          style={{
            position: 'absolute', inset: 0,
            background: 'radial-gradient(ellipse at 50% 0%, rgba(96,165,250,0.2), transparent 60%)',
            pointerEvents: 'none',
          }}
        />
        <div className="relative z-10">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <History size={24} /> {t("didYouKnow")}
          </h2>
          <p className="mb-6 max-w-2xl leading-relaxed" style={{ color: 'rgba(255,255,255,0.85)' }}>
            {t("securityTip")}
          </p>
          <Link
            to="/how-to-use"
            className="inline-block px-6 py-2 rounded-lg font-semibold transition"
            style={{ background: '#fff', color: '#1d4ed8', textDecoration: 'none' }}
            onMouseEnter={e => e.currentTarget.style.background = '#e0e7ff'}
            onMouseLeave={e => e.currentTarget.style.background = '#fff'}
          >
            {t("readGuide")}
          </Link>
        </div>
        <ShieldCheck
          className={`absolute ${isAr ? '-bottom-10 -left-10' : '-bottom-10 -right-10'} w-52 h-52 opacity-10 rotate-12`}
        />
      </div>

      {/* معلومات الحساب */}
      <div className="rounded-2xl p-6" style={cardStyle}>
        <h3
          className="text-lg font-bold mb-4 flex items-center gap-2"
          style={{ color: '#f1f5f9' }}
        >
          <Calendar style={{ color: '#60a5fa' }} size={20} />
          {t("accountInfo")}
        </h3>
        <div className={`grid sm:grid-cols-2 gap-4 text-sm ${isAr ? "text-right" : "text-left"}`}>
          {[
            { label: t("email"), value: userData?.email },
            { label: t("role"), value: t(userData?.role || "user") },
            { label: t("memberSince"), value: formatDate(userData?.created_at || userData?.createdAt) },
            { label: t("preferences"), value: userData?.preferences?.language?.toUpperCase() || "AR" },
          ].map((row, i) => (
            <div
              key={i}
              className="flex justify-between py-2"
              style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
            >
              <span style={{ color: '#64748b' }}>{row.label}:</span>
              <span className="font-medium" style={{ color: '#f1f5f9' }}>{row.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function QuickStat({ value, label, accent }) {
  return (
    <div
      className="text-center px-6 py-3 rounded-xl"
      style={{
        background: 'rgba(255,255,255,0.05)',
        border: `1px solid ${accent}33`,
      }}
    >
      <span className="block text-2xl font-bold" style={{ color: accent === '#2563eb' ? '#60a5fa' : accent === '#10b981' ? '#6ee7b7' : '#c4b5fd' }}>
        {value}
      </span>
      <span className="text-xs" style={{ color: '#64748b' }}>{label}</span>
    </div>
  );
}