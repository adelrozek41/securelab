import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Shield, Search, BookOpen, FileText, ArrowLeft, ArrowRight, Play, Zap, Users, Globe } from "lucide-react";
import { auth } from "../utils/firebase";

/* ─── مساعد: ستايل الكارد ─── */
const cardStyle = {
  background: 'rgba(255,255,255,0.04)',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 16,
  transition: 'all 0.2s',
};

export default function Home() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const dir  = i18n.language === "ar" ? "rtl" : "ltr";
  const isAr = i18n.language === "ar";

  const handleGetStarted = () => {
    auth.currentUser ? navigate("/scan") : navigate("/register");
  };

  const features = [
    { icon: <Search className="w-7 h-7" />, titleKey: "feature1Title", descKey: "feature1Desc", color: "#2563eb", bg: "rgba(37,99,235,0.15)" },
    { icon: <BookOpen className="w-7 h-7" />, titleKey: "feature2Title", descKey: "feature2Desc", color: "#10b981", bg: "rgba(16,185,129,0.15)" },
    { icon: <FileText className="w-7 h-7" />, titleKey: "feature3Title", descKey: "feature3Desc", color: "#a78bfa", bg: "rgba(167,139,250,0.15)" },
  ];

  const stats = [
    { icon: <Zap size={22} />, value: "500+", labelKey: "homeStatScans" },
    { icon: <Users size={22} />, value: "1K+",  labelKey: "homeStatUsers" },
    { icon: <Globe size={22} />, value: "50+",  labelKey: "homeStatCountries" },
  ];

  const whyItems = [
    { titleKey: "whyTitle1", descKey: "whyDesc1", icon: "🔐" },
    { titleKey: "whyTitle2", descKey: "whyDesc2", icon: "🎓" },
    { titleKey: "whyTitle3", descKey: "whyDesc3", icon: "⚡" },
    { titleKey: "whyTitle4", descKey: "whyDesc4", icon: "🌐" },
  ];

  return (
    <div dir={dir} style={{ minHeight: '100vh' }}>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden px-4 py-24 text-center">
        {/* Radial glow */}
        <div style={{ position:'absolute', inset:0, background:'radial-gradient(ellipse at 50% 40%, rgba(37,99,235,0.18) 0%, transparent 65%)', pointerEvents:'none' }} />

        <div className="relative z-10 mx-auto max-w-4xl">
          {/* Badge */}
          <div className="mb-7 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold"
            style={{ background:'rgba(37,99,235,0.15)', border:'1px solid rgba(37,99,235,0.35)', color:'#93c5fd' }}>
            <Shield size={15} />
            {t("appVersion") || "SecureLab v1.0"}
          </div>

          <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-tight" style={{ color:'#f1f5f9' }}>
            {t("homeTitle")}
          </h1>
          <p className="text-xl mb-10 max-w-2xl mx-auto leading-relaxed" style={{ color:'#94a3b8' }}>
            {t("homeSubtitle")}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={handleGetStarted}
              className="flex items-center justify-center gap-2 px-8 py-4 rounded-xl font-bold text-base transition-all"
              style={{ background:'#2563eb', color:'#fff', border:'none', boxShadow:'0 0 24px rgba(37,99,235,0.4)' }}
              onMouseEnter={e => e.currentTarget.style.background='#1d4ed8'}
              onMouseLeave={e => e.currentTarget.style.background='#2563eb'}
            >
              {t("getStarted")} {isAr ? <ArrowLeft size={18}/> : <ArrowRight size={18}/>}
            </button>
            <Link to="/how-to-use"
              className="flex items-center justify-center gap-2 px-8 py-4 rounded-xl font-semibold text-base transition-all"
              style={{ background:'rgba(255,255,255,0.07)', color:'#f1f5f9', border:'1px solid rgba(255,255,255,0.15)', textDecoration:'none' }}
              onMouseEnter={e => e.currentTarget.style.background='rgba(255,255,255,0.12)'}
              onMouseLeave={e => e.currentTarget.style.background='rgba(255,255,255,0.07)'}
            >
              {t("learnMore")} <Play size={16}/>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Stats ── */}
      <section className="py-10 px-4" style={{ borderTop:'1px solid rgba(255,255,255,0.06)', borderBottom:'1px solid rgba(255,255,255,0.06)', background:'rgba(0,0,0,0.2)' }}>
        <div className="max-w-3xl mx-auto grid grid-cols-3 gap-6">
          {stats.map((stat, i) => (
            <div key={i} className="text-center">
              <div className="flex justify-center mb-2" style={{ color:'#60a5fa' }}>{stat.icon}</div>
              <p className="text-2xl font-bold" style={{ color:'#f1f5f9' }}>{stat.value}</p>
              <p className="text-sm" style={{ color:'#64748b' }}>{t(stat.labelKey)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ── */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12" style={{ color:'#f1f5f9' }}>
            {t("featuresTitle")}
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div key={i} className="p-7 rounded-2xl group cursor-default transition-all"
                style={cardStyle}
                onMouseEnter={e => { e.currentTarget.style.background='rgba(255,255,255,0.07)'; e.currentTarget.style.borderColor='rgba(37,99,235,0.3)'; }}
                onMouseLeave={e => { e.currentTarget.style.background='rgba(255,255,255,0.04)'; e.currentTarget.style.borderColor='rgba(255,255,255,0.08)'; }}
              >
                <div className="w-13 h-13 rounded-xl flex items-center justify-center mb-5" style={{ background:f.bg, color:f.color, width:52, height:52 }}>
                  {f.icon}
                </div>
                <h3 className="text-lg font-bold mb-3" style={{ color:'#f1f5f9' }}>{t(f.titleKey)}</h3>
                <p className="text-sm leading-relaxed" style={{ color:'#94a3b8' }}>{t(f.descKey)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Why SecureLab ── */}
      <section className="py-20 px-4" style={{ background:'rgba(0,0,0,0.15)' }}>
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-3" style={{ color:'#f1f5f9' }}>{t("whySecureLab")}</h2>
            <p className="max-w-2xl mx-auto" style={{ color:'#94a3b8' }}>{t("whySecureLabDesc")}</p>
          </div>
          <div className="grid md:grid-cols-2 gap-5">
            {whyItems.map((item, i) => (
              <div key={i} className="flex items-start gap-4 p-5 rounded-xl transition-all"
                style={cardStyle}
                onMouseEnter={e => { e.currentTarget.style.background='rgba(255,255,255,0.07)'; e.currentTarget.style.borderColor='rgba(37,99,235,0.25)'; }}
                onMouseLeave={e => { e.currentTarget.style.background='rgba(255,255,255,0.04)'; e.currentTarget.style.borderColor='rgba(255,255,255,0.08)'; }}
              >
                <span className="text-2xl">{item.icon}</span>
                <div>
                  <h3 className="font-bold mb-1" style={{ color:'#f1f5f9' }}>{t(item.titleKey)}</h3>
                  <p className="text-sm" style={{ color:'#94a3b8' }}>{t(item.descKey)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto rounded-3xl p-10 text-center relative overflow-hidden"
          style={{ background:'linear-gradient(135deg,#1e3a8a 0%,#1d4ed8 50%,#2563eb 100%)', border:'1px solid rgba(37,99,235,0.4)' }}>
          {/* glow */}
          <div style={{ position:'absolute', inset:0, background:'radial-gradient(ellipse at 50% 0%, rgba(96,165,250,0.2), transparent 60%)', pointerEvents:'none' }}/>
          <div className="relative z-10">
            <h2 className="text-3xl font-bold mb-4" style={{ color:'#fff' }}>{t("staySafe")}</h2>
            <p className="mb-8 max-w-2xl mx-auto" style={{ color:'rgba(255,255,255,0.8)' }}>{t("eduDesc")}</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button onClick={() => auth.currentUser ? navigate("/scan") : navigate("/login")}
                className="px-8 py-3 rounded-xl font-semibold transition"
                style={{ background:'#fff', color:'#1d4ed8', border:'none' }}
                onMouseEnter={e => e.currentTarget.style.background='#e0e7ff'}
                onMouseLeave={e => e.currentTarget.style.background='#fff'}
              >
                {t("login")}
              </button>
              <Link to="/education"
                className="px-8 py-3 rounded-xl font-semibold transition"
                style={{ background:'rgba(0,0,0,0.2)', color:'#fff', border:'1px solid rgba(255,255,255,0.25)', textDecoration:'none' }}
                onMouseEnter={e => e.currentTarget.style.background='rgba(0,0,0,0.35)'}
                onMouseLeave={e => e.currentTarget.style.background='rgba(0,0,0,0.2)'}
              >
                {t("education")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer links */}
      <footer className="py-8 px-4 text-center text-sm" style={{ borderTop:'1px solid rgba(255,255,255,0.07)', color:'#475569' }}>
        <div className="flex justify-center gap-6 mb-4">
          {[{to:"/education",label:t("education")},{to:"/how-to-use",label:t("howToUse")},{to:"/login",label:t("login")}].map((l,i)=>(
            <Link key={i} to={l.to} style={{ color:'#475569', textDecoration:'none', transition:'color 0.15s' }}
              onMouseEnter={e=>e.currentTarget.style.color='#60a5fa'}
              onMouseLeave={e=>e.currentTarget.style.color='#475569'}
            >{l.label}</Link>
          ))}
        </div>
        <p>© {new Date().getFullYear()} {t("appName")}. {t("footerRights")}</p>
      </footer>
    </div>
  );
}