"""
SecureLab Backend Package
🔐 Web Vulnerability Scanner API with Firebase & Cloudinary Integration
"""

__version__ = "1.0.0"
__author__ = "Adei Rozek"
__email__ = "adelrozek26@gmail.com"

# تعريفات ثابتة مشتركة
APP_NAME = "SecureLab API"
API_PREFIX = "/api"
TAGS_METADATA = [
    {"name": "auth", "description": "عمليات المصادقة وإدارة المستخدمين"},
    {"name": "scanner", "description": "فحص الثغرات الأمنية (SQLi, XSS)"},
    {"name": "users", "description": "إدارة ملفات المستخدمين والتقارير"},
    {"name": "media", "description": "رفع وإدارة الملفات عبر Cloudinary"},
    {"name": "education", "description": "المحتوى التعليمي والتوعية الأمنية"},
]


# دالة مساعدة للتحقق من صحة الروابط
def is_valid_url(url: str) -> bool:
    """التحقق من أن الرابط بصيغة صحيحة"""
    from urllib.parse import urlparse

    try:
        result = urlparse(url)
        return result.scheme in ["http", "https"] and bool(result.netloc)
    except:
        return False


# دالة مساعدة لتنسيق التواريخ
def format_timestamp(timestamp) -> str:
    """تنسيق طابع زمني لعرضه في الواجهة"""
    if hasattr(timestamp, "strftime"):
        return timestamp.strftime("%Y-%m-%d %H:%M:%S")
    return str(timestamp)
