// src/utils/api.js
// ✅ طبقة التواصل مع الباك إند (FastAPI) - نسخة مُحسَّنة مع دعم كامل للحقول

import { auth } from "./firebase";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
const REQUEST_TIMEOUT = 30000; // 30 ثانية مهلة للطلب

// ==================== دوال مساعدة ====================

/**
 * ✅ دالة مساعدة: جلب قيمة الحقل بدعم كلا التنسيقين (camelCase / snake_case)
 */
export const getField = (obj, camelName, snakeName, defaultValue = null) => {
  if (!obj) return defaultValue;
  return (
    obj[camelName] ??
    obj[snakeName] ??
    obj[camelName?.toLowerCase()] ??
    obj[snakeName?.toLowerCase()] ??
    defaultValue
  );
};

/**
 * ✅ دالة مساعدة: معالجة مستخدم لدعم كلا التنسيقين
 */
export const processUser = (user) => ({
  ...user,
  uid: getField(user, 'uid', 'user_id'),
  name: getField(user, 'name', 'display_name'),
  email: getField(user, 'email', 'email_address'),
  role: getField(user, 'role', 'user_role', 'user'),
  scanCount: getField(user, 'scanCount', 'scan_count', 0),
  totalVulnerabilities: getField(user, 'totalVulnerabilities', 'total_vulnerabilities', 0),
  createdAt: getField(user, 'createdAt', 'created_at'),
  lastLogin: getField(user, 'lastLogin', 'last_login'),
  isActive: getField(user, 'isActive', 'is_active', true),
  preferences: getField(user, 'preferences', 'user_preferences', {}),
});

/**
 * ✅ دالة مساعدة: معالجة فحص لدعم كلا التنسيقين
 */
export const processScan = (scan) => ({
  ...scan,
  scan_id: getField(scan, 'scanId', 'scan_id'),
  url: getField(scan, 'url', 'target_url'),
  timestamp: getField(scan, 'timestamp', 'created_at'),
  status: getField(scan, 'status', 'scan_status', 'completed'),
  scanType: getField(scan, 'scanType', 'scan_type', 'full'),
  vulnerabilities: getField(scan, 'vulnerabilities', 'vulnerabilities_found', []),
  vulnerabilitiesCount: getField(scan, 'vulnerabilitiesCount', 'vulnerabilities_count', 0),
  summary: getField(scan, 'summary', 'scan_summary', {}),
});

/**
 * إنشاء خطأ مترجم بناءً على رمز الحالة
 */
function createTranslatedError(statusCode, defaultMessage, t) {
  const errorMap = {
    400: t?.("errorBadRequest") || "طلب غير صالح",
    401: t?.("errorUnauthorized") || "غير مصرح لك - يرجى تسجيل الدخول",
    403: t?.("errorForbidden") || "ليس لديك صلاحية الوصول",
    404: t?.("errorNotFound") || "المورد غير موجود",
    409: t?.("errorConflict") || "تعارض في البيانات",
    422: t?.("errorValidation") || "خطأ في التحقق من البيانات",
    429: t?.("errorRateLimit") || "تم تجاوز حد الطلبات - حاول لاحقاً",
    500: t?.("errorServer") || "خطأ داخلي في الخادم",
    502: t?.("errorBadGateway") || "خطأ في البوابة",
    503: t?.("errorServiceUnavailable") || "الخدمة غير متوفرة حالياً",
  };
  return errorMap[statusCode] || defaultMessage;
}

/**
 * دالة مساعدة لإرسال طلبات HTTP مع توكن Firebase ومهلة زمنية
 */
