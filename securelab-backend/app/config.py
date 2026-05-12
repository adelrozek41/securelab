"""
🔧 SecureLab Configuration Manager - النسخة المصححة لـ Pydantic v2
يدعم التحميل من ملف .env مع التحقق من صحة القيم
"""

# ✅ استيراد متوافق مع Pydantic v1 و v2
try:
    from pydantic_settings import BaseSettings, SettingsConfigDict
    from pydantic import Field, field_validator, HttpUrl, model_validator

    _PYDANTIC_V2 = True
except ImportError:
    from pydantic import BaseSettings, Field, validator, HttpUrl
    from typing import List, Optional

    _PYDANTIC_V2 = False

from dotenv import load_dotenv
from functools import lru_cache
import os
import sys
from typing import List, Optional

# تحميل متغيرات البيئة من ملف .env
load_dotenv()

# ✅ تعريف الكلاس متوافق مع الإصدارين
if _PYDANTIC_V2:

    class Settings(BaseSettings):
        """إعدادات التطبيق الرئيسية - Pydantic v2"""

        model_config = SettingsConfigDict(
            env_file=".env",
            env_file_encoding="utf-8",
            case_sensitive=False,
            extra="ignore",
        )

        # ==================== معلومات التطبيق ====================
        APP_NAME: str = Field(default="SecureLab API", description="اسم المشروع")
        APP_VERSION: str = Field(default="1.0.0", description="إصدار الـ API")
        DEBUG: bool = Field(default=True, description="تفعيل وضع التصحيح")
        ENVIRONMENT: str = Field(
            default="development", description="بيئة التشغيل: development/production"
        )

        # ==================== إعدادات السيرفر ====================
        HOST: str = Field(default="0.0.0.0", description="عنوان استضافة السيرفر")
        PORT: int = Field(default=8000, description="منفذ الاستماع", ge=1, le=65535)
        RELOAD: bool = Field(
            default=True, description="إعادة التحميل التلقائي أثناء التطوير"
        )

        # ==================== إعدادات CORS ====================
        FRONTEND_URL: str = Field(
            default="http://localhost:5173", description="رابط الواجهة الأمامية"
        )
        ALLOWED_ORIGINS: List[str] = Field(
            default_factory=lambda: [
                "http://localhost:5173",
                "http://127.0.0.1:5173",
                "http://localhost:3000",
            ],
            description="النطاقات المسموح لها بالاتصال",
        )

        # ==================== إعدادات Firebase ====================
        FIREBASE_PROJECT_ID: str = Field(
            default="lab-bcaf6", description="معرف مشروع فايربيس"
        )
        FIREBASE_CREDENTIALS_PATH: str = Field(
            default="./serviceAccountKey.json", description="مسار ملف مفاتيح الخدمة"
        )

        # ==================== إعدادات Cloudinary ====================
        CLOUDINARY_CLOUD_NAME: str = Field(
            default="djofmsym5", description="اسم سحابة Cloudinary"
        )
        CLOUDINARY_API_KEY: str = Field(
            default="473912377187986", description="مفتاح API لـ Cloudinary"
        )
        CLOUDINARY_API_SECRET: str = Field(
            default="fLJ0oGuysgQPNnfNRcubhedqZvE",
            description="سر API لـ Cloudinary",
            exclude=True,
        )
        CLOUDINARY_URL: str = Field(
            default="cloudinary://473912377187986:fLJ0oGuysgQPNnfNRcubhedqZvE@djofmsym5",
            description="رابط Cloudinary الكامل",
            exclude=True,
        )

        # ==================== إعدادات الفحص الأمني ====================
        SCAN_TIMEOUT: int = Field(
            default=30, description="مهلة الفحص بالثواني", ge=5, le=300
        )
        MAX_SCAN_URL_LENGTH: int = Field(
            default=500, description="أقصى طول لرابط الموقع المفحوص"
        )
        ALLOWED_SCAN_SCHEMES: List[str] = Field(
            default_factory=lambda: ["http", "https"],
            description="البروتوكولات المسموح بفحصها",
        )
        RATE_LIMIT_PER_USER: int = Field(
            default=50, description="أقصى عدد فحوصات في اليوم لكل مستخدم"
        )

        # ==================== إعدادات التقارير ====================
        REPORT_RETENTION_DAYS: int = Field(
            default=90, description="مدة حفظ التقارير بالأيام"
        )
        MAX_REPORT_SIZE_MB: int = Field(
            default=10, description="أقصى حجم للتقرير بالميجابايت"
        )

        # ✅ محددات الحقول (Validators) - Pydantic v2 Style
        @field_validator("FRONTEND_URL")
        @classmethod
        def validate_frontend_url(cls, v: str) -> str:
            """التحقق من صحة رابط الواجهة الأمامية"""
            if v and not v.startswith(("http://", "https://")):
                raise ValueError("FRONTEND_URL يجب أن يبدأ بـ http:// أو https://")
            return v.rstrip("/")

        @field_validator("ALLOWED_ORIGINS")
        @classmethod
        def validate_origins(cls, v) -> List[str]:
            """التحقق من قائمة النطاقات المسموحة"""
            if isinstance(v, str):
                return [origin.strip() for origin in v.split(",")]
            return v if isinstance(v, list) else [v]

        @field_validator("ENVIRONMENT")
        @classmethod
        def validate_environment(cls, v: str) -> str:
            """التحقق من قيمة بيئة التشغيل"""
            env_lower = v.lower()
            if env_lower not in ["development", "production", "staging", "testing"]:
                return "development"  # قيمة افتراضية آمنة
            return env_lower

        # ✅ خصائص مساعدة (Properties) - تعمل على المثيل وليس الكلاس
        @property
        def is_production(self) -> bool:
            """هل التطبيق يعمل في بيئة الإنتاج؟"""
            return self.ENVIRONMENT.lower() == "production"

        @property
        def cors_config(self) -> dict:
            """إعدادات CORS الجاهزة للاستخدام"""
            return {
                "allow_origins": (
                    self.ALLOWED_ORIGINS
                    if not self.is_production
                    else [self.FRONTEND_URL]
                ),
                "allow_credentials": True,
                "allow_methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
                "allow_headers": ["*"],
                "expose_headers": ["Content-Length", "X-Request-Id"],
            }

