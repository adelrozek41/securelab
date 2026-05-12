"""
🔐 Auth Routes - SecureLab Backend
إدارة المصادقة، التحقق من التوكن، وتحديث بيانات المستخدم
"""

from fastapi import APIRouter, Depends, HTTPException, status, Header, BackgroundTasks
from fastapi.responses import JSONResponse
from pydantic import BaseModel, EmailStr, Field, field_validator
from typing import Optional, List
from datetime import datetime
import re

# Firebase Admin SDK
from firebase_admin import auth, firestore
from utils.firebase_service import verify_token, get_user_data, db

# إعدادات المشروع
from app.config import settings, validate_scan_url

# ✅ تعريف الـ Router مع البادئة الصحيحة
router = APIRouter(prefix="/api/auth", tags=["auth"])

# ==================== نماذج البيانات (Pydantic) ====================


class TokenVerifyRequest(BaseModel):
    id_token: str = Field(..., min_length=50, description="Firebase ID Token")


class UserProfileResponse(BaseModel):
    uid: str
    email: str
    name: str
    role: str
    photo_url: Optional[str] = None
    scan_count: int = 0
    total_vulnerabilities: int = 0
    created_at: Optional[str] = None
    last_login: Optional[str] = None
    preferences: Optional[dict] = None


class UpdateProfileRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=100)
    photo_url: Optional[str] = None
    preferences: Optional[dict] = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, v):
        if v and not re.match(r"^[\u0600-\u06FF\u0041-\u007A\s'-]+$", v, re.UNICODE):
            raise ValueError("الاسم يحتوي على أحرف غير صالحة")
        return v


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=6)
    new_password: str = Field(..., min_length=8)

    @field_validator("new_password")
    @classmethod
    def validate_password_strength(cls, v):
        if len(v) < 8:
            raise ValueError("كلمة المرور يجب أن تكون 8 خانات على الأقل")
        if not re.search(r"[A-Za-z]", v) or not re.search(r"\d", v):
            raise ValueError("كلمة المرور يجب أن تحتوي على أحرف وأرقام")
        return v


# ==================== دوال مساعدة ====================


async def get_current_user(authorization: Optional[str] = Header(None)) -> dict:
    """Dependency: التحقق من توكن المستخدم وإرجاع بياناته"""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid authorization header",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = authorization.split(" ")[1]
    try:
        decoded_token = verify_token(token)
        user_data = get_user_data(decoded_token["uid"])
        if not user_data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User data not found in database",
            )
        return {**user_data, "firebase_uid": decoded_token["uid"]}
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail=f"Invalid token: {str(e)}"
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Authentication error: {str(e)}",
        )


async def require_admin(current_user: dict = Depends(get_current_user)) -> dict:
    """Dependency: التحقق من أن المستخدم أدمن"""
    if current_user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required"
        )
    return current_user


# ==================== المسارات (Endpoints) ====================


@router.post("/verify-token", summary="Verify Firebase Token", response_model=dict)
async def verify_user_token(request: TokenVerifyRequest):
    """التحقق من صحة توكن Firebase وإرجاع بيانات المستخدم"""
    try:
        decoded_token = auth.verify_id_token(request.id_token)
        user_data = get_user_data(decoded_token["uid"])

        if not user_data:
            user_ref = db.collection("users").document(decoded_token["uid"])
            user_ref.set(
                {
                    "uid": decoded_token["uid"],
                    "email": decoded_token.get("email", ""),
                    "name": decoded_token.get("name", "مستخدم"),
                    "role": "user",
                    "createdAt": firestore.SERVER_TIMESTAMP,
                    "lastLogin": firestore.SERVER_TIMESTAMP,
                    "scanCount": 0,
                    "totalVulnerabilities": 0,
                    "isActive": True,
                    "preferences": {"language": "ar", "notifications": True},
                },
                merge=True,
            )
            user_data = {"uid": decoded_token["uid"], "role": "user"}

        return {
            "success": True,
            "data": {
                "uid": decoded_token["uid"],
                "email": decoded_token.get("email"),
                "name": decoded_token.get("name"),
                "role": user_data.get("role", "user"),
                "photo_url": decoded_token.get("picture"),
            },
        }
    except auth.InvalidIdTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token"
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Token verification failed: {str(e)}",
        )


@router.get("/me", summary="Get Current User Profile", response_model=UserProfileResponse)
async def get_current_user_profile(current_user: dict = Depends(get_current_user)):
    """جلب بيانات الملف الشخصي للمستخدم الحالي"""
    return UserProfileResponse(
        uid=current_user["uid"],
        email=current_user["email"],
        name=current_user["name"],
        role=current_user["role"],
        photo_url=current_user.get("photo_url"),
        scan_count=current_user.get("scanCount", 0),
        total_vulnerabilities=current_user.get("totalVulnerabilities", 0),
        created_at=str(current_user.get("createdAt", "")),
        last_login=str(current_user.get("lastLogin", "")),
        preferences=current_user.get("preferences"),
    )


