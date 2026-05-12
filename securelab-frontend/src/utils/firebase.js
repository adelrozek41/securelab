// src/utils/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged } from "firebase/auth";
import { getFirestore, doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, orderBy, limit, arrayUnion, serverTimestamp } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// ✅ مفاتيح مشروعك الحقيقية من Firebase Console
const firebaseConfig = {
  apiKey: "AIzaSyAoN31oKE5S5AYXdsdSSz3e5eCDMEnARTg",
  authDomain: "lab-bcaf6.firebaseapp.com",
  projectId: "lab-bcaf6",
  storageBucket: "lab-bcaf6.firebasestorage.app",
  messagingSenderId: "271920112859",
  appId: "1:271920112859:web:7fb3cfc3318f983e5498fe",
  measurementId: "G-VS0XD9DECR"
};

// تهيئة التطبيق
const app = initializeApp(firebaseConfig);

// تصدير الخدمات
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();

// دالة تسجيل الدخول بـ Google
export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Google Sign-In Error:", error);
    throw error;
  }
};

// دالة مساعدة للتحقق من حالة المستخدم
export const onAuthStateChange = (callback) => {
  return onAuthStateChanged(auth, callback);
};