else:
    # ✅ fallback لـ Pydantic v1 (للتوافق مع البيئات القديمة)
    class Settings(BaseSettings):
        """إعدادات التطبيق الرئيسية - Pydantic v1"""

        class Config:
            env_file = ".env"
            env_file_encoding = "utf-8"
            case_sensitive = False

        # ==================== معلومات التطبيق ====================
        APP_NAME: str = Field(default="SecureLab API", description="اسم المشروع")
        APP_VERSION: str = Field(default="1.0.0", description="إصدار الـ API")
        DEBUG: bool = Field(default=True, description="تفعيل وضع التصحيح")
        ENVIRONMENT: str = Field(
            default="development", description="بيئة التشغيل: development/production"
        )

        # ==================== إعدادات السيرفر ====================
        HOST: str = Field(default="0.0.0.0", description="عنوان استضافة السيرفر")
        PORT: int = Field(default=8000, description="منفذ الاستماع", ge=1, le=65535)
        RELOAD: bool = Field(
            default=True, description="إعادة التحميل التلقائي أثناء التطوير"
        )

        # ==================== إعدادات CORS ====================
        FRONTEND_URL: str = Field(
            default="http://localhost:5173", description="رابط الواجهة الأمامية"
        )
        ALLOWED_ORIGINS: List[str] = Field(
            default_factory=lambda: [
                "http://localhost:5173",
                "http://127.0.0.1:5173",
                "http://localhost:3000",
            ],
            description="النطاقات المسموح لها بالاتصال",
        )

        # ==================== إعدادات Firebase ====================
        FIREBASE_PROJECT_ID: str = Field(
            default="lab-bcaf6", description="معرف مشروع فايربيس"
        )
        FIREBASE_CREDENTIALS_PATH: str = Field(
            default="./serviceAccountKey.json", description="مسار ملف مفاتيح الخدمة"
        )

        # ==================== إعدادات Cloudinary ====================
        CLOUDINARY_CLOUD_NAME: str = Field(
            default="djofmsym5", description="اسم سحابة Cloudinary"
        )
        CLOUDINARY_API_KEY: str = Field(
            default="473912377187986", description="مفتاح API لـ Cloudinary"
        )
        CLOUDINARY_API_SECRET: str = Field(
            default="fLJ0oGuysgQPNnfNRcubhedqZvE",
            description="سر API لـ Cloudinary",
            exclude=True,
        )
        CLOUDINARY_URL: str = Field(
            default="cloudinary://473912377187986:fLJ0oGuysgQPNnfNRcubhedqZvE@djofmsym5",
            description="رابط Cloudinary الكامل",
            exclude=True,
        )

        # ==================== إعدادات الفحص الأمني ====================
        SCAN_TIMEOUT: int = Field(
            default=30, description="مهلة الفحص بالثواني", ge=5, le=300
        )
        MAX_SCAN_URL_LENGTH: int = Field(
            default=500, description="أقصى طول لرابط الموقع المفحوص"
        )
        ALLOWED_SCAN_SCHEMES: List[str] = Field(
            default_factory=lambda: ["http", "https"],
            description="البروتوكولات المسموح بفحصها",
        )
        RATE_LIMIT_PER_USER: int = Field(
            default=50, description="أقصى عدد فحوصات في اليوم لكل مستخدم"
        )

        # ==================== إعدادات التقارير ====================
        REPORT_RETENTION_DAYS: int = Field(
            default=90, description="مدة حفظ التقارير بالأيام"
        )
        MAX_REPORT_SIZE_MB: int = Field(
            default=10, description="أقصى حجم للتقرير بالميجابايت"
        )

        # ✅ محددات الحقول (Validators) - Pydantic v1 Style
        @validator("FRONTEND_URL")
        def validate_frontend_url(cls, v):
            """التحقق من صحة رابط الواجهة الأمامية"""
            if v and not v.startswith(("http://", "https://")):
                raise ValueError("FRONTEND_URL يجب أن يبدأ بـ http:// أو https://")
            return v.rstrip("/")

        @validator("ALLOWED_ORIGINS")
        def validate_origins(cls, v):
            """التحقق من قائمة النطاقات المسموحة"""
            if isinstance(v, str):
                return [origin.strip() for origin in v.split(",")]
            return v

        @validator("ENVIRONMENT", pre=True)
        def validate_environment(cls, v):
            """التحقق من قيمة بيئة التشغيل"""
            if isinstance(v, str):
                env_lower = v.lower()
                if env_lower not in ["development", "production", "staging", "testing"]:
                    return "development"
                return env_lower
            return v

        # ✅ خصائص مساعدة (Properties)
        @property
        def is_production(self) -> bool:
            """هل التطبيق يعمل في بيئة الإنتاج؟"""
            return self.ENVIRONMENT.lower() == "production"

        @property
        def cors_config(self) -> dict:
            """إعدادات CORS الجاهزة للاستخدام"""
            return {
                "allow_origins": (
                    self.ALLOWED_ORIGINS
                    if not self.is_production
                    else [self.FRONTEND_URL]
                ),
                "allow_credentials": True,
                "allow_methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
                "allow_headers": ["*"],
                "expose_headers": ["Content-Length", "X-Request-Id"],
            }