@router.patch("/me", summary="Update User Profile", response_model=dict)
async def update_user_profile(
    request: UpdateProfileRequest,
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(get_current_user),
):
    """تحديث بيانات الملف الشخصي"""
    try:
        user_ref = db.collection("users").document(current_user["uid"])
        update_data = {}

        if request.name is not None:
            update_data["name"] = request.name
            firebase_uid = current_user["firebase_uid"]
            name_val = request.name
            background_tasks.add_task(
                lambda: auth.update_user(firebase_uid, display_name=name_val)
            )

        if request.photo_url is not None:
            update_data["photo_url"] = request.photo_url

        if request.preferences is not None:
            existing_prefs = current_user.get("preferences", {})
            existing_prefs.update(request.preferences)
            update_data["preferences"] = existing_prefs

        if update_data:
            update_data["lastLogin"] = firestore.SERVER_TIMESTAMP
            user_ref.update(update_data)

        return {
            "success": True,
            "message": "Profile updated successfully",
            "data": {"updated_fields": list(update_data.keys())},
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update profile: {str(e)}",
        )


@router.post("/change-password", summary="Change Password", response_model=dict)
async def change_password(
    request: ChangePasswordRequest, current_user: dict = Depends(get_current_user)
):
    """تغيير كلمة المرور"""
    try:
        auth.update_user(current_user["firebase_uid"], password=request.new_password)

        db.collection("securityLogs").add(
            {
                "userId": current_user["uid"],
                "action": "password_changed",
                "timestamp": firestore.SERVER_TIMESTAMP,
                "ip": "unknown",
                "success": True,
            }
        )

        return {
            "success": True,
            "message": "Password changed successfully. Please login again with your new password.",
            "require_relogin": True,
        }
    except auth.InvalidPasswordError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password does not meet security requirements",
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to change password: {str(e)}",
        )


@router.delete("/me", summary="Delete Account", response_model=dict)
async def delete_account(current_user: dict = Depends(get_current_user)):
    """حذف الحساب نهائياً"""
    try:
        uid = current_user["uid"]
        firebase_uid = current_user["firebase_uid"]

        db.collection("users").document(uid).delete()
        auth.delete_user(firebase_uid)

        db.collection("auditLogs").add(
            {
                "action": "user_deleted",
                "userId": uid,
                "email": current_user["email"],
                "timestamp": firestore.SERVER_TIMESTAMP,
                "deleted_by": "self",
            }
        )

        return {"success": True, "message": "Account deleted successfully"}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete account: {str(e)}",
        )


@router.get("/admin/users", summary="List All Users (Admin Only)", response_model=dict)
async def list_users(
    skip: int = 0,
    limit: int = 50,
    role: Optional[str] = None,
    search: Optional[str] = None,
    current_user: dict = Depends(require_admin),
):
    """جلب قائمة المستخدمين (للأدمن فقط)"""
    try:
        users_ref = db.collection("users")
        query = users_ref

        if role in ["admin", "user"]:
            query = query.where("role", "==", role)

        users_query = query.order_by("createdAt", direction=firestore.Query.DESCENDING)
        users_snapshot = users_query.limit(limit).offset(skip).stream()

        users_list = []
        for doc in users_snapshot:
            user = doc.to_dict()
            users_list.append(
                {
                    "uid": user["uid"],
                    "email": user["email"],
                    "name": user["name"],
                    "role": user["role"],
                    "scan_count": user.get("scanCount", 0),
                    "created_at": str(user.get("createdAt", "")),
                    "is_active": user.get("isActive", True),
                }
            )

        total_query = users_ref
        if role in ["admin", "user"]:
            total_query = total_query.where("role", "==", role)
        total_count = len(list(total_query.stream()))

        return {
            "success": True,
            "data": {
                "users": users_list,
                "pagination": {
                    "skip": skip,
                    "limit": limit,
                    "total": total_count,
                    "has_more": skip + limit < total_count,
                },
            },
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch users: {str(e)}",
        )


@router.patch(
    "/admin/users/{user_id}",
    summary="Update User Role (Admin Only)",
    response_model=dict,
)
async def update_user_role(
    user_id: str, new_role: str, current_user: dict = Depends(require_admin)
):
    """تغيير دور المستخدم"""
    if new_role not in ["user", "admin"]:
        raise HTTPException(status_code=400, detail="Role must be 'user' or 'admin'")

    try:
        if user_id == current_user["uid"] and new_role != "admin":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot demote yourself from admin",
            )

        user_ref = db.collection("users").document(user_id)
        user_doc = user_ref.get()

        if not user_doc.exists:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
            )

        old_role = user_doc.to_dict().get("role")
        user_ref.update({"role": new_role, "updatedAt": firestore.SERVER_TIMESTAMP})

        db.collection("auditLogs").add(
            {
                "action": "role_changed",
                "targetUserId": user_id,
                "old_role": old_role,
                "new_role": new_role,
                "changedBy": current_user["uid"],
                "timestamp": firestore.SERVER_TIMESTAMP,
            }
        )

        return {
            "success": True,
            "message": f"User role updated to '{new_role}'",
            "data": {"user_id": user_id, "new_role": new_role},
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update user role: {str(e)}",
        )