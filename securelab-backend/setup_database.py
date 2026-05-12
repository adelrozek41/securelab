"""
🔧 SecureLab Database Setup Script - النسخة المصححة
ينشئ حساب الأدمن، مستخدمين تجريبيين، وبيانات وهمية في Firestore
"""

import os
import json
import requests
import firebase_admin
from firebase_admin import credentials, firestore, auth
from datetime import datetime, timedelta
import random

# ==================== إعدادات الأدمن ====================
ADMIN_EMAIL = "adelrozek26@gmail.com"
ADMIN_PASSWORD = "adelrozek@55"
ADMIN_NAME = "مدير النظام"

# مشروعك من Firebase Console
FIREBASE_CONFIG = {
    "apiKey": "AIzaSyAoN31oKE5S5AYXdsdSSz3e5eCDMEnARTg",
    "projectId": "lab-bcaf6",
    "authDomain": "lab-bcaf6.firebaseapp.com",
    "storageBucket": "lab-bcaf6.firebasestorage.app",
    "messagingSenderId": "271920112859",
    "appId": "1:271920112859:web:7fb3cfc3318f983e5498fe",
}


# ==================== تهيئة Firebase Admin ====================
def init_firebase():
    """تهيئة اتصال الأدمن مع فايربيس"""
    cred_path = "./serviceAccountKey.json"
    if not os.path.exists(cred_path):
        print(f"❌ خطأ: ملف {cred_path} غير موجود!")
        print(
            "💡 حمّل الملف من: Firebase Console > Settings > Service Accounts > Generate New Private Key"
        )
        return False

    if not firebase_admin._apps:
        cred = credentials.Certificate(cred_path)
        firebase_admin.initialize_app(cred)
        print("✅ تم تهيئة Firebase Admin SDK")
    return True


# ==================== إنشاء المستخدم عبر REST API ====================
def create_user_with_password(email, password, display_name, is_admin=False):
    """إنشاء مستخدم في Firebase Auth باستخدام REST API"""
    url = f"https://identitytoolkit.googleapis.com/v1/accounts:signUp?key={FIREBASE_CONFIG['apiKey']}"

    payload = {"email": email, "password": password, "returnSecureToken": True}

    try:
        response = requests.post(url, json=payload, timeout=10)
        result = response.json()

        if "error" in result:
            if (
                result["error"]["code"] == 400
                and "EMAIL_EXISTS" in result["error"]["message"]
            ):
                print(f"⚠️ المستخدم {email} موجود بالفعل")
                # جلب الـ UID من القائمة الحالية
                for user in auth.list_users().iterate_all():
                    if user.email == email:
                        return user.uid
            else:
                print(f"❌ خطأ في إنشاء المستخدم: {result['error']['message']}")
                return None
        else:
            uid = result["localId"]
            print(f"✅ تم إنشاء المستخدم: {email} (UID: {uid})")
            return uid
    except Exception as e:
        print(f"❌ خطأ في الاتصال: {e}")
        return None


# ==================== إنشاء مستند المستخدم في Firestore ====================
def create_user_document(uid, email, name, role="user", extra_data=None):
    """إنشاء أو تحديث مستند المستخدم في Firestore"""
    db = firestore.client()
    user_ref = db.collection("users").document(uid)

    user_data = {
        "uid": uid,
        "email": email,
        "name": name,
        "role": role,
        "createdAt": firestore.SERVER_TIMESTAMP,  # ✅ هذا صحيح
        "lastLogin": firestore.SERVER_TIMESTAMP,
        "scanCount": 0,
        "totalVulnerabilities": 0,
        "isActive": True,
        "preferences": {"language": "ar", "notifications": True, "theme": "light"},
    }

    if extra_data:
        user_data.update(extra_data)

    user_ref.set(user_data, merge=True)
    print(f"📄 تم إنشاء مستند المستخدم في Firestore: {name} ({role})")
    return user_data


# ==================== إنشاء بيانات تجريبية للفحص ====================
def create_sample_scan_history(uid, db):
    """إنشاء سجل فحوصات وهمي للمستخدم"""
    sample_scans = [
        {
            "url": "https://test-vulnerable-site.com/login",
            "timestamp": datetime.now() - timedelta(days=1),  # ✅ datetime عادي
            "vulnerabilitiesFound": 2,
            "details": [
                {
                    "type": "SQL Injection",
                    "severity": "high",
                    "description": "Input not sanitized",
                    "fix": "Use prepared statements",
                },
                {
                    "type": "XSS",
                    "severity": "medium",
                    "description": "Output not encoded",
                    "fix": "Apply HTML encoding",
                },
            ],
        },
        {
            "url": "https://my-portfolio.dev",
            "timestamp": datetime.now() - timedelta(days=3),
            "vulnerabilitiesFound": 0,
            "details": [],
        },
        {
            "url": "https://demo-ecommerce.test",
            "timestamp": datetime.now() - timedelta(days=7),
            "vulnerabilitiesFound": 1,
            "details": [
                {
                    "type": "Missing Security Headers",
                    "severity": "low",
                    "description": "CSP header not set",
                    "fix": "Add Content-Security-Policy header",
                }
            ],
        },
    ]

    user_ref = db.collection("users").document(uid)
    for scan in sample_scans:
        user_ref.update(
            {
                "scanHistory": firestore.ArrayUnion([scan]),
                "lastScan": firestore.SERVER_TIMESTAMP,
            }
        )

    print(f"📊 تم إضافة {len(sample_scans)} فحوصات تجريبية للمستخدم")