# ==================== دوال مساعدة عالمية ====================


@lru_cache()
def get_settings() -> Settings:
    """
    دالة مفردة (Singleton) لجلب الإعدادات مع التخزين المؤقت
    ✅ تضمن تحميل الإعدادات مرة واحدة فقط لتحسين الأداء
    """
    return Settings()


# كائن إعدادات عالمي للاستخدام السريع
settings = get_settings()

# ==================== دوال مساعدة إضافية ====================


def get_cloudinary_config() -> dict:
    """جلب إعدادات Cloudinary كقاموس"""
    return {
        "cloud_name": settings.CLOUDINARY_CLOUD_NAME,
        "api_key": settings.CLOUDINARY_API_KEY,
        "api_secret": settings.CLOUDINARY_API_SECRET,
        "secure": True,
        "cdn_subdomain": True,
    }


def validate_scan_url(url: str) -> tuple:
    """
    التحقق من صحة رابط الفحص
    ✅ يعود بـ (صحيح/خطأ, رسالة توضيحية)
    """
    from urllib.parse import urlparse

    if not url:
        return False, "الرابط مطلوب"

    if len(url) > settings.MAX_SCAN_URL_LENGTH:
        return False, f"الرابط طويل جداً (أقصى طول: {settings.MAX_SCAN_URL_LENGTH})"

    try:
        parsed = urlparse(url)
        if parsed.scheme not in settings.ALLOWED_SCAN_SCHEMES:
            return False, f"البروتوكول غير مدعوم: {parsed.scheme}"
        if not parsed.netloc:
            return False, "الرابط غير صالح: اسم النطاق مفقود"
        return True, "صحيح"
    except Exception as e:
        return False, f"خطأ في تحليل الرابط: {str(e)}"


# طباعة معلومات التهيئة عند الاستيراد (لأغراض التصحيح فقط)
if settings.DEBUG and __name__ != "__main__":
    print(f"🔧 Loaded settings for {settings.APP_NAME} v{settings.APP_VERSION}")
    print(f"🌐 Environment: {settings.ENVIRONMENT.upper()}")
    print(f"🔥 Firebase Project: {settings.FIREBASE_PROJECT_ID}")
    print(f"☁️  Cloudinary: {settings.CLOUDINARY_CLOUD_NAME}")
