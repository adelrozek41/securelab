import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Shield, AlertTriangle, Code, Lock, Eye, Database,
  ChevronDown, ChevronUp, BookOpen, Target, Lightbulb,
  CheckCircle, XCircle, ArrowRight, Zap, Globe, Server, Star,
  Wifi, Smartphone, HardDrive, AppWindow, Bug, ShieldAlert, Mail,
} from "lucide-react";

/* ── Hero Banner ── */
function HeroBanner({ t, isAr }) {
  return (
    <div
      className="relative mb-10 overflow-hidden rounded-2xl"
      style={{
        background: "linear-gradient(135deg, #0a1628 0%, #0d1f3c 40%, #102a4c 70%, #1a1040 100%)",
        direction: isAr ? "rtl" : "ltr",
        border: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      <div style={{
        position: "absolute", inset: 0,
        background: isAr
          ? "radial-gradient(ellipse at 30% 50%, rgba(37,99,235,0.18) 0%, transparent 60%)"
          : "radial-gradient(ellipse at 70% 50%, rgba(37,99,235,0.18) 0%, transparent 60%)",
        pointerEvents: "none",
      }} />

      <div className="relative z-10 grid grid-cols-1 gap-8 p-8 lg:grid-cols-2 lg:p-12">
        <div className="flex flex-col justify-center">
          <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold"
            style={{ background: "rgba(37,99,235,0.2)", border: "1px solid rgba(37,99,235,0.4)", color: "#93c5fd" }}>
            <Shield size={14} style={{ color: "#60a5fa" }} />
            {t("heroBadge")}
          </div>
          <h1 className="mb-4 text-3xl font-bold leading-tight lg:text-4xl" style={{ color: "#fff" }}>
            {t("heroTitle1")}<br />
            <span style={{ color: "#60a5fa" }}>{t("heroTitle2")}</span>
          </h1>
          <p className="mb-6 text-sm leading-relaxed" style={{ color: "#94a3b8" }}>{t("heroDesc")}</p>
          <div className="mb-8 flex flex-col gap-3">
            {["heroFeature1", "heroFeature2", "heroFeature3"].map((key, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="h-2 w-2 flex-shrink-0 rounded-full" style={{ background: "#3b82f6" }} />
                <span className="text-sm" style={{ color: "#cbd5e1" }}>{t(key)}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              className="flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition-all"
              style={{ background: "#2563eb", color: "#fff", border: "none", cursor: 'pointer', boxShadow: '0 0 20px rgba(37,99,235,0.35)' }}
              onClick={() => document.getElementById("edu-tabs")?.scrollIntoView({ behavior: "smooth" })}
              onMouseEnter={e => e.currentTarget.style.background = '#1d4ed8'}
              onMouseLeave={e => e.currentTarget.style.background = '#2563eb'}
            >
              {t("heroCta")} <ArrowRight size={16} />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {[
            { icon: <Eye size={16} className="text-blue-400" />, titleKey: "heroCard1Title", itemKeys: ["heroCard1Item1", "heroCard1Item2", "heroCard1Item3"] },
            { icon: <Star size={16} className="text-yellow-400" />, titleKey: "heroCard2Title", itemKeys: ["heroCard2Item1", "heroCard2Item2", "heroCard2Item3"] },
          ].map((card, ci) => (
            <div key={ci} className="rounded-xl p-4"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
              <div className="mb-3 flex items-center gap-2">
                {card.icon}
                <span className="text-sm font-bold" style={{ color: "#fff" }}>{t(card.titleKey)}</span>
              </div>
              <div className="flex flex-col gap-2">
                {card.itemKeys.map((key, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 flex-shrink-0 rounded-full" style={{ background: "#3b82f6" }} />
                    <span className="text-xs" style={{ color: "#94a3b8" }}>{t(key)}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <div className="grid grid-cols-3 gap-3">
            {[{ num: "10+", labelKey: "heroStat1" }, { num: "6", labelKey: "heroStat2" }, { num: "3", labelKey: "heroStat3" }].map((stat, i) => (
              <div key={i} className="rounded-xl p-3 text-center"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
                <div className="text-2xl font-bold" style={{ color: "#60a5fa" }}>{stat.num}</div>
                <div className="mt-1 text-xs" style={{ color: "#64748b" }}>{t(stat.labelKey)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── What Is Cybersecurity Tab ── */
function WhatIsCyberTab({ t }) {
  const cardStyle = {
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 16,
  };

  const coverItems = [
    { icon: <HardDrive size={22} style={{ color: '#60a5fa' }} />, titleKey: "whatIsCyberCover1Title", descKey: "whatIsCyberCover1Desc", accent: '#3b82f6' },
    { icon: <Wifi size={22} style={{ color: '#6ee7b7' }} />,      titleKey: "whatIsCyberCover2Title", descKey: "whatIsCyberCover2Desc", accent: '#10b981' },
    { icon: <Database size={22} style={{ color: '#c4b5fd' }} />,  titleKey: "whatIsCyberCover3Title", descKey: "whatIsCyberCover3Desc", accent: '#8b5cf6' },
    { icon: <AppWindow size={22} style={{ color: '#fb923c' }} />, titleKey: "whatIsCyberCover4Title", descKey: "whatIsCyberCover4Desc", accent: '#f97316' },
  ];

  const threats = [
    { icon: <Bug size={20} style={{ color: '#f87171' }} />,       titleKey: "whatIsCyberThreat1Title", descKey: "whatIsCyberThreat1Desc", accent: '#ef4444', bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.2)' },
    { icon: <ShieldAlert size={20} style={{ color: '#fb923c' }} />, titleKey: "whatIsCyberThreat2Title", descKey: "whatIsCyberThreat2Desc", accent: '#f97316', bg: 'rgba(249,115,22,0.08)', border: 'rgba(249,115,22,0.2)' },
    { icon: <Mail size={20} style={{ color: '#fbbf24' }} />,      titleKey: "whatIsCyberThreat3Title", descKey: "whatIsCyberThreat3Desc", accent: '#f59e0b', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.2)' },
  ];

  const protectItems = ["whatIsCyberProtect1", "whatIsCyberProtect2", "whatIsCyberProtect3", "whatIsCyberProtect4"];
  const whyItems     = ["whatIsCyberWhy1", "whatIsCyberWhy2", "whatIsCyberWhy3"];
  const riskItems    = ["whatIsCyberRisk1", "whatIsCyberRisk2", "whatIsCyberRisk3"];

  return (
    <div className="space-y-6">

      {/* Hero intro card */}
      <div className="overflow-hidden rounded-2xl"
        style={{ background: 'linear-gradient(135deg, rgba(37,99,235,0.15) 0%, rgba(124,58,237,0.1) 100%)', border: '1px solid rgba(37,99,235,0.3)' }}>
        <div className="p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 rounded-2xl p-3"
              style={{ background: 'rgba(37,99,235,0.2)', border: '1px solid rgba(37,99,235,0.3)' }}>
              <Shield size={32} style={{ color: '#60a5fa' }} />
            </div>
            <div>
              <h2 className="mb-2 text-2xl font-bold" style={{ color: '#f1f5f9' }}>{t("whatIsCyberTitle")}</h2>
              <p className="text-sm leading-relaxed" style={{ color: '#94a3b8' }}>{t("whatIsCyberSubtitle")}</p>
            </div>
          </div>

          {/* Simple definition highlight */}
          <div className="mt-6 flex items-center gap-4 rounded-xl p-4"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}>
            <span className="flex-shrink-0 text-3xl">{t("whatIsCyberSimpleIcon")}</span>
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-wider" style={{ color: '#60a5fa' }}>{t("whatIsCyberSimpleTitle")}</p>
              <p className="text-sm font-semibold" style={{ color: '#f1f5f9' }}>{t("whatIsCyberSimpleDesc")}</p>
            </div>
          </div>
        </div>
      </div>

      {/* What does it cover */}
      <div className="rounded-2xl p-6" style={cardStyle}>
        <h3 className="mb-5 flex items-center gap-2 text-lg font-bold" style={{ color: '#f1f5f9' }}>
          <BookOpen size={18} style={{ color: '#60a5fa' }} /> {t("whatIsCyberCoversTitle")}
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {coverItems.map((item, i) => (
            <div key={i} className="rounded-xl p-4 transition"
              style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid rgba(255,255,255,0.07)` }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.07)'; e.currentTarget.style.borderColor = `${item.accent}44`; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'; }}
            >
              <div className="mb-2 flex items-center gap-3">
                <div className="flex-shrink-0 rounded-lg p-2"
                  style={{ background: `${item.accent}18`, border: `1px solid ${item.accent}33` }}>
                  {item.icon}
                </div>
                <p className="font-bold text-sm" style={{ color: '#f1f5f9' }}>{t(item.titleKey)}</p>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: '#94a3b8' }}>{t(item.descKey)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Why important */}
      <div className="grid sm:grid-cols-2 gap-4">
        {/* Why we need it */}
        <div className="rounded-2xl p-5"
          style={{ background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.2)' }}>
          <h3 className="font-bold mb-4 flex items-center gap-2" style={{ color: '#f1f5f9' }}>
            <CheckCircle size={16} style={{ color: '#6ee7b7' }} /> {t("whatIsCyberWhyTitle")}
          </h3>
          <p className="text-sm mb-3" style={{ color: '#94a3b8' }}>{t("whatIsCyberWhyDesc")}</p>
          <div className="space-y-2">
            {whyItems.map((key, i) => (
              <div key={i} className="flex items-center gap-2">
                <ArrowRight size={13} style={{ color: '#10b981', flexShrink: 0 }} />
                <p className="text-sm font-semibold" style={{ color: '#d1fae5' }}>{t(key)}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Risks without it */}
        <div className="rounded-2xl p-5"
          style={{ background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.2)' }}>
          <h3 className="font-bold mb-4 flex items-center gap-2" style={{ color: '#f1f5f9' }}>
            <AlertTriangle size={16} style={{ color: '#f87171' }} /> {t("whatIsCyberWithoutTitle")}
          </h3>
          <div className="space-y-3">
            {riskItems.map((key, i) => (
              <div key={i} className="flex items-center gap-3 rounded-xl p-3"
                style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.15)' }}>
                <XCircle size={15} style={{ color: '#f87171', flexShrink: 0 }} />
                <p className="text-sm font-semibold" style={{ color: '#fecaca' }}>{t(key)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Cyber threats */}
      <div className="rounded-2xl p-6" style={cardStyle}>
        <h3 className="font-bold text-lg mb-5 flex items-center gap-2" style={{ color: '#f1f5f9' }}>
          <ShieldAlert size={18} style={{ color: '#fb923c' }} /> {t("whatIsCyberThreatsTitle")}
        </h3>
        <div className="grid sm:grid-cols-3 gap-4">
          {threats.map((threat, i) => (
            <div key={i} className="rounded-xl p-4 transition"
              style={{ background: threat.bg, border: `1px solid ${threat.border}` }}
              onMouseEnter={e => e.currentTarget.style.opacity = '0.85'}
              onMouseLeave={e => e.currentTarget.style.opacity = '1'}
            >
              <div className="flex items-center gap-2 mb-3">
                <div className="rounded-lg p-1.5"
                  style={{ background: `${threat.accent}22`, border: `1px solid ${threat.accent}44` }}>
                  {threat.icon}
                </div>
                <p className="font-bold text-sm" style={{ color: '#f1f5f9' }}>{t(threat.titleKey)}</p>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: '#94a3b8' }}>{t(threat.descKey)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* How to protect yourself */}
      <div className="rounded-2xl p-6"
        style={{ background: 'rgba(37,99,235,0.08)', border: '1px solid rgba(37,99,235,0.25)' }}>
        <h3 className="font-bold text-lg mb-5 flex items-center gap-2" style={{ color: '#f1f5f9' }}>
          <Lock size={18} style={{ color: '#60a5fa' }} /> {t("whatIsCyberProtectTitle")}
        </h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {protectItems.map((key, i) => (
            <div key={i} className="flex items-start gap-3 rounded-xl p-4"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(37,99,235,0.2)' }}>
              <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold"
                style={{ background: 'rgba(37,99,235,0.25)', color: '#60a5fa', border: '1px solid rgba(37,99,235,0.4)' }}>
                {i + 1}
              </div>
              <p className="text-sm leading-relaxed" style={{ color: '#cbd5e1' }}>{t(key)}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}

/* ── Main Education ── */
export default function Education() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === "ar";
  const [activeTab, setActiveTab] = useState("whatIsCyber");
  const [expandedVuln, setExpandedVuln] = useState(null);

  const cardStyle = {
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 16,
  };

  const tabs = [
    { id: "whatIsCyber",     label: t("whatIsCyberTab"),   icon: <Shield size={15} /> },
    { id: "vulnerabilities", label: t("eduTabVulns"),       icon: <AlertTriangle size={15} /> },
    { id: "concepts",        label: t("eduTabConcepts"),    icon: <Lightbulb size={15} /> },
    { id: "owasp",           label: t("eduTabOwasp"),       icon: <Target size={15} /> },
    { id: "career",          label: t("eduTabCareer"),      icon: <BookOpen size={15} /> },
  ];

  const vulnerabilities = [
    {
      id: "sqli",
      icon: <Database size={26} style={{ color: '#f87171' }} />,
      accentColor: '#ef4444',
      accentBg: 'rgba(239,68,68,0.1)',
      accentBorder: 'rgba(239,68,68,0.25)',
      titleKey: "topicSqliTitle",
      shortDescKey: "topicSqliShortDesc",
      descriptionKey: "topicSqliContent",
      severityKey: "severityCritical",
      howItWorksKeys: ["sqliStep1", "sqliStep2", "sqliStep3", "sqliStep4"],
      impactKeys: ["sqliImpact1", "sqliImpact2", "sqliImpact3", "sqliImpact4"],
      preventionKeys: ["sqliPrevent1", "sqliPrevent2", "sqliPrevent3", "sqliPrevent4", "sqliPrevent5", "sqliPrevent6"],
      examples: [
        { name: t("exampleSony"), year: "2011", desc: t("exampleSonyDesc") },
        { name: t("exampleHeartland"), year: "2008", desc: t("exampleHeartlandDesc") },
        { name: t("exampleTalkTalk"), year: "2015", desc: t("exampleTalkTalkDesc") },
      ],
      references: ["refOwaspA03", "refCwe89", "refNistNvd"],
    },
    {
      id: "xss",
      icon: <Code size={26} style={{ color: '#fb923c' }} />,
      accentColor: '#f97316',
      accentBg: 'rgba(249,115,22,0.1)',
      accentBorder: 'rgba(249,115,22,0.25)',
      titleKey: "topicXssTitle",
      shortDescKey: "topicXssShortDesc",
      descriptionKey: "topicXssContent",
      severityKey: "severityHigh",
      types: [
        { nameKey: "xssTypeReflected", descKey: "xssTypeReflectedDesc" },
        { nameKey: "xssTypeStored",    descKey: "xssTypeStoredDesc" },
        { nameKey: "xssTypeDom",       descKey: "xssTypeDomDesc" },
      ],
      howItWorksKeys: ["xssStep1", "xssStep2", "xssStep3", "xssStep4"],
      impactKeys: ["xssImpact1", "xssImpact2", "xssImpact3", "xssImpact4", "xssImpact5"],
      preventionKeys: ["xssPrevent1", "xssPrevent2", "xssPrevent3", "xssPrevent4", "xssPrevent5", "xssPrevent6"],
      examples: [
        { name: t("exampleTwitter"), year: "2010", desc: t("exampleTwitterDesc") },
        { name: t("exampleEbay"),    year: "2015", desc: t("exampleEbayDesc") },
        { name: t("exampleYahoo"),   year: "2013", desc: t("exampleYahooDesc") },
      ],
      references: ["refOwaspA03A07", "refCwe79", "refMdnCsp"],
    },
  ];

  const securityConcepts = [
    { icon: <Lock size={20} style={{ color: '#60a5fa' }} />, titleKey: "conceptHttps", descKey: "conceptHttpsDesc" },
    { icon: <Shield size={20} style={{ color: '#6ee7b7' }} />, titleKey: "conceptHeaders", descKey: "conceptHeadersDesc" },
    { icon: <Eye size={20} style={{ color: '#c4b5fd' }} />, titleKey: "conceptAuth", descKey: "conceptAuthDesc" },
    { icon: <Server size={20} style={{ color: '#fb923c' }} />, titleKey: "conceptLeastPriv", descKey: "conceptLeastPrivDesc" },
    { icon: <Globe size={20} style={{ color: '#2dd4bf' }} />, titleKey: "conceptCors", descKey: "conceptCorsDesc" },
    { icon: <Zap size={20} style={{ color: '#fbbf24' }} />, titleKey: "conceptRateLimit", descKey: "conceptRateLimitDesc" },
  ];

  const owasp = [
    { rank: "A01", nameKey: "owaspA01", risk: "critical" },
    { rank: "A02", nameKey: "owaspA02", risk: "high" },
    { rank: "A03", nameKey: "owaspA03", risk: "high" },
    { rank: "A04", nameKey: "owaspA04", risk: "high" },
    { rank: "A05", nameKey: "owaspA05", risk: "high" },
    { rank: "A06", nameKey: "owaspA06", risk: "medium" },
    { rank: "A07", nameKey: "owaspA07", risk: "medium" },
    { rank: "A08", nameKey: "owaspA08", risk: "medium" },
    { rank: "A09", nameKey: "owaspA09", risk: "medium" },
    { rank: "A10", nameKey: "owaspA10", risk: "medium" },
  ];

  const otherVulns = [
    { nameKey: "vulnCsrf", descKey: "vulnCsrfDesc" },
    { nameKey: "vulnIdor", descKey: "vulnIdorDesc" },
    { nameKey: "vulnPathTraversal", descKey: "vulnPathTraversalDesc" },
    { nameKey: "vulnBrokenAuth", descKey: "vulnBrokenAuthDesc" },
    { nameKey: "vulnSecMisconfig", descKey: "vulnSecMisconfigDesc" },
    { nameKey: "vulnInsecureRef", descKey: "vulnInsecureRefDesc" },
  ];

  const bestPractices = [
    "bestPractice1","bestPractice2","bestPractice3","bestPractice4","bestPractice5",
    "bestPractice6","bestPractice7","bestPractice8","bestPractice9","bestPractice10",
  ];

  const securityTools = [
    { name: "Burp Suite", catKey: "toolCatPentest", descKey: "toolBurpDesc" },
    { name: "OWASP ZAP",  catKey: "toolCatScanner", descKey: "toolZapDesc" },
    { name: "Nmap",        catKey: "toolCatNetwork", descKey: "toolNmapDesc" },
    { name: "Metasploit", catKey: "toolCatPentest", descKey: "toolMetasploitDesc" },
    { name: "Wireshark",  catKey: "toolCatNetwork", descKey: "toolWiresharkDesc" },
    { name: "SQLMap",     catKey: "toolCatSqli",    descKey: "toolSqlmapDesc" },
  ];

  const careerPath = [
    { phaseKey: "careerPhase1", titleKey: "careerPhase1Title", accent: '#2563eb', items: ["careerStep1_1","careerStep1_2","careerStep1_3","careerStep1_4","careerStep1_5"] },
    { phaseKey: "careerPhase2", titleKey: "careerPhase2Title", accent: '#10b981', items: ["careerStep2_1","careerStep2_2","careerStep2_3","careerStep2_4","careerStep2_5"] },
    { phaseKey: "careerPhase3", titleKey: "careerPhase3Title", accent: '#7c3aed', items: ["careerStep3_1","careerStep3_2","careerStep3_3","careerStep3_4","careerStep3_5"] },
  ];

  const careerRoles = [
    { titleKey: "rolePentester",  salary: "$80k - $150k",  descKey: "rolePentesterDesc" },
    { titleKey: "roleAnalyst",    salary: "$70k - $120k",  descKey: "roleAnalystDesc" },
    { titleKey: "roleBugHunter", salary: t("variable"),    descKey: "roleBugHunterDesc" },
    { titleKey: "roleEngineer",  salary: "$100k - $180k", descKey: "roleEngineerDesc" },
  ];

  function VulnCard({ vuln }) {
    const isExpanded = expandedVuln === vuln.id;
    return (
      <div className="overflow-hidden rounded-2xl"
        style={{ background: vuln.accentBg, border: `1px solid ${vuln.accentBorder}` }}>
        <div className="cursor-pointer p-6" onClick={() => setExpandedVuln(isExpanded ? null : vuln.id)}>
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 rounded-xl p-2"
                style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)' }}>
                {vuln.icon}
              </div>
              <div>
                <h3 className="text-xl font-bold" style={{ color: '#f1f5f9' }}>{t(vuln.titleKey)}</h3>
                <p className="mt-1 text-sm" style={{ color: '#94a3b8' }}>{t(vuln.shortDescKey)}</p>
                <span className="mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-bold"
                  style={{ background: `${vuln.accentColor}22`, color: vuln.accentColor, border: `1px solid ${vuln.accentColor}44` }}>
                  {t("severity")}: {t(vuln.severityKey)}
                </span>
              </div>
            </div>
            <button className="flex-shrink-0 rounded-lg p-2 transition"
              style={{ background: 'rgba(255,255,255,0.07)', color: '#94a3b8', border: 'none', cursor: 'pointer' }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.12)'}
              onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.07)'}
            >
              {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>
          </div>
        </div>

        {isExpanded && (
          <div className="space-y-5 px-6 pb-6" style={{ borderTop: '1px solid rgba(255,255,255,0.07)', paddingTop: 20 }}>
            <section>
              <h4 className="mb-2 flex items-center gap-2 text-sm font-bold" style={{ color: '#94a3b8' }}>
                <BookOpen size={14} /> {t("whatIsThisVuln")}
              </h4>
              <p className="text-sm leading-relaxed" style={{ color: '#cbd5e1' }}>{t(vuln.descriptionKey)}</p>
            </section>

            <section>
              <h4 className="mb-3 flex items-center gap-2 text-sm font-bold" style={{ color: '#94a3b8' }}>
                <Target size={14} /> {t("howItWorks")}
              </h4>
              <div className="space-y-2">
                {vuln.howItWorksKeys?.map((key, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold"
                      style={{ background: 'rgba(255,255,255,0.08)', color: '#94a3b8' }}>{i + 1}</span>
                    <p className="text-sm" style={{ color: '#cbd5e1' }}>{t(key)}</p>
                  </div>
                ))}
              </div>
            </section>

            {vuln.types && (
              <section>
                <h4 className="font-bold mb-3 flex items-center gap-2 text-sm" style={{ color: '#94a3b8' }}>
                  <Zap size={14} /> {t("vulnTypes")}
                </h4>
                <div className="grid sm:grid-cols-3 gap-3">
                  {vuln.types.map((type, i) => (
                    <div key={i} className="rounded-xl p-3"
                      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                      <p className="font-semibold text-sm font-mono" style={{ color: '#f1f5f9' }}>{t(type.nameKey)}</p>
                      <p className="text-xs mt-1" style={{ color: '#94a3b8' }}>{t(type.descKey)}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section>
              <h4 className="font-bold mb-3 flex items-center gap-2 text-sm" style={{ color: '#94a3b8' }}>
                <AlertTriangle size={14} /> {t("potentialImpact")}
              </h4>
              <div className="grid sm:grid-cols-2 gap-2">
                {vuln.impactKeys?.map((key, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <XCircle size={13} style={{ color: '#f87171', flexShrink: 0, marginTop: 2 }} />
                    <p className="text-sm" style={{ color: '#cbd5e1' }}>{t(key)}</p>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h4 className="font-bold mb-3 flex items-center gap-2 text-sm" style={{ color: '#94a3b8' }}>
                <Shield size={14} /> {t("preventionMethods")}
              </h4>
              <div className="space-y-2">
                {vuln.preventionKeys?.map((key, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <CheckCircle size={13} style={{ color: '#6ee7b7', flexShrink: 0, marginTop: 2 }} />
                    <p className="text-sm" style={{ color: '#cbd5e1' }}>{t(key)}</p>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h4 className="font-bold mb-3 flex items-center gap-2 text-sm" style={{ color: '#94a3b8' }}>
                <Globe size={14} /> {t("realWorldExamples")}
              </h4>
              <div className="grid sm:grid-cols-3 gap-3">
                {vuln.examples?.map((ex, i) => (
                  <div key={i} className="rounded-xl p-3"
                    style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <p className="font-bold text-sm" style={{ color: '#f1f5f9' }}>{ex.name}</p>
                    <p className="text-xs font-mono" style={{ color: '#64748b' }}>{ex.year}</p>
                    <p className="text-xs mt-1" style={{ color: '#94a3b8' }}>{ex.desc}</p>
                  </div>
                ))}
              </div>
            </section>

            <div className="rounded-xl p-3"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
              <p className="text-xs font-bold mb-1" style={{ color: '#64748b' }}>{t("references")}:</p>
              {vuln.references?.map((refKey, i) => (
                <p key={i} className="text-xs font-mono" style={{ color: '#64748b' }}>• {t(refKey)}</p>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10"
      dir={isAr ? "rtl" : "ltr"}
      style={{ color: '#f1f5f9' }}
    >
      <HeroBanner t={t} isAr={isAr} />

      {/* تبويبات */}
      <div id="edu-tabs"
        className="flex gap-1 p-1 rounded-xl mb-8 overflow-x-auto"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
      >
        {tabs.map((tab) => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition whitespace-nowrap flex-1 justify-center"
            style={activeTab === tab.id
              ? { background: 'rgba(37,99,235,0.25)', color: '#60a5fa', border: '1px solid rgba(37,99,235,0.35)' }
              : { color: '#94a3b8', background: 'none', border: '1px solid transparent', cursor: 'pointer' }
            }
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* ── ما هو الأمن السيبراني ── */}
      {activeTab === "whatIsCyber" && <WhatIsCyberTab t={t} />}

      {/* ── الثغرات ── */}
      {activeTab === "vulnerabilities" && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl text-sm"
            style={{ background: 'rgba(37,99,235,0.1)', border: '1px solid rgba(37,99,235,0.25)', color: '#93c5fd' }}>
            <strong>💡 {t("note")}:</strong> {t("eduDisclaimer")}
          </div>
          {vulnerabilities.map(v => <VulnCard key={v.id} vuln={v} />)}
          <div className="rounded-2xl p-6" style={cardStyle}>
            <h3 className="font-bold mb-4 flex items-center gap-2" style={{ color: '#f1f5f9' }}>
              <AlertTriangle size={16} style={{ color: '#fb923c' }} /> {t("otherVulnsToKnow")}
            </h3>
            <div className="grid sm:grid-cols-2 gap-4">
              {otherVulns.map((item, i) => (
                <div key={i} className="rounded-xl p-4" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                  <p className="font-semibold text-sm" style={{ color: '#f1f5f9' }}>{t(item.nameKey)}</p>
                  <p className="text-xs mt-1" style={{ color: '#94a3b8' }}>{t(item.descKey)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── المفاهيم ── */}
      {activeTab === "concepts" && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {securityConcepts.map((c, i) => (
              <div key={i} className="rounded-2xl p-5 transition"
                style={cardStyle}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.07)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.14)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; }}
              >
                <div className="mb-3">{c.icon}</div>
                <h3 className="font-bold mb-2" style={{ color: '#f1f5f9' }}>{t(c.titleKey)}</h3>
                <p className="text-sm leading-relaxed" style={{ color: '#94a3b8' }}>{t(c.descKey)}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl p-6"
            style={{ background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.2)' }}>
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2" style={{ color: '#f1f5f9' }}>
              <CheckCircle size={18} style={{ color: '#6ee7b7' }} /> {t("bestPractices")}
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {bestPractices.map((key, i) => (
                <p key={i} className="text-sm" style={{ color: '#94a3b8' }}>{t(key)}</p>
              ))}
            </div>
          </div>

          <div className="rounded-2xl p-6" style={cardStyle}>
            <h3 className="font-bold text-lg mb-4" style={{ color: '#f1f5f9' }}>🛠️ {t("commonSecurityTools")}</h3>
            <div className="grid sm:grid-cols-3 gap-4">
              {securityTools.map((tool, i) => (
                <div key={i} className="rounded-xl p-3"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                  <p className="font-bold text-sm font-mono" style={{ color: '#f1f5f9' }}>{tool.name}</p>
                  <p className="text-xs font-medium mt-0.5" style={{ color: '#60a5fa' }}>{t(tool.catKey)}</p>
                  <p className="text-xs mt-1" style={{ color: '#94a3b8' }}>{t(tool.descKey)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── OWASP ── */}
      {activeTab === "owasp" && (
        <div className="space-y-6">
          <div className="rounded-2xl p-6" style={cardStyle}>
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 rounded-xl" style={{ background: 'rgba(37,99,235,0.15)' }}>
                <Target size={26} style={{ color: '#60a5fa' }} />
              </div>
              <div>
                <h2 className="text-xl font-bold" style={{ color: '#f1f5f9' }}>{t("owaspTop10Title")}</h2>
                <p className="text-sm mt-1" style={{ color: '#94a3b8' }}>{t("owaspTop10Desc")}</p>
              </div>
            </div>
            <div className="space-y-2">
              {owasp.map((item) => {
                const riskStyles = {
                  critical: { background: 'rgba(239,68,68,0.15)', color: '#fca5a5', border: '1px solid rgba(239,68,68,0.25)' },
                  high:     { background: 'rgba(249,115,22,0.15)', color: '#fdba74', border: '1px solid rgba(249,115,22,0.25)' },
                  medium:   { background: 'rgba(234,179,8,0.15)',  color: '#fde68a', border: '1px solid rgba(234,179,8,0.25)' },
                }[item.risk];
                return (
                  <div key={item.rank} className="flex items-center gap-4 p-4 rounded-xl transition"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                  >
                    <span className="font-mono font-bold text-sm px-3 py-1 rounded-lg w-14 text-center flex-shrink-0"
                      style={{ background: 'rgba(37,99,235,0.2)', color: '#60a5fa' }}>{item.rank}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm" style={{ color: '#f1f5f9' }}>{t(item.nameKey)}</p>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full flex-shrink-0" style={riskStyles}>
                      {t(`risk${item.risk.charAt(0).toUpperCase() + item.risk.slice(1)}`)}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="mt-6 p-4 rounded-xl"
              style={{ background: 'rgba(37,99,235,0.1)', border: '1px solid rgba(37,99,235,0.2)' }}>
              <p className="text-sm" style={{ color: '#93c5fd' }}>
                <strong>📌 {t("note")}:</strong> {t("securelabCovers")}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── المسار المهني ── */}
      {activeTab === "career" && (
        <div className="space-y-6">
          <div className="rounded-2xl p-6"
            style={{ background: 'rgba(37,99,235,0.08)', border: '1px solid rgba(37,99,235,0.2)' }}>
            <h2 className="text-xl font-bold mb-2" style={{ color: '#f1f5f9' }}>{t("careerStartTitle")}</h2>
            <p className="text-sm" style={{ color: '#94a3b8' }}>{t("careerStartDesc")}</p>
          </div>

          <div className="space-y-4">
            {careerPath.map((phase, i) => (
              <div key={i} className="rounded-2xl p-5"
                style={{ background: `${phase.accent}0d`, border: `1px solid ${phase.accent}33` }}>
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-xs font-bold px-3 py-1 rounded-full"
                    style={{ background: `${phase.accent}22`, color: phase.accent }}>
                    {t(phase.phaseKey)}
                  </span>
                  <h3 className="font-bold" style={{ color: '#f1f5f9' }}>{t(phase.titleKey)}</h3>
                </div>
                <div className="space-y-2">
                  {phase.items.map((itemKey, j) => (
                    <div key={j} className="flex items-start gap-2">
                      <ArrowRight size={13} style={{ color: phase.accent, flexShrink: 0, marginTop: 3 }} />
                      <p className="text-sm" style={{ color: '#94a3b8' }}>{t(itemKey)}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl p-6" style={cardStyle}>
            <h3 className="font-bold text-lg mb-4" style={{ color: '#f1f5f9' }}>{t("careerPathsTitle")}</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              {careerRoles.map((role, i) => (
                <div key={i} className="rounded-xl p-4"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                  <div className="flex justify-between items-start mb-1">
                    <p className="font-bold" style={{ color: '#f1f5f9' }}>{t(role.titleKey)}</p>
                    <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                      style={{ background: 'rgba(16,185,129,0.15)', color: '#6ee7b7' }}>{role.salary}</span>
                  </div>
                  <p className="text-xs" style={{ color: '#94a3b8' }}>{t(role.descKey)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}