async function apiRequest(endpoint, options = {}, t = null) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

  const user = auth.currentUser;
  let headers = {
    "Content-Type": "application/json",
    "Accept": "application/json",
    ...options.headers,
  };

  if (user) {
    try {
      const token = await user.getIdToken();
      headers["Authorization"] = `Bearer ${token}`;
    } catch (tokenErr) {
      console.warn("Failed to get ID token:", tokenErr);
    }
  }

  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      let errorData = {};
      try {
        errorData = await response.json();
      } catch {
        // تجاهل إذا لم يكن الرد JSON
      }

      const message = errorData?.error?.message || 
                     errorData?.detail || 
                     createTranslatedError(response.status, `HTTP Error: ${response.status}`, t);

      const error = new Error(message);
      error.status = response.status;
      error.code = errorData?.error?.code || null;
      throw error;
    }

    const contentType = response.headers.get("content-type");
    if (contentType?.includes("application/json")) {
      return await response.json();
    }
    return await response.text();

  } catch (err) {
    clearTimeout(timeoutId);

    if (err.name === "AbortError") {
      const message = t?.("errorTimeout") || `Request timed out after ${REQUEST_TIMEOUT/1000} seconds`;
      const error = new Error(message);
      error.timeout = true;
      throw error;
    }

    if (err.message?.includes("Failed to fetch") || err.message?.includes("NetworkError")) {
      const message = t?.("backendOffline") || "⚠️ لا يمكن الاتصال بالخادم. تأكد من تشغيل الباك إند على http://localhost:8000";
      const error = new Error(message);
      error.network = true;
      throw error;
    }

    throw err;
  }
}

// ==================== Auth API ====================

export async function verifyToken(idToken, t = null) {
  const response = await apiRequest("/api/auth/verify-token", {
    method: "POST",
    body: JSON.stringify({ id_token: idToken }),
  }, t);
  
  if (response?.success && response?.data) {
    return { success: true, data: processUser(response.data) };
  }
  return response;
}

export async function getMyProfile(t = null) {
  const response = await apiRequest("/api/auth/me", {}, t);
  
  if (response?.success && response?.data) {
    return { success: true, data: processUser(response.data) };
  } else if (response?.uid || response?.email) {
    return { success: true, data: processUser(response) };
  }
  return response;
}

export async function updateProfile(data, t = null) {
  return apiRequest("/api/auth/me", {
    method: "PATCH",
    body: JSON.stringify(data),
  }, t);
}

export async function changePassword(passwords, t = null) {
  return apiRequest("/api/auth/change-password", {
    method: "POST",
    body: JSON.stringify(passwords),
  }, t);
}

export async function deleteAccount(t = null) {
  return apiRequest("/api/auth/me", {
    method: "DELETE",
  }, t);
}

// ==================== Scanner API ====================

export async function startScan(url, scanType = "full", checkSqli = true, checkXss = true, t = null) {
  return apiRequest("/api/scan/", {
    method: "POST",
    body: JSON.stringify({
      url,
      scan_type: scanType,
      check_sqli: checkSqli,
      check_xss: checkXss,
    }),
  }, t);
}

export async function getScanHistory(skip = 0, limit = 20, t = null) {
  const response = await apiRequest(`/api/scan/history?skip=${skip}&limit=${limit}`, {}, t);
  
  if (response?.success && response?.data?.scans) {
    return {
      ...response,
      data: {
        ...response.data,
        scans: response.data.scans.map(processScan)
      }
    };
  }
  return response;
}

export async function getUserScans(userId, skip = 0, limit = 20, t = null) {
  const response = await apiRequest(`/api/users/${userId}/scans?skip=${skip}&limit=${limit}`, {}, t);
  
  if (response?.success && response?.data?.scans) {
    return {
      ...response,
      data: {
        ...response.data,
        scans: response.data.scans.map(processScan)
      }
    };
  }
  return response;
}

export async function getScanDetails(scanId, t = null) {
  const response = await apiRequest(`/api/scan/${scanId}`, {}, t);
  
  if (response?.success && response?.data) {
    return {
      ...response,
      data: processScan(response.data)
    };
  }
  return response;
}

export async function downloadScanReport(scanId, t = null) {
  return apiRequest(`/api/scan/${scanId}/report/pdf`, {}, t);
}

export async function deleteScan(scanId, t = null) {
  return apiRequest(`/api/scan/${scanId}`, {
    method: "DELETE",
  }, t);
}

// ==================== Admin API ====================

export async function getUsers(skip = 0, limit = 50, role = null, search = null, t = null) {
  let params = `skip=${skip}&limit=${limit}`;
  if (role) params += `&role=${role}`;
  if (search) params += `&search=${encodeURIComponent(search)}`;
  
  const response = await apiRequest(`/api/users/?${params}`, {}, t);
  
  if (response?.success && response?.data?.users) {
    return {
      ...response,
      data: {
        ...response.data,
        users: response.data.users.map(processUser)
      }
    };
  }
  return response;
}

