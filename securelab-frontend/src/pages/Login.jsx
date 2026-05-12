import { useState } from "react";
import { useTranslation } from "react-i18next";
import { signInWithEmailAndPassword, sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../utils/firebase";
import { verifyToken } from "../utils/api";
import { useNavigate, Link } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, ArrowLeft, Home, AlertCircle, CheckCircle, Shield } from "lucide-react";

/* shared input style */
const inputStyle = {
  width:'100%', padding:'11px 14px 11px 42px',
  background:'rgba(255,255,255,0.06)',
  border:'1px solid rgba(255,255,255,0.12)',
  borderRadius:10, color:'#f1f5f9', fontSize:14,
  outline:'none', transition:'border-color 0.2s, background 0.2s',
  fontFamily:'inherit',
};
const inputFocus = { borderColor:'rgba(37,99,235,0.6)', background:'rgba(255,255,255,0.09)' };

export default function Login() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const isAr = i18n.language === "ar";

  const [isResetMode, setIsResetMode] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  const handleFocus  = e => Object.assign(e.target.style, inputFocus);
  const handleBlur   = e => { e.target.style.borderColor='rgba(255,255,255,0.12)'; e.target.style.background='rgba(255,255,255,0.06)'; };

  const handleAuthAction = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ type: "", message: "" });
    try {
      if (isResetMode) {
        await sendPasswordResetEmail(auth, email);
        setStatus({ type: "success", message: t("resetEmailSent") });
      } else {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const idToken = await userCredential.user.getIdToken();
        await verifyToken(idToken, t);
        navigate("/");
      }
    } catch (error) {
      let msg = t("loginError");
      if (error.code === "auth/user-not-found")       msg = t("errorUserNotFound");
      else if (error.code === "auth/wrong-password")   msg = t("errorWrongPassword");
      else if (error.code === "auth/invalid-credential") msg = t("errorInvalidCredential");
      else if (error.code === "auth/invalid-email")    msg = t("errorInvalidEmail");
      else if (error.code === "auth/too-many-requests") msg = t("errorTooManyRequests");
      else if (error.message?.includes("Failed to fetch") || error.message?.includes("ERR_CONNECTION_REFUSED"))
        msg = t("backendRequired") || "⚠️ يجب تشغيل الباك إند على http://localhost:8000";
      setStatus({ type: "error", message: msg });
      if (error.message?.includes("Failed to fetch") || error?.network) {
        try { await auth.signOut(); } catch { /* ignore */ }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" dir={isAr ? "rtl" : "ltr"}
      style={{ background:'transparent' }}>

      <div className="w-full max-w-md relative" style={{ borderRadius:20, overflow:'hidden',
        background:'rgba(13,31,60,0.85)', border:'1px solid rgba(255,255,255,0.1)',
        backdropFilter:'blur(16px)', boxShadow:'0 0 60px rgba(37,99,235,0.15)' }}>

        {/* زر الرئيسية */}
        <div className={`absolute top-4 ${isAr ? "left-4" : "right-4"} z-10`}>
          <button onClick={() => navigate("/")}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg transition"
            style={{ color:'#94a3b8', background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.1)' }}
            onMouseEnter={e=>e.currentTarget.style.color='#f1f5f9'}
            onMouseLeave={e=>e.currentTarget.style.color='#94a3b8'}
          >
            <Home size={14} />
            <span className="hidden sm:inline">{t("backToHome")}</span>
          </button>
        </div>

        {/* Header */}
        <div className="p-8 pb-6 text-center" style={{ borderBottom:'1px solid rgba(255,255,255,0.07)' }}>
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background:'rgba(37,99,235,0.2)', border:'1px solid rgba(37,99,235,0.4)' }}>
            <Shield size={28} color="#60a5fa" />
          </div>
          <h2 className="text-2xl font-bold" style={{ color:'#f1f5f9' }}>
            {isResetMode ? t("forgotPassword") : t("login")}
          </h2>
          <p className="mt-1 text-sm" style={{ color:'#64748b' }}>
            {isResetMode ? t("resetDesc") : t("loginDesc")}
          </p>
        </div>

        {/* Status message */}
        {status.message && (
          <div className="mx-6 mt-5 p-3 rounded-xl flex items-center gap-2 text-sm"
            style={status.type === "success"
              ? { background:'rgba(16,185,129,0.15)', color:'#6ee7b7', border:'1px solid rgba(16,185,129,0.25)' }
              : { background:'rgba(220,38,38,0.15)',  color:'#fca5a5', border:'1px solid rgba(220,38,38,0.25)' }}>
            {status.type === "success" ? <CheckCircle size={16}/> : <AlertCircle size={16}/>}
            {status.message}
          </div>
        )}

        <form onSubmit={handleAuthAction} className="p-6 space-y-4">
          {/* Email */}
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color:'#94a3b8' }}>{t("email")}</label>
            <div className="relative">
              <input type="email" required value={email} onChange={e=>setEmail(e.target.value)}
                style={{...inputStyle, paddingLeft: isAr ? 14 : 42, paddingRight: isAr ? 42 : 14}}
                placeholder={t("emailPlaceholder")} dir="ltr"
                onFocus={handleFocus} onBlur={handleBlur}/>
              <Mail size={17} style={{ position:'absolute', top:'50%', transform:'translateY(-50%)',
                [isAr?'right':'left']: 13, color:'#64748b', pointerEvents:'none' }}/>
            </div>
          </div>

          {/* Password */}
          {!isResetMode && (
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color:'#94a3b8' }}>{t("password")}</label>
              <div className="relative">
                <input type={showPassword ? "text" : "password"} required value={password}
                  onChange={e=>setPassword(e.target.value)}
                  style={{...inputStyle, paddingLeft: isAr ? 42 : 42, paddingRight: isAr ? 42 : 42}}
                  placeholder="••••••••"
                  onFocus={handleFocus} onBlur={handleBlur}/>
                <Lock size={17} style={{ position:'absolute', top:'50%', transform:'translateY(-50%)',
                  [isAr?'right':'left']: 13, color:'#64748b', pointerEvents:'none' }}/>
                <button type="button" onClick={()=>setShowPassword(!showPassword)}
                  style={{ position:'absolute', top:'50%', transform:'translateY(-50%)',
                    [isAr?'left':'right']: 12, color:'#64748b', background:'none', border:'none', cursor:'pointer' }}>
                  {showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}
                </button>
              </div>
            </div>
          )}

          {/* Submit */}
          <button type="submit" disabled={loading}
            className="w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all"
            style={{ background:'#2563eb', color:'#fff', border:'none', opacity: loading ? 0.7 : 1, cursor: loading ? 'wait' : 'pointer' }}
            onMouseEnter={e=>{ if(!loading) e.currentTarget.style.background='#1d4ed8'; }}
            onMouseLeave={e=>e.currentTarget.style.background='#2563eb'}
          >
            {loading
              ? <><span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></span>{t("processing")}</>
              : isResetMode ? t("sendResetLink") : t("login")}
          </button>

          {/* Links */}
          <div className="flex flex-wrap justify-between items-center text-sm pt-1 gap-2">
            {!isResetMode ? (
              <button type="button" onClick={()=>setIsResetMode(true)}
                style={{ color:'#60a5fa', background:'none', border:'none', cursor:'pointer', fontSize:13 }}>
                {t("forgotPassword")}
              </button>
            ) : (
              <button type="button" onClick={()=>{setIsResetMode(false);setStatus({type:"",message:""});}}
                style={{ color:'#94a3b8', background:'none', border:'none', cursor:'pointer', fontSize:13, display:'flex', alignItems:'center', gap:4 }}>
                <ArrowLeft size={13} className={isAr?"rotate-180":""}/> {t("backToLogin")}
              </button>
            )}
            {!isResetMode && (
              <Link to="/register" style={{ color:'#60a5fa', textDecoration:'none', fontSize:13 }}>
                {t("createAccount")}
              </Link>
            )}
          </div>
        </form>

        {/* Warning note */}
        <div className="px-6 pb-6">
          <div className="text-xs text-center p-2.5 rounded-lg" style={{ color:'#64748b', background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.07)' }}>
            {isAr ? "⚠️ يجب تشغيل الباك إند على المنفذ 8000 لتسجيل الدخول" : "⚠️ Backend must be running on port 8000 to login"}
          </div>
        </div>
      </div>
    </div>
  );
}