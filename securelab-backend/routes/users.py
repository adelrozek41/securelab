"""
👥 Users Routes - SecureLab Backend
إدارة المستخدمين والصلاحيات (للأدمن فقط)
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

# Firebase Admin SDK
from firebase_admin import firestore
from utils.firebase_service import db
from routes.auth import require_admin, get_current_user

# ✅ تعريف الـ Router مع البادئة الصحيحة
router = APIRouter(prefix="/api/users", tags=["users"])


class UserStatsResponse(BaseModel):
    total_users: int
    active_users: int
    admin_count: int
    total_scans: int
    total_vulnerabilities_found: int


class UserSummary(BaseModel):
    uid: str
    email: str  # ✅ تم تغيير EmailStr → str لتجنب خطأ email-validator
    name: str
    role: str
    scan_count: int = 0
    total_vulnerabilities: int = 0
    created_at: Optional[str] = None
    is_active: bool = True
    last_login: Optional[str] = None


class UpdateUserRoleRequest(BaseModel):
    role: str = Field(..., pattern="^(user|admin)$", description="الدور الجديد: user أو admin")


class BulkActionRequest(BaseModel):
    user_ids: List[str] = Field(..., min_length=1, max_length=100)
    action: str = Field(..., pattern="^(activate|deactivate|delete)$")


# ==================== دوال مساعدة ====================


def format_timestamp(ts) -> str:
    """تحويل Firestore timestamp لـ string"""
    try:
        if hasattr(ts, "isoformat"):
            return ts.isoformat()
        return str(ts)
    except Exception:
        return datetime.now().isoformat()


# ==================== المسارات ====================


@router.get("/stats", summary="Get User Statistics (Admin Only)", response_model=UserStatsResponse)
async def get_user_statistics(current_user: dict = Depends(require_admin)):
    """جلب إحصائيات المستخدمين (للأدمن فقط)"""
    try:
        all_users = list(db.collection("users").stream())
        dicts = [u.to_dict() for u in all_users]

        return UserStatsResponse(
            total_users=len(dicts),
            active_users=sum(1 for u in dicts if u.get("isActive", True)),
            admin_count=sum(1 for u in dicts if u.get("role") == "admin"),
            total_scans=sum(u.get("scanCount", 0) for u in dicts),
            total_vulnerabilities_found=sum(u.get("totalVulnerabilities", 0) for u in dicts),
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch statistics: {str(e)}")


@router.get("/", summary="List Users (Admin Only)", response_model=dict)
async def list_users(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    role: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    current_user: dict = Depends(require_admin),
):
    """جلب قائمة المستخدمين (للأدمن فقط)"""
    try:
        users_ref = db.collection("users")
        query = users_ref.order_by("createdAt", direction=firestore.Query.DESCENDING)

        if role in ["admin", "user"]:
            query = query.where("role", "==", role)

        users_snapshot = query.limit(limit).offset(skip).stream()

        users_list = []
        for doc in users_snapshot:
            user = doc.to_dict()
            if search:
                s = search.lower()
                if s not in user.get("name", "").lower() and s not in user.get("email", "").lower():
                    continue

            users_list.append(UserSummary(
                uid=user.get("uid", doc.id),
                email=user.get("email", ""),
                name=user.get("name", ""),
                role=user.get("role", "user"),
                scan_count=user.get("scanCount", 0),
                total_vulnerabilities=user.get("totalVulnerabilities", 0),
                created_at=str(user.get("createdAt", "")),
                is_active=user.get("isActive", True),
                last_login=str(user.get("lastLogin", "")),
            ))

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
        raise HTTPException(status_code=500, detail=f"Failed to fetch users: {str(e)}")


@router.get("/{user_id}/scans", summary="Get User Scan History (Admin Only)", response_model=dict)
async def get_user_scans(
    user_id: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(require_admin),
):
    """جلب سجل فحوصات مستخدم معين مع تفاصيل الثغرات (للأدمن فقط)"""
    try:
        scans_ref = db.collection("users").document(user_id).collection("scans")
        query = scans_ref.order_by("timestamp", direction=firestore.Query.DESCENDING)
        scans_snapshot = query.limit(limit).offset(skip).stream()

        scans_list = []
        for doc in scans_snapshot:
            scan = doc.to_dict()
            scans_list.append({
                "scan_id": scan.get("scanId"),
                "url": scan.get("url"),
                "timestamp": format_timestamp(scan.get("timestamp")),
                "status": scan.get("status", "completed"),
                "scan_type": scan.get("scanType", "full"),
                "vulnerabilities": scan.get("vulnerabilities", []),
                "vulnerabilities_count": scan.get("summary", {}).get("total", 0),
                "summary": scan.get("summary", {}),
            })

        total_count = len(list(scans_ref.stream()))

        return {
            "success": True,
            "data": {
                "scans": scans_list,
                "pagination": {
                    "skip": skip,
                    "limit": limit,
                    "total": total_count,
                    "has_more": skip + limit < total_count,
                },
            },
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch user scans: {str(e)}")


@router.get("/{user_id}", summary="Get User Details (Admin Only)", response_model=dict)
async def get_user_details(user_id: str, current_user: dict = Depends(require_admin)):
    """جلب تفاصيل مستخدم معين (للأدمن فقط)"""
    try:
        user_ref = db.collection("users").document(user_id)
        user_doc = user_ref.get()

        if not user_doc.exists:
            raise HTTPException(status_code=404, detail="User not found")

        user = user_doc.to_dict()

        recent_scans = []
        for scan_doc in (
            user_ref.collection("scans")
            .order_by("timestamp", direction=firestore.Query.DESCENDING)
            .limit(10)
            .stream()
        ):
            s = scan_doc.to_dict()
            recent_scans.append({
                "scan_id": s.get("scanId"),
                "url": s.get("url"),
                "timestamp": format_timestamp(s.get("timestamp")),
                "vulnerabilities_count": s.get("summary", {}).get("total", 0),
                "status": s.get("status", "completed"),
            })

        login_logs = []
        for log_doc in (
            db.collection("loginLogs")
            .where("userId", "==", user_id)
            .order_by("timestamp", direction=firestore.Query.DESCENDING)
            .limit(5)
            .stream()
        ):
            log = log_doc.to_dict()
            login_logs.append({
                "timestamp": format_timestamp(log.get("timestamp", "")),
                "ip": log.get("ip"),
                "device": log.get("device"),
                "status": log.get("status"),
            })

        return {
            "success": True,
            "data": {
                "user": UserSummary(
                    uid=user.get("uid", user_id),
                    email=user.get("email", ""),
                    name=user.get("name", ""),
                    role=user.get("role", "user"),
                    scan_count=user.get("scanCount", 0),
                    total_vulnerabilities=user.get("totalVulnerabilities", 0),
                    created_at=str(user.get("createdAt", "")),
                    is_active=user.get("isActive", True),
                    last_login=str(user.get("lastLogin", "")),
                ),
                "recent_scans": recent_scans,
                "recent_logins": login_logs,
                "preferences": user.get("preferences", {}),
                "permissions": user.get("permissions", []),
            },
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch user details: {str(e)}")


@router.patch("/{user_id}/role", summary="Update User Role (Admin Only)", response_model=dict)
async def update_user_role(
    user_id: str,
    request: UpdateUserRoleRequest,
    current_user: dict = Depends(require_admin),
):
    """تغيير دور المستخدم (للأدمن فقط)"""
    try:
        if user_id == current_user["uid"] and request.role != "admin":
            raise HTTPException(status_code=400, detail="Cannot demote yourself from admin")

        user_ref = db.collection("users").document(user_id)
        user_doc = user_ref.get()
        if not user_doc.exists:
            raise HTTPException(status_code=404, detail="User not found")

        old_role = user_doc.to_dict().get("role")
        user_ref.update({
            "role": request.role,
            "updatedAt": firestore.SERVER_TIMESTAMP,
            "updatedBy": current_user["uid"],
        })

        db.collection("auditLogs").add({
            "action": "role_changed",
            "targetUserId": user_id,
            "old_role": old_role,
            "new_role": request.role,
            "changedBy": current_user["uid"],
            "changedByEmail": current_user.get("email", ""),
            "timestamp": firestore.SERVER_TIMESTAMP,
        })

        return {
            "success": True,
            "message": f"User role updated from '{old_role}' to '{request.role}'",
            "data": {"user_id": user_id, "old_role": old_role, "new_role": request.role},
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update user role: {str(e)}")


@router.patch("/{user_id}/status", summary="Activate/Deactivate User (Admin Only)", response_model=dict)
async def update_user_status(
    user_id: str,
    is_active: bool = Query(...),
    reason: Optional[str] = Query(None, max_length=200),
    current_user: dict = Depends(require_admin),
):
    """تفعيل/تعطيل حساب مستخدم (للأدمن فقط)"""
    try:
        if user_id == current_user["uid"] and not is_active:
            raise HTTPException(status_code=400, detail="Cannot deactivate your own admin account")

        user_ref = db.collection("users").document(user_id)
        if not user_ref.get().exists:
            raise HTTPException(status_code=404, detail="User not found")

        user_ref.update({
            "isActive": is_active,
            "statusUpdatedAt": firestore.SERVER_TIMESTAMP,
            "statusUpdatedBy": current_user["uid"],
            "statusReason": reason,
        })

        action = "activated" if is_active else "deactivated"
        db.collection("auditLogs").add({
            "action": f"user_{action}",
            "targetUserId": user_id,
            "reason": reason,
            "changedBy": current_user["uid"],
            "timestamp": firestore.SERVER_TIMESTAMP,
        })

        return {
            "success": True,
            "message": f"User {action} successfully",
            "data": {"user_id": user_id, "is_active": is_active, "reason": reason},
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update user status: {str(e)}")


@router.post("/bulk-action", summary="Bulk Action on Users (Admin Only)", response_model=dict)
async def bulk_user_action(
    request: BulkActionRequest, current_user: dict = Depends(require_admin)
):
    """إجراء جماعي على مستخدمين متعددين (للأدمن فقط)"""
    try:
        results: dict = {"success": [], "failed": []}

        for user_id in request.user_ids:
            try:
                user_ref = db.collection("users").document(user_id)
                if request.action == "delete":
                    user_ref.delete()
                elif request.action in ["activate", "deactivate"]:
                    user_ref.update({
                        "isActive": request.action == "activate",
                        "updatedAt": firestore.SERVER_TIMESTAMP,
                    })
                results["success"].append(user_id)
            except Exception as e:
                results["failed"].append({"user_id": user_id, "error": str(e)})

        db.collection("bulkOperations").add({
            "action": request.action,
            "requestedBy": current_user["uid"],
            "user_count": len(request.user_ids),
            "success_count": len(results["success"]),
            "failed_count": len(results["failed"]),
            "timestamp": firestore.SERVER_TIMESTAMP,
        })

        return {
            "success": True,
            "message": f"Bulk {request.action}: {len(results['success'])} succeeded, {len(results['failed'])} failed",
            "data": results,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Bulk operation failed: {str(e)}")


@router.delete("/{user_id}", summary="Delete User (Admin Only)", response_model=dict)
async def delete_user(user_id: str, current_user: dict = Depends(require_admin)):
    """حذف مستخدم نهائيًا (للأدمن فقط)"""
    try:
        if user_id == current_user["uid"]:
            raise HTTPException(status_code=400, detail="Cannot delete your own account via admin panel")

        user_ref = db.collection("users").document(user_id)
        user_doc = user_ref.get()
        if not user_doc.exists:
            raise HTTPException(status_code=404, detail="User not found")

        user_email = user_doc.to_dict().get("email")
        user_ref.delete()

        db.collection("auditLogs").add({
            "action": "user_deleted",
            "targetUserId": user_id,
            "targetEmail": user_email,
            "deletedBy": current_user["uid"],
            "deletedByEmail": current_user.get("email", ""),
            "timestamp": firestore.SERVER_TIMESTAMP,
            "permanent": True,
        })

        return {
            "success": True,
            "message": "User deleted successfully",
            "data": {"user_id": user_id, "email": user_email},
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete user: {str(e)}")