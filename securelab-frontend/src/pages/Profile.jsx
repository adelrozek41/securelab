import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import {
  doc, getDoc, updateDoc, collection, query,
  where, orderBy, limit, getDocs, serverTimestamp,
} from "firebase/firestore";
import {
  signOut, updateProfile, reauthenticateWithCredential,
  EmailAuthProvider, updatePassword,
} from "firebase/auth";
import {
  downloadScanReport, changePassword as apiChangePassword,
  getMyProfile,
} from "../utils/api";
import {
  User, Activity, Shield, Clock, LogOut, ArrowLeft, Calendar,
  Download, Settings, Key, Trash2, AlertCircle, Save,
  Loader2, Eye, EyeOff, Lock,
} from "lucide-react";
import { auth, db } from "../utils/firebase";

export default function Profile() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === "ar";
  const navigate = useNavigate();

  const [userData, setUserData] = useState(null);
  const [scanHistory, setScanHistory] = useState([]);
  const [loginHistory, setLoginHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [downloadingReport, setDownloadingReport] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  const [editName, setEditName] = useState("");
  const [editLanguage, setEditLanguage] = useState("ar");
  const [passwords, setPasswords] = useState({ current: "", new: "", confirm: "" });
  const [showPasswords, setShowPasswords] = useState({ current: false, new: false, confirm: false });

  useEffect(() => {
    const fetchProfile = async () => {
      const user = auth.currentUser;
      if (!user) { navigate("/login"); return; }
      try {
        setLoading(true);
        setError("");

        const profile = await getMyProfile(t);
        let data = null;
        if (profile?.success && profile?.data) data = profile.data;
        else if (profile?.uid || profile?.email) data = profile;

        if (data) {
          setUserData(data);
          setEditName(data.name || "");
          setEditLanguage(data.preferences?.language || "ar");
        }

        const historyRes = await fetch(
          `${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/api/scan/history`,
          { headers: { "Authorization": `Bearer ${await user.getIdToken()}` } }
        );
        if (historyRes.ok) {
          const historyData = await historyRes.json();
          if (historyData?.success) setScanHistory(historyData.data?.scans || []);
        }

        const logsRef = collection(db, "loginLogs");
        const logsQuery = query(logsRef, where("userId", "==", user.uid), orderBy("timestamp", "desc"), limit(5));
        const logsSnap = await getDocs(logsQuery);
        setLoginHistory(logsSnap.docs.map(d => ({ id: d.id, ...d.data() })));

      } catch (err) {
        console.error("Error fetching profile:", err);
        setError(err?.message?.includes("Failed to fetch") ? t("backendOffline") : (err?.message || t("errorFetchingProfile")));
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [t, navigate]);

  const handleLogout = async () => { await signOut(auth); navigate("/"); };
  const handleBack = () => navigate("/dashboard");

  const handleSaveProfile = async () => {
    const user = auth.currentUser;
    if (!user) return;
    setSaving(true); setError(""); setSuccess("");
    try {
      if (editName !== userData?.name) await updateProfile(user, { displayName: editName });
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        name: editName,
        preferences: { ...userData?.preferences, language: editLanguage },
        updatedAt: serverTimestamp(),
      });
      setUserData(prev => ({ ...prev, name: editName, preferences: { ...prev?.preferences, language: editLanguage } }));
      setSuccess(t("profileUpdated") || "تم تحديث الملف الشخصي بنجاح!");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(t("errorUpdatingProfile") || "فشل في تحديث الملف الشخصي");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwords.new !== passwords.confirm) { setError(t("passwordsNotMatch") || "كلمتا المرور غير متطابقتين"); return; }
    if (passwords.new.length < 6) { setError(t("weakPassword") || "6 خانات على الأقل"); return; }
    setSaving(true); setError(""); setSuccess("");
    try {
      const user = auth.currentUser;
      if (!user?.email) throw new Error("User not authenticated");
      const credential = EmailAuthProvider.credential(user.email, passwords.current);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, passwords.new);
      try { await apiChangePassword({ current_password: passwords.current, new_password: passwords.new }, t); } catch {}
      setPasswords({ current: "", new: "", confirm: "" });
      setSuccess(t("passwordChanged") || "تم تغيير كلمة المرور!");
      setTimeout(async () => { await signOut(auth); navigate("/login"); }, 3000);
    } catch (err) {
      const msgs = {
        "auth/wrong-password": t("wrongCurrentPassword") || "كلمة المرور الحالية غير صحيحة",
        "auth/weak-password": t("weakPassword"),
        "auth/requires-recent-login": t("requiresRecentLogin"),
      };
      setError(msgs[err.code] || err.message || t("errorChangingPassword"));
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadReport = async (scanId) => {
    if (!scanId) return;
    setDownloadingReport(scanId); setError("");
    try {
      const user = auth.currentUser;
      if (!user) throw new Error("User not authenticated");
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/api/scan/${scanId}/report/pdf?lang=ar`,
        { headers: { "Authorization": `Bearer ${await user.getIdToken()}` } }
      );
      if (!response.ok) { const e = await response.json().catch(() => ({})); throw new Error(e.detail || `HTTP ${response.status}`); }
      const arrayBuffer = await response.arrayBuffer();
      const textContent = new TextDecoder('utf-8').decode(arrayBuffer);
      const blob = new Blob([textContent], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `SecureLab_Report_${scanId}.txt`;
      document.body.appendChild(a); a.click();
      document.body.removeChild(a); URL.revokeObjectURL(url);
      setSuccess(t("reportDownloaded") || "تم التحميل!");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.message || t("errorDownloadingReport"));
    } finally {
      setDownloadingReport(null);
    }
  };

  const handleLanguageChange = (lang) => {
    setEditLanguage(lang);
    i18n.changeLanguage(lang);
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
  };

  const formatDate = (dateValue) => {
    if (!dateValue) return "-";
    let date;
    if (dateValue?.toDate) date = dateValue.toDate();
    else if (dateValue instanceof Date) date = dateValue;
    else if (typeof dateValue === "string") date = new Date(dateValue);
    else return "-";
    return isAr
      ? date.toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
      : date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  const tabs = [
    { id: "overview",  label: t("tabOverview"),  icon: <User size={15} /> },
    { id: "scans",     label: t("tabScans"),     icon: <Activity size={15} /> },
    { id: "security",  label: t("tabSecurity"),  icon: <Shield size={15} /> },
    { id: "settings",  label: t("tabSettings"),  icon: <Settings size={15} /> },
  ];

  /* shared styles */
  const cardStyle = {
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 16,
  };
  const inputStyle = {
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid rgba(255,255,255,0.12)',
    color: '#f1f5f9',
    borderRadius: 10,
    padding: '10px 42px',
    outline: 'none',
    width: '100%',
    fontSize: 14,
    transition: 'border-color 0.2s',
  };
  const labelStyle = { color: '#94a3b8', fontSize: 13, fontWeight: 600, marginBottom: 4, display: 'block' };
  const btnPrimary = {
    background: '#2563eb', color: '#fff', border: 'none',
    borderRadius: 10, padding: '9px 18px', cursor: 'pointer',
    fontWeight: 600, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8,
    transition: 'background 0.2s',
  };
  const btnGhost = {
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid rgba(255,255,255,0.1)',
    color: '#f1f5f9', borderRadius: 10,
    padding: '9px 18px', cursor: 'pointer',
    fontWeight: 600, fontSize: 14,
    display: 'flex', alignItems: 'center', gap: 8,
    transition: 'background 0.2s',
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2" style={{ borderColor: '#2563eb' }} />
      </div>
    );
  }

  if (error && !userData) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10" dir={isAr ? "rtl" : "ltr"}>
        <div className="p-4 rounded-xl flex items-start gap-3"
          style={{ background: 'rgba(220,38,38,0.12)', border: '1px solid rgba(220,38,38,0.25)', color: '#fca5a5' }}>
          <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
          <p className="font-medium">{error}</p>
        </div>
        <button onClick={handleBack} className="mt-4 flex items-center gap-2 transition" style={{ color: '#60a5fa', background: 'none', border: 'none', cursor: 'pointer' }}>
          <ArrowLeft size={16} className={isAr ? "rotate-180" : ""} /> {t("backToDashboard")}
        </button>
      </div>
    );
  }

  return (
    <div
      className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10"
      dir={isAr ? "rtl" : "ltr"}
      style={{ color: '#f1f5f9' }}
    >
      {/* رأس الصفحة */}
      <div className="flex items-center justify-between mb-8">
        <button onClick={handleBack} className="flex items-center gap-2 transition" style={{ color: '#94a3b8', background: 'none', border: 'none', cursor: 'pointer' }}
          onMouseEnter={e => e.currentTarget.style.color = '#60a5fa'}
          onMouseLeave={e => e.currentTarget.style.color = '#94a3b8'}
        >
          <ArrowLeft size={18} className={isAr ? "rotate-180" : ""} />
          <span>{t("backToDashboard")}</span>
        </button>
        <button onClick={handleLogout} className="flex items-center gap-2 px-4 py-2 rounded-lg transition"
          style={{ color: '#f87171', background: 'none', border: 'none', cursor: 'pointer' }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(220,38,38,0.12)'}
          onMouseLeave={e => e.currentTarget.style.background = 'none'}
        >
          <LogOut size={16} /> {t("logout")}
        </button>
      </div>

      {/* رسائل الحالة */}
      {success && (
        <div className="mb-4 p-3 rounded-lg flex items-center gap-2 text-sm"
          style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.25)', color: '#6ee7b7' }}>
          <Shield size={15} /> {success}
        </div>
      )}
      {error && userData && (
        <div className="mb-4 p-3 rounded-lg flex items-center gap-2 text-sm"
          style={{ background: 'rgba(220,38,38,0.12)', border: '1px solid rgba(220,38,38,0.25)', color: '#fca5a5' }}>
          <AlertCircle size={15} /> {error}
        </div>
      )}

      {/* بطاقة الملف الشخصي */}
      <div className="rounded-2xl p-8 mb-8" style={cardStyle}>
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center text-3xl font-bold flex-shrink-0"
            style={{ background: 'rgba(37,99,235,0.2)', color: '#60a5fa', border: '2px solid rgba(37,99,235,0.35)' }}
          >
            {userData?.name?.charAt(0).toUpperCase() || "U"}
          </div>
          <div className={`text-center ${isAr ? "md:text-right" : "md:text-left"} flex-1`}>
            <h1 className="text-2xl font-bold" style={{ color: '#f1f5f9' }}>{userData?.name || t("user")}</h1>
            <p className="mb-3" style={{ color: '#94a3b8' }}>{userData?.email}</p>
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
              style={userData?.role === "admin"
                ? { background: 'rgba(139,92,246,0.2)', color: '#c4b5fd', border: '1px solid rgba(139,92,246,0.3)' }
                : { background: 'rgba(37,99,235,0.2)', color: '#93c5fd', border: '1px solid rgba(37,99,235,0.3)' }
              }
            >
              <Shield size={11} /> {t(userData?.role || "user")}
            </span>
          </div>
        </div>
      </div>

      {/* تبويبات التنقل */}
      <div
        className="flex gap-1 p-1 rounded-xl mb-8 overflow-x-auto"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition whitespace-nowrap flex-1 justify-center"
            style={activeTab === tab.id
              ? { background: 'rgba(37,99,235,0.25)', color: '#60a5fa', border: '1px solid rgba(37,99,235,0.35)' }
              : { color: '#94a3b8', background: 'none', border: '1px solid transparent' }
            }
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* ── نظرة عامة ── */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <StatCard icon={<Activity size={20} style={{ color: '#60a5fa' }} />} label={t("totalScans")}
              value={userData?.scan_count ?? userData?.scanCount ?? 0} accent="#2563eb" />
            <StatCard icon={<Shield size={20} style={{ color: '#6ee7b7' }} />} label={t("vulnerabilitiesFound")}
              value={userData?.total_vulnerabilities ?? userData?.totalVulnerabilities ?? 0} accent="#059669" />
            <StatCard icon={<Calendar size={20} style={{ color: '#c4b5fd' }} />} label={t("memberSince")}
              value={formatDate(userData?.created_at ?? userData?.createdAt)} accent="#7c3aed" />
          </div>
          <div className="rounded-2xl p-6" style={cardStyle}>
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2" style={{ color: '#f1f5f9' }}>
              <User size={18} style={{ color: '#60a5fa' }} /> {t("accountInfo")}
            </h3>
            <div className={`grid sm:grid-cols-2 gap-4 text-sm ${isAr ? "text-right" : "text-left"}`}>
              {[
                [t("email"), userData?.email],
                [t("role"), t(userData?.role || "user")],
                [t("lastLogin"), formatDate(userData?.last_login ?? userData?.lastLogin ?? userData?.updatedAt)],
                [t("preferences"), (userData?.preferences?.language || editLanguage)?.toUpperCase()],
              ].map(([label, value], i) => (
                <div key={i} className="flex justify-between py-2"
                  style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  <span style={{ color: '#64748b' }}>{label}:</span>
                  <span className="font-medium" style={{ color: '#f1f5f9' }}>{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── سجل الفحوصات ── */}
      {activeTab === "scans" && (
        <div className="rounded-2xl p-6" style={cardStyle}>
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2" style={{ color: '#f1f5f9' }}>
            <Clock size={20} style={{ color: '#60a5fa' }} /> {t("recentScans")}
          </h3>
          {scanHistory.length > 0 ? (
            <div className="space-y-3">
              {scanHistory.map((scan) => (
                <div key={scan.scan_id || scan.id}
                  className="flex items-center justify-between p-4 rounded-xl transition"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate" style={{ color: '#f1f5f9' }}>{scan.url}</p>
                    <p className="text-sm mt-0.5" style={{ color: '#64748b' }}>{formatDate(scan.timestamp)}</p>
                  </div>
                  <div className={`flex items-center gap-3 ${isAr ? "mr-4" : "ml-4"}`}>
                    <span className="px-3 py-1 rounded-full text-xs font-semibold"
                      style={(scan.vulnerabilities_count ?? scan.vulnerabilitiesFound ?? scan.summary?.total ?? 0) > 0
                        ? { background: 'rgba(234,88,12,0.2)', color: '#fb923c' }
                        : { background: 'rgba(16,185,129,0.15)', color: '#6ee7b7' }
                      }
                    >
                      {scan.vulnerabilities_count ?? scan.vulnerabilitiesFound ?? scan.summary?.total ?? 0} {t("vulnerabilities")}
                    </span>
                    <button
                      onClick={() => handleDownloadReport(scan.scan_id || scan.id)}
                      disabled={downloadingReport === (scan.scan_id || scan.id)}
                      className="p-2 rounded-lg transition"
                      style={{ color: '#60a5fa', background: 'none', border: 'none', cursor: 'pointer' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(37,99,235,0.15)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'none'}
                    >
                      {downloadingReport === (scan.scan_id || scan.id)
                        ? <Loader2 size={16} className="animate-spin" />
                        : <Download size={16} />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center py-10" style={{ color: '#64748b' }}>{t("noScansYet")}</p>
          )}
        </div>
      )}

      {/* ── الأمان ── */}
      {activeTab === "security" && (
        <div className="space-y-6">
          {/* تغيير كلمة المرور */}
          <div className="rounded-2xl p-6" style={cardStyle}>
            <h3 className="text-lg font-bold mb-5 flex items-center gap-2" style={{ color: '#f1f5f9' }}>
              <Key size={18} style={{ color: '#60a5fa' }} /> {t("changePassword")}
            </h3>
            <form onSubmit={handleChangePassword} className="space-y-4">
              {[
                { key: 'current', label: t("currentPassword") },
                { key: 'new', label: t("newPassword") },
                { key: 'confirm', label: t("confirmNewPassword") },
              ].map(({ key, label }) => (
                <div key={key}>
                  <label style={labelStyle}>{label}</label>
                  <div className="relative">
                    <input
                      type={showPasswords[key] ? "text" : "password"}
                      value={passwords[key]}
                      onChange={e => setPasswords(prev => ({ ...prev, [key]: e.target.value }))}
                      style={inputStyle}
                      placeholder="••••••••"
                      required
                      minLength={6}
                    />
                    <Lock size={16} className={`absolute ${isAr ? "right-3" : "left-3"} top-3`} style={{ color: '#64748b', position: 'absolute', top: '50%', transform: 'translateY(-50%)', [isAr ? 'right' : 'left']: 12 }} />
                    <button type="button"
                      onClick={() => setShowPasswords(prev => ({ ...prev, [key]: !prev[key] }))}
                      style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', [isAr ? 'left' : 'right']: 12, color: '#64748b', background: 'none', border: 'none', cursor: 'pointer' }}
                    >
                      {showPasswords[key] ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              ))}
              <button type="submit" disabled={saving || !passwords.current || !passwords.new || !passwords.confirm}
                style={{ ...btnPrimary, opacity: (saving || !passwords.current || !passwords.new || !passwords.confirm) ? 0.5 : 1 }}
                onMouseEnter={e => e.currentTarget.style.background = '#1d4ed8'}
                onMouseLeave={e => e.currentTarget.style.background = '#2563eb'}
              >
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Key size={15} />}
                {saving ? t("saving") : t("changePassword")}
              </button>
            </form>
          </div>

          {/* سجل الدخول */}
          <div className="rounded-2xl p-6" style={cardStyle}>
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2" style={{ color: '#f1f5f9' }}>
              <Clock size={18} style={{ color: '#60a5fa' }} /> {t("loginHistory")}
            </h3>
            {loginHistory.length > 0 ? (
              <div className="space-y-3">
                {loginHistory.map((log) => (
                  <div key={log.id} className="flex items-center justify-between p-4 rounded-xl"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full"
                        style={{ background: log.status === "success" ? '#10b981' : '#ef4444' }} />
                      <div>
                        <p className="text-sm font-medium" style={{ color: '#f1f5f9' }}>{log.ip || "127.0.0.1"}</p>
                        <p className="text-xs" style={{ color: '#64748b' }}>{log.device || t("unknownDevice")}</p>
                      </div>
                    </div>
                    <span className="text-xs" style={{ color: '#64748b' }}>{formatDate(log.timestamp)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center py-6" style={{ color: '#64748b' }}>{t("noLoginHistory")}</p>
            )}
          </div>
        </div>
      )}

      {/* ── الإعدادات ── */}
      {activeTab === "settings" && (
        <div className="rounded-2xl p-6" style={cardStyle}>
          <h3 className="text-lg font-bold mb-6 flex items-center gap-2" style={{ color: '#f1f5f9' }}>
            <Settings size={18} style={{ color: '#60a5fa' }} /> {t("accountSettings")}
          </h3>
          <div className="space-y-8">
            {/* الاسم */}
            <div>
              <h4 className="font-semibold mb-3" style={{ color: '#cbd5e1' }}>{t("updateProfile")}</h4>
              <div className="space-y-4">
                <div>
                  <label style={labelStyle}>{t("displayName")}</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    style={{ ...inputStyle, padding: '10px 16px' }}
                    placeholder={t("displayNamePlaceholder")}
                  />
                </div>
                <button onClick={handleSaveProfile} disabled={saving || editName === userData?.name}
                  style={{ ...btnPrimary, opacity: (saving || editName === userData?.name) ? 0.5 : 1 }}
                  onMouseEnter={e => e.currentTarget.style.background = '#1d4ed8'}
                  onMouseLeave={e => e.currentTarget.style.background = '#2563eb'}
                >
                  {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                  {saving ? t("saving") : t("saveChanges")}
                </button>
              </div>
            </div>

            {/* اللغة */}
            <div>
              <h4 className="font-semibold mb-3" style={{ color: '#cbd5e1' }}>{t("languagePreferences")}</h4>
              <div className="flex gap-2">
                {[{ code: "ar", label: "العربية" }, { code: "en", label: "English" }].map(({ code, label }) => (
                  <button key={code} onClick={() => handleLanguageChange(code)}
                    style={editLanguage === code ? btnPrimary : btnGhost}
                    onMouseEnter={e => e.currentTarget.style.background = editLanguage === code ? '#1d4ed8' : 'rgba(255,255,255,0.09)'}
                    onMouseLeave={e => e.currentTarget.style.background = editLanguage === code ? '#2563eb' : 'rgba(255,255,255,0.06)'}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* منطقة الخطر */}
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.07)', paddingTop: 24 }}>
              <h4 className="font-semibold mb-2 flex items-center gap-2" style={{ color: '#f87171' }}>
                <Trash2 size={15} /> {t("dangerZone")}
              </h4>
              <p className="text-sm mb-4" style={{ color: '#94a3b8' }}>{t("deleteAccountDesc")}</p>
              <button
                disabled
                className="px-4 py-2 rounded-lg text-sm font-medium"
                style={{
                  background: 'rgba(220,38,38,0.15)',
                  border: '1px solid rgba(220,38,38,0.25)',
                  color: '#fca5a5',
                  opacity: 0.6,
                  cursor: 'not-allowed',
                }}
              >
                {t("comingSoon")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, accent }) {
  return (
    <div className="rounded-xl p-5"
      style={{
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderLeft: `3px solid ${accent}`,
      }}
    >
      <div className="flex items-center gap-3 mb-2">
        {icon}
        <span className="text-sm" style={{ color: '#94a3b8' }}>{label}</span>
      </div>
      <p className="text-3xl font-bold" style={{ color: '#f1f5f9' }}>{value}</p>
    </div>
  );
}