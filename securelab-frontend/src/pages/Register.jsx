import { useState } from "react";
import { useTranslation } from "react-i18next";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "../utils/firebase";
import { verifyToken } from "../utils/api";
import { useNavigate, Link } from "react-router-dom";
import { Shield, UserPlus, Mail, Lock, Eye, EyeOff, Home, AlertCircle } from "lucide-react";

export default function Register() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === "ar";
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      const user = userCredential.user;
      await updateProfile(user, { displayName: formData.name });
      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        name: formData.name,
        email: formData.email,
        role: "user",
        scanCount: 0,
        totalVulnerabilities: 0,
        isActive: true,
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString(),
        preferences: { language: isAr ? "ar" : "en", notifications: true },
      });
      const idToken = await user.getIdToken();
      await verifyToken(idToken);
      navigate("/");
    } catch (err) {
      console.error(err);
      let msg = t("registerError");
      if (err.code === "auth/email-already-in-use") msg = t("errorEmailInUse");
      else if (err.code === "auth/weak-password") msg = t("errorWeakPassword");
      else if (err.code === "auth/invalid-email") msg = t("errorInvalidEmail");
      else if (err.code === "auth/operation-not-allowed") msg = t("errorOperationNotAllowed");
      else if (err.message?.includes("Failed to fetch") || err.message?.includes("NetworkError")) msg = t("backendOffline");
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid rgba(255,255,255,0.12)',
    color: '#f1f5f9',
    borderRadius: 10,
    padding: '12px 44px',
    outline: 'none',
    width: '100%',
    fontSize: 14,
    transition: 'border-color 0.2s, background 0.2s',
    boxSizing: 'border-box',
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      dir={isAr ? "rtl" : "ltr"}
      style={{
        background: 'linear-gradient(135deg, #030812 0%, #0a1628 50%, #0d1f3c 100%)',
      }}
    >
      {/* Radial glow */}
      <div style={{
        position: 'fixed', inset: 0,
        background: 'radial-gradient(ellipse at 50% 40%, rgba(37,99,235,0.12) 0%, transparent 65%)',
        pointerEvents: 'none',
      }} />

      <div
        className="relative w-full max-w-md p-8 rounded-2xl"
        style={{
          background: 'rgba(10,22,40,0.95)',
          border: '1px solid rgba(255,255,255,0.1)',
          backdropFilter: 'blur(12px)',
          boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
        }}
      >
        {/* زر الرئيسية */}
        <div className={`absolute top-4 ${isAr ? "left-4" : "right-4"}`}>
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg transition"
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#94a3b8',
              cursor: 'pointer',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(37,99,235,0.15)'; e.currentTarget.style.color = '#60a5fa'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = '#94a3b8'; }}
          >
            <Home size={14} />
            <span className="hidden sm:inline">{t("backToHome")}</span>
          </button>
        </div>

        {/* شعار */}
        <div className="flex justify-center mb-5">
          <div
            className="p-3 rounded-full"
            style={{ background: 'rgba(37,99,235,0.2)', border: '1px solid rgba(37,99,235,0.35)' }}
          >
            <Shield size={30} style={{ color: '#60a5fa' }} />
          </div>
        </div>

        {/* العنوان */}
        <h2 className="text-2xl font-bold text-center mb-1" style={{ color: '#f1f5f9' }}>
          {t("register")}
        </h2>
        <p className="text-center text-sm mb-6" style={{ color: '#64748b' }}>
          {t("registerDesc")}
        </p>

        {/* رسائل الحالة */}
        {error && (
          <div
            className="p-3 rounded-lg text-sm mb-5 flex items-center justify-center gap-2 text-center"
            style={{ background: 'rgba(220,38,38,0.12)', border: '1px solid rgba(220,38,38,0.25)', color: '#fca5a5' }}
          >
            <AlertCircle size={15} /> {error}
          </div>
        )}
        {success && (
          <div
            className="p-3 rounded-lg text-sm mb-5 text-center"
            style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.25)', color: '#6ee7b7' }}
          >
            {success}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          {/* الاسم */}
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: '#94a3b8' }}>
              {t("fullName")}
            </label>
            <div className="relative">
              <input
                type="text" name="name" required
                value={formData.name} onChange={handleChange}
                style={inputStyle}
                placeholder={t("fullNamePlaceholder")}
                onFocus={e => { e.target.style.borderColor = 'rgba(37,99,235,0.6)'; e.target.style.background = 'rgba(255,255,255,0.09)'; }}
                onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.12)'; e.target.style.background = 'rgba(255,255,255,0.06)'; }}
              />
              <UserPlus
                size={16}
                style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', [isAr ? 'right' : 'left']: 14, color: '#64748b' }}
              />
            </div>
          </div>

          {/* البريد */}
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: '#94a3b8' }}>
              {t("email")}
            </label>
            <div className="relative">
              <input
                type="email" name="email" required
                value={formData.email} onChange={handleChange}
                style={inputStyle}
                placeholder={t("emailPlaceholder")}
                dir="ltr"
                onFocus={e => { e.target.style.borderColor = 'rgba(37,99,235,0.6)'; e.target.style.background = 'rgba(255,255,255,0.09)'; }}
                onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.12)'; e.target.style.background = 'rgba(255,255,255,0.06)'; }}
              />
              <Mail
                size={16}
                style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', [isAr ? 'right' : 'left']: 14, color: '#64748b' }}
              />
            </div>
          </div>

          {/* كلمة المرور */}
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: '#94a3b8' }}>
              {t("password")}
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"} name="password" required minLength={6}
                value={formData.password} onChange={handleChange}
                style={inputStyle}
                placeholder="••••••••"
                onFocus={e => { e.target.style.borderColor = 'rgba(37,99,235,0.6)'; e.target.style.background = 'rgba(255,255,255,0.09)'; }}
                onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.12)'; e.target.style.background = 'rgba(255,255,255,0.06)'; }}
              />
              <Lock
                size={16}
                style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', [isAr ? 'right' : 'left']: 14, color: '#64748b' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', [isAr ? 'left' : 'right']: 14, color: '#64748b', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <p className="text-xs mt-1" style={{ color: '#64748b' }}>{t("passwordRequirements")}</p>
          </div>

          {/* زر التسجيل */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl font-bold text-sm flex justify-center items-center gap-2 transition"
            style={{
              background: loading ? 'rgba(37,99,235,0.5)' : '#2563eb',
              color: '#fff',
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              boxShadow: '0 0 20px rgba(37,99,235,0.3)',
            }}
            onMouseEnter={e => { if (!loading) e.currentTarget.style.background = '#1d4ed8'; }}
            onMouseLeave={e => { if (!loading) e.currentTarget.style.background = '#2563eb'; }}
          >
            {loading ? (
              <>
                <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                {t("creating")}
              </>
            ) : t("register")}
          </button>
        </form>

        {/* رابط الدخول */}
        <p className="mt-5 text-center text-sm" style={{ color: '#64748b' }}>
          {t("hasAccount")}{" "}
          <Link
            to="/login"
            className="font-semibold transition"
            style={{ color: '#60a5fa', textDecoration: 'none' }}
            onMouseEnter={e => e.currentTarget.style.textDecoration = 'underline'}
            onMouseLeave={e => e.currentTarget.style.textDecoration = 'none'}
          >
            {t("login")}
          </Link>
        </p>

        {/* زر العودة للرئيسية أسفل النموذج */}
        <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.07)' }}>
          <button
            onClick={() => navigate("/")}
            className="w-full flex items-center justify-center gap-2 py-2.5 text-sm rounded-xl transition"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: '#64748b',
              cursor: 'pointer',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(37,99,235,0.1)'; e.currentTarget.style.color = '#60a5fa'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = '#64748b'; }}
          >
            <Home size={15} />
            {t("backToHome")}
          </button>
        </div>
      </div>
    </div>
  );
}