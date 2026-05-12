"""
SecureLab Backend - Main Application Entry Point v3
FastAPI + Firebase + Cloudinary + Security Scanner
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from datetime import datetime
import sys
import os
import traceback

# ✅ إضافة مسار المشروع لـ sys.path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import firebase_admin
from firebase_admin import credentials, firestore
import cloudinary
import cloudinary.api

from app.config import settings, get_settings
from app import __version__, TAGS_METADATA

# ── Rate Limiting (slowapi) ──
HAS_RATE_LIMITER = False
limiter = None
try:
    from slowapi import Limiter, _rate_limit_exceeded_handler
    from slowapi.util import get_remote_address
    from slowapi.errors import RateLimitExceeded
    from slowapi.middleware import SlowAPIMiddleware
    limiter = Limiter(key_func=get_remote_address, enabled=True)
    HAS_RATE_LIMITER = True
except ImportError:
    pass
except Exception as e:
    print(f"⚠️ slowapi init warning: {e}")

# ── Caching ──
HAS_CACHE = False
_app_cache = {}
try:
    from cachetools import TTLCache
    _app_cache = TTLCache(maxsize=500, ttl=300)
    HAS_CACHE = True
except ImportError:
    pass

# ── URL Validation ──
HAS_VALIDATORS = False
url_validators = None
try:
    import validators as url_validators
    HAS_VALIDATORS = True
except ImportError:
    pass

# ── SSL / DNS / WHOIS / ReportLab / Throttle ──
HAS_OPENSSL = False
HAS_DNS = False
HAS_WHOIS = False
HAS_REPORTLAB = False
HAS_THROTTLE = False

try:
    import OpenSSL; HAS_OPENSSL = True
except ImportError:
    pass
try:
    import dns.resolver; HAS_DNS = True
except ImportError:
    pass
try:
    import whois; HAS_WHOIS = True
except ImportError:
    pass
try:
    from reportlab.platypus import SimpleDocTemplate; HAS_REPORTLAB = True
except ImportError:
    pass
try:
    from asyncio_throttle import Throttler; HAS_THROTTLE = True
except ImportError:
    pass


# ==================== Lifespan ====================
@asynccontextmanager
async def lifespan(app: FastAPI):
    print(f"🚀 Starting {settings.APP_NAME} v{__version__}...")

    # Firebase
    try:
        if not firebase_admin._apps:
            cred_path = settings.FIREBASE_CREDENTIALS_PATH
            if not os.path.isabs(cred_path):
                cred_path = os.path.join(os.getcwd(), cred_path)
            if os.path.exists(cred_path):
                cred = credentials.Certificate(cred_path)
                firebase_admin.initialize_app(cred, {"projectId": settings.FIREBASE_PROJECT_ID})
                print(f"✅ Firebase Admin initialized: {settings.FIREBASE_PROJECT_ID}")
            else:
                print(f"⚠️ Firebase credentials not found at: {cred_path}")
                print(f"   CWD: {os.getcwd()}")
    except Exception as e:
        print(f"⚠️ Firebase init warning: {e}")

    # Cloudinary
    try:
        cloudinary.config(
            cloud_name=settings.CLOUDINARY_CLOUD_NAME,
            api_key=settings.CLOUDINARY_API_KEY,
            api_secret=settings.CLOUDINARY_API_SECRET,
            secure=True,
        )
        print(f"✅ Cloudinary initialized: {settings.CLOUDINARY_CLOUD_NAME}")
    except Exception as e:
        print(f"⚠️ Cloudinary init warning: {e}")

    print(f"🌐 Server: http://{settings.HOST}:{settings.PORT}")
    print(f"📚 Docs:   http://localhost:{settings.PORT}/docs")
    print("-" * 60)

    yield

    print("🔌 Shutting down SecureLab API...")
    if HAS_CACHE and hasattr(_app_cache, "clear"):
        _app_cache.clear()


# ==================== FastAPI App ====================
app = FastAPI(
    title=settings.APP_NAME,
    description="Automated Web Vulnerability Scanner & Cybersecurity Education Platform",
    version=__version__,
    debug=settings.DEBUG,
    lifespan=lifespan,
    openapi_tags=TAGS_METADATA,
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
)

# Rate Limiter
if HAS_RATE_LIMITER and limiter is not None:
    try:
        app.state.limiter = limiter
        app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
        app.add_middleware(SlowAPIMiddleware)
    except Exception as e:
        print(f"⚠️ Rate limiter middleware warning: {e}")

# CORS
app.add_middleware(CORSMiddleware, **settings.cors_config)


# Logging middleware
@app.middleware("http")
async def log_requests(request: Request, call_next):
    import time
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    if process_time > 1.0:
        print(f"⏱️ Slow: {request.method} {request.url.path} - {process_time:.2f}s")
    return response


# Security headers
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


# ==================== Error Handlers ====================
@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "error": {
                "code": exc.status_code,
                "message": exc.detail,
                "path": request.url.path,
            },
        },
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = [
        {"field": ".".join(map(str, e["loc"])), "message": e["msg"], "type": e["type"]}
        for e in exc.errors()
    ]
    return JSONResponse(
        status_code=422,
        content={
            "success": False,
            "error": {"code": 422, "message": "Validation failed", "errors": errors},
        },
    )


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    if settings.DEBUG:
        traceback.print_exc()
        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "error": {
                    "code": 500,
                    "message": str(exc),
                    "debug": exc.__class__.__name__,
                },
            },
        )
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "error": {"code": 500, "message": "An unexpected error occurred."},
        },
    )


# ==================== Base Routes ====================
@app.get("/", tags=["root"])
async def root():
    return {
        "success": True,
        "message": f"Welcome to {settings.APP_NAME}",
        "version": __version__,
        "environment": settings.ENVIRONMENT,
        "docs": "/docs" if settings.DEBUG else None,
    }


@app.get("/health", tags=["root"])
async def health_check():
    health = {
        "success": True,
        "timestamp": datetime.now().isoformat(),
        "services": {
            "api": "operational",
            "firebase": "unknown",
            "cloudinary": "unknown",
        },
    }
    try:
        db = firestore.client()
        list(db.collection("_health").limit(1).stream())
        health["services"]["firebase"] = "operational"
    except Exception:
        health["services"]["firebase"] = "degraded"

    try:
        cloudinary.api.root_folders()
        health["services"]["cloudinary"] = "operational"
    except Exception:
        health["services"]["cloudinary"] = "degraded"

    vals = list(health["services"].values())
    health["status"] = "healthy" if all(v == "operational" for v in vals) else "degraded"
    return health


@app.get("/api/info", tags=["root"])
async def api_info():
    return {
        "success": True,
        "api": {
            "name": settings.APP_NAME,
            "version": __version__,
            "docs_url": "/docs" if settings.DEBUG else None,
        },
        "features": [
            "Firebase Authentication & Firestore",
            "Cloudinary Media Management",
            "SQL Injection & XSS Scanning",
            "SSL Certificate Validation",
            "CORS Misconfiguration Detection",
            "DNS / SPF / DMARC Analysis",
            "PDF Report Generation",
            "Multi-language Support (AR/EN)",
            "Role-based Access Control",
        ],
        "endpoints": {
            "auth": "/api/auth/*",
            "scanner": "/api/scan/*",
            "users": "/api/users/*",
        },
        "libraries": {
            "rate_limiter": "enabled" if HAS_RATE_LIMITER else "disabled",
            "cache": "enabled" if HAS_CACHE else "disabled",
            "ssl_check": "enabled" if HAS_OPENSSL else "basic",
            "dns_check": "enabled" if HAS_DNS else "disabled",
            "whois": "enabled" if HAS_WHOIS else "disabled",
            "pdf": "enabled" if HAS_REPORTLAB else "txt-fallback",
        },
    }


@app.get("/api/validate-url", tags=["root"])
async def validate_url_endpoint(url: str):
    if HAS_VALIDATORS:
        is_valid = bool(url_validators.url(url))
    else:
        from urllib.parse import urlparse
        parsed = urlparse(url)
        is_valid = parsed.scheme in ("http", "https") and bool(parsed.netloc)

    from utils.scanner_engine import is_safe_to_scan
    is_safe = is_safe_to_scan(url) if is_valid else False

    return {
        "url": url,
        "is_valid": is_valid,
        "is_safe_to_scan": is_safe,
        "message": (
            "URL is valid and safe to scan"
            if (is_valid and is_safe)
            else ("Invalid URL" if not is_valid else "URL domain is not allowed for scanning")
        ),
    }


# ==================== ✅ Routers — كل واحد مستقل ====================
# السبب: لو try/except واحد يشمل الـ 3، أي خطأ يوقف الكل
# الحل: كل router في try/except منفصل مع traceback كامل للتشخيص

_loaded = {}

# ── Auth ──
try:
    from routes.auth import router as auth_router
    app.include_router(auth_router)
    _loaded["auth"] = True
    print("✅ /api/auth/* loaded")
except Exception as _e:
    _loaded["auth"] = False
    print(f"❌ /api/auth/* FAILED: {type(_e).__name__}: {_e}")
    traceback.print_exc()

# ── Scan ──
try:
    from routes.scan import router as scan_router
    app.include_router(scan_router)
    _loaded["scan"] = True
    print("✅ /api/scan/* loaded")
except Exception as _e:
    _loaded["scan"] = False
    print(f"❌ /api/scan/* FAILED: {type(_e).__name__}: {_e}")
    traceback.print_exc()

# ── Users ──
# ✅ الإصلاح: users.py يعمل import من routes.auth
# لو auth فشل فوق، users هيفشل كمان → نتحقق أولاً
try:
    from routes.users import router as users_router
    app.include_router(users_router)
    _loaded["users"] = True
    print("✅ /api/users/* loaded")
except Exception as _e:
    _loaded["users"] = False
    print(f"❌ /api/users/* FAILED: {type(_e).__name__}: {_e}")
    traceback.print_exc()

# ── تقرير نهائي ──
_ok = sum(_loaded.values())
_total = len(_loaded)
if _ok == _total:
    print(f"✅ All {_total} routers loaded successfully!")
else:
    _failed = [k for k, v in _loaded.items() if not v]
    print(f"⚠️ {_ok}/{_total} routers loaded. Failed: {_failed}")
    print("   ⬆️  Check traceback above for exact error cause")


# ==================== Run ====================
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.RELOAD,
        log_level="info" if settings.DEBUG else "warning",
    )