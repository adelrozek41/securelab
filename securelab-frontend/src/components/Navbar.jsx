import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { auth } from '../utils/firebase';
import { signOut } from 'firebase/auth';
import LanguageToggle from './LanguageToggle';
import { Shield, LayoutDashboard, Search, BookOpen, HelpCircle, ShieldCheck, LogOut, Menu, X, User } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function Navbar({ user, userRole = 'user' }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const dir = i18n.language === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => { document.documentElement.dir = dir; }, [dir]);

  const handleLogout = async () => {
    try { await signOut(auth); navigate('/'); } catch (e) { console.error(e); }
  };

  const isActive = (path) => location.pathname === path;

  const authLinks = [
    { path: '/dashboard', label: t('dashboard') || 'لوحة التحكم', icon: <LayoutDashboard size={16} /> },
    { path: '/scan',      label: t('scanner')   || 'الفحص',        icon: <Search size={16} /> },
    { path: '/education', label: t('education') || 'التوعية',       icon: <BookOpen size={16} /> },
    { path: '/how-to-use',label: t('howToUse')  || 'كيفية الاستخدام', icon: <HelpCircle size={16} /> },
    ...(userRole === 'admin' ? [{ path: '/admin', label: t('adminPanel') || 'الأدمن', icon: <ShieldCheck size={16} /> }] : []),
  ];

  const publicLinks = [
    { path: '/education',  label: t('education') || 'التوعية',          icon: <BookOpen size={16} /> },
    { path: '/how-to-use', label: t('howToUse')  || 'كيفية الاستخدام',  icon: <HelpCircle size={16} /> },
  ];

  const currentLinks = user ? authLinks : publicLinks;

  /* ─── styles ─── */
  const navStyle = {
    background: 'rgba(10,22,40,0.92)',
    backdropFilter: 'blur(12px)',
    borderBottom: '1px solid rgba(255,255,255,0.08)',
    position: 'sticky', top: 0, zIndex: 50,
  };
  const linkBase = {
    display: 'flex', alignItems: 'center', gap: 6,
    padding: '6px 12px', borderRadius: 8,
    fontSize: 13, fontWeight: 500,
    transition: 'all 0.15s',
    textDecoration: 'none',
  };
  const activeLinkStyle = {
    ...linkBase,
    background: 'rgba(37,99,235,0.2)',
    color: '#60a5fa',
    border: '1px solid rgba(37,99,235,0.35)',
  };
  const inactiveLinkStyle = {
    ...linkBase,
    color: '#94a3b8',
    border: '1px solid transparent',
  };

  const mobileLinkBase = {
    display: 'flex', alignItems: 'center', gap: 10,
    padding: '10px 12px', borderRadius: 10,
    fontSize: 14, fontWeight: 500,
    textDecoration: 'none', transition: 'all 0.15s',
  };

  return (
    <nav dir={dir} style={navStyle}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">

          {/* الشعار */}
          <Link to={user ? '/dashboard' : '/'} style={{ display:'flex', alignItems:'center', gap:8, textDecoration:'none' }}>
            <div style={{
              width: 36, height: 36,
              background: 'rgba(37,99,235,0.2)',
              border: '1px solid rgba(37,99,235,0.4)',
              borderRadius: 10,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Shield size={20} color="#60a5fa" />
            </div>
            <span style={{ fontSize: 18, fontWeight: 700, color: '#f1f5f9', letterSpacing: '-0.3px' }}>
              {t('appName') || 'SecureLab'}
            </span>
          </Link>

          {/* روابط سطح المكتب */}
          <div className="hidden md:flex items-center gap-1">
            {currentLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                style={isActive(link.path) ? activeLinkStyle : inactiveLinkStyle}
                onMouseEnter={e => { if (!isActive(link.path)) { e.currentTarget.style.color='#f1f5f9'; e.currentTarget.style.background='rgba(255,255,255,0.06)'; } }}
                onMouseLeave={e => { if (!isActive(link.path)) { e.currentTarget.style.color='#94a3b8'; e.currentTarget.style.background='transparent'; } }}
              >
                {link.icon}
                <span>{link.label}</span>
              </Link>
            ))}
          </div>

          {/* الجانب الأيمن */}
          <div className="flex items-center gap-2">
            <LanguageToggle />

            {user ? (
              <>
                <Link to="/profile" className="hidden md:flex items-center gap-1 px-3 py-2 rounded-lg transition"
                  style={{ color:'#94a3b8', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.08)', textDecoration:'none', fontSize:13 }}
                  onMouseEnter={e => { e.currentTarget.style.color='#60a5fa'; e.currentTarget.style.borderColor='rgba(37,99,235,0.4)'; }}
                  onMouseLeave={e => { e.currentTarget.style.color='#94a3b8'; e.currentTarget.style.borderColor='rgba(255,255,255,0.08)'; }}
                >
                  <User size={15} />
                </Link>
                <button onClick={handleLogout} className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition"
                  style={{ color:'#fca5a5', background:'rgba(220,38,38,0.1)', border:'1px solid rgba(220,38,38,0.2)' }}
                  onMouseEnter={e => { e.currentTarget.style.background='rgba(220,38,38,0.2)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background='rgba(220,38,38,0.1)'; }}
                >
                  <LogOut size={15} />
                  <span>{t('logout') || 'خروج'}</span>
                </button>
              </>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Link to="/login" style={{ color:'#94a3b8', padding:'6px 14px', fontSize:13, fontWeight:500, textDecoration:'none',
                  border:'1px solid rgba(255,255,255,0.1)', borderRadius:8, transition:'all 0.15s' }}
                  onMouseEnter={e => { e.currentTarget.style.color='#f1f5f9'; e.currentTarget.style.borderColor='rgba(255,255,255,0.2)'; }}
                  onMouseLeave={e => { e.currentTarget.style.color='#94a3b8'; e.currentTarget.style.borderColor='rgba(255,255,255,0.1)'; }}
                >
                  {t('login') || 'دخول'}
                </Link>
                <Link to="/register" style={{ background:'#2563eb', color:'#fff', padding:'6px 16px', fontSize:13, fontWeight:600,
                  textDecoration:'none', borderRadius:8, transition:'background 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.background='#1d4ed8'}
                  onMouseLeave={e => e.currentTarget.style.background='#2563eb'}
                >
                  {t('register') || 'حساب جديد'}
                </Link>
              </div>
            )}

            {/* زر الموبايل */}
            <button onClick={() => setIsOpen(!isOpen)} className="md:hidden p-2 rounded-lg"
              style={{ color:'#94a3b8', background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.08)' }}>
              {isOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {/* قائمة الموبايل */}
      {isOpen && (
        <div className="md:hidden px-4 py-3 space-y-1"
          style={{ background:'rgba(6,14,26,0.98)', borderTop:'1px solid rgba(255,255,255,0.07)' }}>
          {currentLinks.map((link) => (
            <Link key={link.path} to={link.path}
              onClick={() => setIsOpen(false)}
              style={isActive(link.path)
                ? { ...mobileLinkBase, background:'rgba(37,99,235,0.2)', color:'#60a5fa', border:'1px solid rgba(37,99,235,0.3)' }
                : { ...mobileLinkBase, color:'#94a3b8', border:'1px solid transparent' }
              }>
              {link.icon} <span>{link.label}</span>
            </Link>
          ))}
          {user ? (
            <>
              <Link to="/profile" onClick={() => setIsOpen(false)}
                style={{ ...mobileLinkBase, color:'#94a3b8', border:'1px solid transparent' }}>
                <User size={16} /> {t('myProfile') || 'ملفي الشخصي'}
              </Link>
              <button onClick={() => { handleLogout(); setIsOpen(false); }}
                style={{ ...mobileLinkBase, width:'100%', color:'#fca5a5', background:'rgba(220,38,38,0.1)', border:'1px solid rgba(220,38,38,0.2)', cursor:'pointer' }}>
                <LogOut size={16} /> {t('logout') || 'خروج'}
              </button>
            </>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:6, paddingTop:8, borderTop:'1px solid rgba(255,255,255,0.07)' }}>
              <Link to="/login" onClick={() => setIsOpen(false)}
                style={{ textAlign:'center', color:'#94a3b8', padding:'9px', border:'1px solid rgba(255,255,255,0.1)', borderRadius:8, textDecoration:'none', fontSize:14 }}>
                {t('login') || 'دخول'}
              </Link>
              <Link to="/register" onClick={() => setIsOpen(false)}
                style={{ textAlign:'center', background:'#2563eb', color:'#fff', padding:'9px', borderRadius:8, textDecoration:'none', fontSize:14, fontWeight:600 }}>
                {t('register') || 'حساب جديد'}
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}