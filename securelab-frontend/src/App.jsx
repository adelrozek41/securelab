import { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { onAuthStateChanged } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { I18nextProvider } from 'react-i18next'
import { useTranslation } from 'react-i18next'
import i18n from './utils/i18n'
import { auth, db } from './utils/firebase'
import './App.css'

import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Scanner from './pages/Scanner'
import Profile from './pages/Profile'
import Education from './pages/Education'
import HowToUse from './pages/HowToUse'
import AdminPanel from './pages/AdminPanel'
import Navbar from './components/Navbar'

export default function App() {
  const [user, setUser] = useState(null)
  const [userRole, setUserRole] = useState('user')
  const [loading, setLoading] = useState(true)
  const { i18n: i18nInstance } = useTranslation()

  useEffect(() => {
    const syncDir = () => {
      const dir = i18nInstance.language === 'ar' ? 'rtl' : 'ltr'
      document.documentElement.dir = dir
      document.documentElement.lang = i18nInstance.language
    }
    syncDir()
    i18nInstance.on('languageChanged', syncDir)
    return () => i18nInstance.off('languageChanged', syncDir)
  }, [i18nInstance])

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser)
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid))
          setUserRole(userDoc.exists() ? userDoc.data().role || 'user' : 'user')
        } catch (error) { console.warn(error) }
      } else {
        setUser(null)
        setUserRole('user')
      }
      setLoading(false)
    })
    return () => unsubscribe()
  }, [])

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center"
        style={{ background: 'linear-gradient(135deg,#0a1628 0%,#0d1f3c 60%,#0a1628 100%)' }}>
        <div className="flex flex-col items-center gap-4">
          {/* Shield icon */}
          <div style={{
            width: 56, height: 56,
            background: 'rgba(37,99,235,0.2)',
            border: '1px solid rgba(37,99,235,0.4)',
            borderRadius: 16,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
          </div>
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent"></div>
        </div>
      </div>
    )
  }

  return (
    <I18nextProvider i18n={i18n}>
      <Router>
        {/* الخلفية الداكنة الثابتة */}
        <div className="flex min-h-screen flex-col text-slate-100"
          style={{ background: 'linear-gradient(135deg,#0a1628 0%,#0d1f3c 60%,#0a1628 100%)', backgroundAttachment: 'fixed' }}>
          <Navbar user={user} userRole={userRole} />
          <main className="flex-grow">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login"    element={!user ? <Login />    : <Navigate to="/" replace />} />
              <Route path="/register" element={!user ? <Register /> : <Navigate to="/" replace />} />
              <Route path="/education"  element={<Education />} />
              <Route path="/how-to-use" element={<HowToUse />} />
              <Route path="/dashboard" element={user ? <Dashboard />  : <Navigate to="/login" replace />} />
              <Route path="/scan"      element={user ? <Scanner />    : <Navigate to="/login" replace />} />
              <Route path="/profile"   element={user ? <Profile />    : <Navigate to="/login" replace />} />
              <Route path="/admin"     element={user && userRole === 'admin' ? <AdminPanel /> : <Navigate to="/" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          {/* Footer داكن */}
          <footer style={{ borderTop: '1px solid rgba(255,255,255,0.07)', background: 'rgba(0,0,0,0.3)' }}
            className="py-5 text-center text-sm"
            style2={{ color: '#64748b' }}>
            <span style={{ color: '#64748b' }}>
              © {new Date().getFullYear()} SecureLab. {i18nInstance.language === 'ar' ? 'جميع الحقوق محفوظة.' : 'All rights reserved.'}
            </span>
          </footer>
        </div>
      </Router>
    </I18nextProvider>
  )
}