export async function updateUserRole(userId, role, t = null) {
  return apiRequest(`/api/users/${userId}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  }, t);
}

export async function updateUserStatus(userId, isActive, reason = null, t = null) {
  let params = `is_active=${isActive}`;
  if (reason) params += `&reason=${encodeURIComponent(reason)}`;
  return apiRequest(`/api/users/${userId}/status?${params}`, {
    method: "PATCH",
  }, t);
}

export async function deleteUser(userId, t = null) {
  return apiRequest(`/api/users/${userId}`, {
    method: "DELETE",
  }, t);
}

// ✅ ✅ دالة getUserStats مُصححة تماماً
export async function getUserStats(t = null) {
  try {
    const response = await apiRequest("/api/users/stats", {}, t);
    
    // ✅ الحالة 1: { success: true, data: {...} }
    if (response?.success && response?.data) {
      return {
        success: true,
        data: {
          total_users: getField(response.data, 'totalUsers', 'total_users', 0),
          admin_count: getField(response.data, 'adminCount', 'admin_count', 0),
          total_scans: getField(response.data, 'totalScans', 'total_scans', 0),
          total_vulnerabilities_found: getField(response.data, 'totalVulnerabilitiesFound', 'total_vulnerabilities_found', 0),
        }
      };
    }
    
    // ✅ الحالة 2: استجابة مباشرة بدون غلاف { total_users: ..., ... }
    if (response?.total_users !== undefined || response?.totalUsers !== undefined) {
      return {
        success: true,
        data: {
          total_users: getField(response, 'totalUsers', 'total_users', 0),
          admin_count: getField(response, 'adminCount', 'admin_count', 0),
          total_scans: getField(response, 'totalScans', 'total_scans', 0),
          total_vulnerabilities_found: getField(response, 'totalVulnerabilitiesFound', 'total_vulnerabilities_found', 0),
        }
      };
    }
    
    // ✅ الحالة 3: استجابة Pydantic Response Model
    if (response?.total_users !== undefined) {
      return {
        success: true,
        data: {
          total_users: response.total_users,
          admin_count: response.admin_count,
          total_scans: response.total_scans,
          total_vulnerabilities_found: response.total_vulnerabilities_found,
        }
      };
    }
    
    // fallback: إرجاع الاستجابة كما هي
    return response;
    
  } catch (error) {
    console.error("Error fetching user stats:", error);
    // ✅ Fallback آمن لتجنب أخطاء الفرونت إند
    return {
      success: false,
      data: {
        total_users: 0,
        admin_count: 0,
        total_scans: 0,
        total_vulnerabilities_found: 0,
      }
    };
  }
}

// ==================== Media API (Cloudinary) ====================

export async function uploadMedia(file, folder = "securelab", t = null) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", folder);
  formData.append("upload_preset", "securelab_unsigned");

  return apiRequest("/api/media/upload", {
    method: "POST",
    body: formData,
    headers: {
      // لا نضع Content-Type هنا ليتم تحديده تلقائيًا لـ FormData
    },
  }, t);
}

export async function deleteMedia(publicId, t = null) {
  return apiRequest("/api/media/delete", {
    method: "DELETE",
    body: JSON.stringify({ public_id: publicId }),
  }, t);
}

// ==================== Health & Utility ====================

export async function healthCheck(t = null) {
  return apiRequest("/health", {}, t);
}

export async function ping() {
  try {
    const response = await fetch(`${BASE_URL}/`, {
      method: "GET",
      signal: AbortSignal.timeout(5000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

// ==================== ثوابت الأخطاء الشائعة ====================

export const API_ERRORS = {
  NETWORK: "NETWORK_ERROR",
  TIMEOUT: "TIMEOUT_ERROR",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  VALIDATION: "VALIDATION_ERROR",
  SERVER: "SERVER_ERROR",
  UNKNOWN: "UNKNOWN_ERROR",
};

export function classifyApiError(error) {
  if (error?.network) return API_ERRORS.NETWORK;
  if (error?.timeout) return API_ERRORS.TIMEOUT;
  if (error?.status === 401) return API_ERRORS.UNAUTHORIZED;
  if (error?.status === 403) return API_ERRORS.FORBIDDEN;
  if (error?.status === 404) return API_ERRORS.NOT_FOUND;
  if (error?.status === 422) return API_ERRORS.VALIDATION;
  if (error?.status >= 500) return API_ERRORS.SERVER;
  return API_ERRORS.UNKNOWN;
}