# ==================== إنشاء محتوى تعليمي في قاعدة البيانات ====================
def create_education_content(db):
    """إنشاء وثائق المحتوى التعليمي (للعرض الديناميكي لاحقاً)"""
    education_ref = db.collection("education")

    topics = [
        {
            "id": "cyber-basics",
            "title_ar": "ما هو الأمن السيبراني؟",
            "title_en": "What is Cybersecurity?",
            "content_ar": "هو مجموعة الممارسات والتقنيات المصممة لحماية الشبكات والأجهزة والبيانات...",
            "content_en": "A set of practices designed to protect networks and data...",
            "icon": "Shield",
            "order": 1,
        },
        {
            "id": "sqli",
            "title_ar": "ثغرة حقن الـ SQL",
            "title_en": "SQL Injection Vulnerability",
            "content_ar": "يحدث عندما يتمكن المهاجم من إدخال أوامر SQL خبيثة...",
            "content_en": "Occurs when attacker inserts malicious SQL commands...",
            "severity": "high",
            "icon": "Database",
            "order": 2,
        },
        {
            "id": "xss",
            "title_ar": "ثغرة البرمجة عبر المواقع (XSS)",
            "title_en": "Cross-Site Scripting (XSS)",
            "content_ar": "تسمح للمهاجم بحقن نصوص برمجية خبيثة في صفحات الويب...",
            "content_en": "Allows attackers to inject malicious scripts into web pages...",
            "severity": "medium",
            "icon": "Code",
            "order": 3,
        },
    ]

    for topic in topics:
        education_ref.document(topic["id"]).set(topic)

    print(f"📚 تم إنشاء {len(topics)} مواضيع تعليمية في Firestore")


# ==================== إنشاء سجلات الدخول الوهمية ====================
def create_login_logs(uid, db):
    """إنشاء سجلات دخول وهمية للعرض في الملف الشخصي"""
    logs_ref = db.collection("loginLogs")

    devices = ["Chrome on Windows", "Firefox on Linux", "Safari on macOS", "Mobile App"]
    ips = ["192.168.1.100", "10.0.0.50", "172.16.0.25", "203.0.113.45"]

    for i in range(5):
        # ✅ التصحيح: استخدام datetime عادي (Firebase يحوله تلقائياً)
        log_timestamp = datetime.now() - timedelta(
            days=random.randint(0, 30), hours=random.randint(0, 23)
        )

        log_data = {
            "userId": uid,
            "timestamp": log_timestamp,  # ✅ Firebase يتعامل مع datetime تلقائياً
            "ip": random.choice(ips),
            "device": random.choice(devices),
            "status": "success",
            "location": "Cairo, Egypt",
        }
        logs_ref.add(log_data)

    print("🔐 تم إنشاء سجلات دخول تجريبية")


# ==================== الدالة الرئيسية ====================
def main():
    print("🚀 بدء إعداد قاعدة بيانات SecureLab...\n")

    # 1. تهيئة Firebase
    if not init_firebase():
        return

    db = firestore.client()

    # 2. إنشاء حساب الأدمن
    print("\n👤 جاري إنشاء حساب الأدمن...")
    admin_uid = create_user_with_password(ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME)

    if admin_uid:
        create_user_document(
            uid=admin_uid,
            email=ADMIN_EMAIL,
            name=ADMIN_NAME,
            role="admin",
            extra_data={
                "isAdmin": True,
                "permissions": ["manage_users", "view_all_scans", "export_reports"],
                "bio": "مدير نظام SecureLab - مسؤول عن الأمن والصيانة",
            },
        )
        create_sample_scan_history(admin_uid, db)
        create_login_logs(admin_uid, db)

    # 3. إنشاء مستخدمين تجريبيين
    print("\n👥 جاري إنشاء مستخدمين تجريبيين...")
    test_users = [
        {
            "email": "user1@test.com",
            "password": "Test@123",
            "name": "أحمد محمد",
            "role": "user",
        },
        {
            "email": "developer@test.com",
            "password": "Dev@456",
            "name": "سارة علي",
            "role": "user",
        },
        {
            "email": "security@test.com",
            "password": "Sec@789",
            "name": "محمد خالد",
            "role": "user",
        },
    ]

    for user in test_users:
        uid = create_user_with_password(user["email"], user["password"], user["name"])
        if uid:
            create_user_document(uid, user["email"], user["name"], user["role"])
            create_sample_scan_history(uid, db)

    # 4. إنشاء المحتوى التعليمي
    print("\n📚 جاري إنشاء المحتوى التعليمي...")
    create_education_content(db)

    # 5. إنشاء إعدادات النظام
    print("\n⚙️ جاري إنشاء إعدادات النظام...")
    db.collection("settings").document("app_config").set(
        {
            "version": "1.0.0",
            "maintenanceMode": False,
            "allowedScanDomains": ["*"],  # * يعني كل النطاقات (للتجربة فقط)
            "maxScansPerDay": 50,
            "reportRetentionDays": 90,
            "updatedAt": firestore.SERVER_TIMESTAMP,
        }
    )

    # 6. طباعة ملخص
    print("\n" + "=" * 60)
    print("✅ اكتمل إعداد قاعدة البيانات بنجاح!")
    print("=" * 60)
    print(f"\n🔑 بيانات تسجيل دخول الأدمن:")
    print(f"   📧 البريد: {ADMIN_EMAIL}")
    print(f"   🔑 كلمة المرور: {ADMIN_PASSWORD}")
    print(f"\n👥 مستخدمين تجريبيين:")
    for user in test_users:
        print(f"   • {user['email']} / {user['password']}")
    print(f"\n🌐 روابط مفيدة:")
    print(f"   • الواجهة الأمامية: http://localhost:5173")
    print(f"   • واجهة الـ API: http://localhost:8000/docs")
    print(
        f"   • Firebase Console: https://console.firebase.google.com/project/lab-bcaf6"
    )
    print("=" * 60)


if __name__ == "__main__":
    main()
