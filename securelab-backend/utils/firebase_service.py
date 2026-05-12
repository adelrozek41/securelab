"""
🔐 Firebase Service Layer - SecureLab Backend
وظائف موحدة للتعامل مع Firebase Admin SDK
"""

import firebase_admin
from firebase_admin import credentials, auth, firestore
from app.config import settings
import os

# ==================== تهيئة Firebase مرة واحدة ====================
def init_firebase_admin():
    """تهيئة تطبيق فايربيس للأدمن (تُستدعى تلقائياً عند الاستيراد)"""
    if not firebase_admin._apps:
        cred_path = settings.FIREBASE_CREDENTIALS_PATH
        if not os.path.isabs(cred_path):
            cred_path = os.path.join(os.getcwd(), cred_path)
        if os.path.exists(cred_path):
            cred = credentials.Certificate(cred_path)
            firebase_admin.initialize_app(cred, {
                'projectId': settings.FIREBASE_PROJECT_ID,
            })
            print(f"✅ Firebase Admin initialized: {settings.FIREBASE_PROJECT_ID}")
        else:
            print(f"⚠️ Warning: Firebase credentials not found at {cred_path}")
            print("💡 Download from: Firebase Console > Project Settings > Service Accounts")

# تهيئة تلقائية عند استيراد الملف
init_firebase_admin()

# كائنات جاهزة للاستخدام
db = firestore.client()

# ==================== دوال المصادقة ====================

def verify_token(id_token: str) -> dict:
    """
    التحقق من توكن Firebase ID Token
    ✅ يعود بـ decoded token أو يثير استثناء
    """
    try:
        decoded_token = auth.verify_id_token(id_token)
        return decoded_token
    except auth.ExpiredIdTokenError:
        raise ValueError("Token has expired")
    except auth.InvalidIdTokenError:
        raise ValueError("Token is invalid")
    except auth.RevokedIdTokenError:
        raise ValueError("Token has been revoked")
    except Exception as e:
        raise ValueError(f"Token verification failed: {str(e)}")


def get_user_by_uid(uid: str) -> dict | None:
    """جلب بيانات المستخدم الأساسية من Firebase Auth"""
    try:
        user_record = auth.get_user(uid)
        return {
            "uid": user_record.uid,
            "email": user_record.email,
            "name": user_record.display_name,
            "photo_url": user_record.photo_url,
            "email_verified": user_record.email_verified,
            "created_at": user_record.user_metadata.creation_timestamp,
            "last_login": user_record.user_metadata.last_sign_in_timestamp,
        }
    except auth.UserNotFoundError:
        return None
    except Exception as e:
        print(f"Error fetching user: {e}")
        return None

# ==================== دوال Firestore ====================

def get_user_data(uid: str) -> dict | None:
    """جلب مستند المستخدم من Firestore مع دمج بيانات Auth"""
    try:
        doc_ref = db.collection("users").document(uid)
        doc = doc_ref.get()

        if doc.exists:
            user_data = doc.to_dict()
            # دمج مع بيانات Auth إذا وجدت
            auth_data = get_user_by_uid(uid)
            if auth_data:
                user_data.update({
                    "email": auth_data.get("email", user_data.get("email")),
                    "photo_url": auth_data.get("photo_url", user_data.get("photo_url")),
                })
            return user_data
        return None
    except Exception as e:
        print(f"Error fetching user data from Firestore: {e}")
        return None


def save_scan_result(uid: str, scan_data: dict) -> bool:
    """
    حفظ نتيجة فحص في سجل المستخدم
    ✅ يُحدّث الإحصائيات ويضيف للسجل التاريخي
    """
    try:
        user_ref = db.collection("users").document(uid)

        # تحديث الإحصائيات الرئيسية
        update_data = {
            "lastScan": firestore.SERVER_TIMESTAMP,
            "scanCount": firestore.Increment(1),
        }

        # إضافة للسجل التاريخي
        if "vulnerabilitiesFound" in scan_data:
            update_data["totalVulnerabilities"] = firestore.Increment(
                scan_data["vulnerabilitiesFound"]
            )

        # تحديث المستخدم
        user_ref.update(update_data)

        # إضافة الفحص لمجموعة scans الفرعية
        scans_ref = user_ref.collection("scans")
        import time
        scan_id = scan_data.get("scanId", f"scan_{int(time.time())}")
        scans_ref.document(scan_id).set(scan_data)

        return True
    except Exception as e:
        print(f"Error saving scan result: {e}")
        return False


def log_security_event(event_data: dict) -> str | None:
    """تسجيل حدث أمني (دخول، تغيير كلمة مرور، إلخ)"""
    try:
        logs_ref = db.collection("securityLogs")
        event_doc = logs_ref.add({
            "userId": event_data["userId"],
            "action": event_data["action"],
            "timestamp": firestore.SERVER_TIMESTAMP,
            "ip": event_data.get("ip", "unknown"),
            "device": event_data.get("device", "unknown"),
            "success": event_data.get("success", True),
            "details": event_data.get("details", {}),
        })
        return event_doc[1].id
    except Exception as e:
        print(f"Error logging security event: {e}")
        return None

# ==================== دوال مساعدة إضافية ====================

def batch_update_user_stats(uid: str, stats: dict) -> bool:
    """تحديث إحصائيات المستخدم بشكل مجمع"""
    try:
        user_ref = db.collection("users").document(uid)
        user_ref.update(stats)
        return True
    except Exception:
        return False


def get_collection_stats(collection_name: str) -> dict:
    """جلب إحصائيات عامة عن مجموعة في Firestore"""
    try:
        col_ref = db.collection(collection_name)
        docs = list(col_ref.stream())
        return {
            "count": len(docs),
            "sample_fields": list(docs[0].to_dict().keys()) if docs else []
        }
    except Exception:
        return {"count": 0, "sample_fields": []}