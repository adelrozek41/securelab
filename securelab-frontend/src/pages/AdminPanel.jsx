import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { 
  getUsers, updateUserRole, deleteUser, getUserStats, getUserScans
} from "../utils/api";
import { 
  Users, Trash2, ShieldAlert, Search, AlertCircle, 
  Shield, Calendar, Eye, X, Loader2
} from "lucide-react";

export default function AdminPanel() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === "ar";
  
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [actionStatus, setActionStatus] = useState({ type: "", message: "" });
  
  const [selectedUser, setSelectedUser] = useState(null);
  const [userScans, setUserScans] = useState([]);
  const [loadingScans, setLoadingScans] = useState(false);

  useEffect(() => {
    fetchUsers();
    fetchStats();
  }, []);

  const getField = (obj, camelName, snakeName, defaultValue = null) => {
    if (!obj) return defaultValue;
    return (
      obj[camelName] ??
      obj[snakeName] ??
      obj[camelName?.toLowerCase()] ??
      obj[snakeName?.toLowerCase()] ??
      defaultValue
    );
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await getUsers(0, 50, null, searchTerm, t);
      if (response?.success && response?.data?.users) {
        const processedUsers = response.data.users.map(user => ({
          ...user,
          uid: getField(user, 'uid', 'user_id'),
          id: getField(user, 'id', 'uid'),
          name: getField(user, 'name', 'display_name'),
          email: getField(user, 'email', 'email_address'),
          role: getField(user, 'role', 'user_role', 'user'),
          totalVulnerabilities: getField(user, 'totalVulnerabilities', 'total_vulnerabilities', 0),
          scanCount: getField(user, 'scanCount', 'scan_count', 0),
          createdAt: getField(user, 'createdAt', 'created_at'),
        }));
        setUsers(processedUsers);
      } else {
        setActionStatus({ type: "error", message: t("errorFetchingUsers") });
      }
    } catch (error) {
      console.error("Error fetching users:", error);
      setActionStatus({ type: "error", message: error?.message || t("errorFetchingUsers") });
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await getUserStats(t);
      let statsData = null;
      if (response?.success && response?.data) {
        statsData = response.data;
      } else if (response?.total_users !== undefined) {
        statsData = response;
      }
      if (statsData) {
        setStats({
          total_users: getField(statsData, 'totalUsers', 'total_users', 0),
          admin_count: getField(statsData, 'adminCount', 'admin_count', 0),
          total_scans: getField(statsData, 'totalScans', 'total_scans', 0),
          total_vulnerabilities_found: getField(statsData, 'totalVulnerabilitiesFound', 'total_vulnerabilities_found', 0),
        });
      }
    } catch (error) {
      console.error("Error fetching stats:", error);
      setStats({
        total_users: users.length,
        admin_count: users.filter(u => u.role === 'admin').length,
        total_scans: users.reduce((acc, u) => acc + (u.scanCount || u.scan_count || 0), 0),
        total_vulnerabilities_found: users.reduce((acc, u) => acc + (u.totalVulnerabilities || u.total_vulnerabilities || 0), 0),
      });
    }
  };

  const fetchUserScans = async (userId, userName) => {
    setLoadingScans(true);
    setSelectedUser({ id: userId, name: userName });
    try {
      const response = await getUserScans(userId, 0, 20, t);
      if (response?.success && response?.data?.scans) {
        setUserScans(response.data.scans);
      } else {
        setUserScans([]);
      }
    } catch (error) {
      console.error("Error fetching user scans:", error);
      setActionStatus({ type: "error", message: t("errorFetchingScans") });
      setUserScans([]);
    } finally {
      setLoadingScans(false);
    }
  };

  const closeUserDetails = () => {
    setSelectedUser(null);
    setUserScans([]);
  };

  const handleRoleChange = async (userId, currentRole) => {
    const newRole = currentRole === "admin" ? "user" : "admin";
    try {
      const response = await updateUserRole(userId, newRole, t);
      if (response?.success) {
        setUsers(users.map(u => 
          (getField(u, 'uid', 'user_id') === userId) ? { ...u, role: newRole } : u
        ));
        setActionStatus({ type: "success", message: t("roleUpdated") });
        setTimeout(() => setActionStatus({ type: "", message: "" }), 3000);
        fetchStats();
      }
    } catch (error) {
      setActionStatus({ type: "error", message: error?.message || t("errorUpdatingRole") });
    }
  };

  const handleDeleteUser = async (userId) => {
    if (window.confirm(t("deleteConfirm"))) {
      try {
        const response = await deleteUser(userId, t);
        if (response?.success) {
          setUsers(users.filter(u => getField(u, 'uid', 'user_id') !== userId));
          setActionStatus({ type: "success", message: t("userDeleted") });
          setTimeout(() => setActionStatus({ type: "", message: "" }), 3000);
          fetchStats();
        }
      } catch (error) {
        setActionStatus({ type: "error", message: error?.message || t("errorDeletingUser") });
      }
    }
  };

  const handleSearch = (value) => {
    setSearchTerm(value);
    fetchUsers();
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return isAr 
      ? date.toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' })
      : date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const getSeverityBadge = (severity) => {
    const config = {
      high:   { cls: "severity-high",   label: t("severityHigh") },
      medium: { cls: "severity-medium", label: t("severityMedium") },
      low:    { cls: "severity-low",    label: t("severityLow") },
    };
    const cfg = config[severity?.toLowerCase()] || config.low;
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${cfg.cls}`}>
        {cfg.label}
      </span>
    );
  };

  /* ── styles ── */
  const card = {
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 16,
  };
  const tableHead = {
    background: 'rgba(255,255,255,0.05)',
    borderBottom: '1px solid rgba(255,255,255,0.08)',
  };
  const inputStyle = {
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid rgba(255,255,255,0.12)',
    color: '#f1f5f9',
    borderRadius: 10,
    padding: '8px 12px 8px 36px',
    outline: 'none',
    width: '100%',
    fontSize: 14,
  };
  const modalBg = {
    background: 'linear-gradient(135deg, #0d1f3c 0%, #0a1628 100%)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 20,
  };

  return (
    <div
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
      dir={isAr ? "rtl" : "ltr"}
      style={{ color: '#f1f5f9' }}
    >
      {/* رسالة الحالة */}
      {actionStatus.message && (
        <div
          className="mb-6 p-4 rounded-xl flex items-center gap-3"
          style={{
            background: actionStatus.type === "success"
              ? 'rgba(16,185,129,0.15)'
              : 'rgba(220,38,38,0.15)',
            border: `1px solid ${actionStatus.type === "success" ? 'rgba(16,185,129,0.3)' : 'rgba(220,38,38,0.3)'}`,
            color: actionStatus.type === "success" ? '#6ee7b7' : '#fca5a5',
          }}
        >
          <AlertCircle size={18} />
          <span className="text-sm font-medium">{actionStatus.message}</span>
          <button
            onClick={() => setActionStatus({ type: "", message: "" })}
            className="ms-auto opacity-70 hover:opacity-100 transition"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* رأس الصفحة */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2" style={{ color: '#f1f5f9' }}>
            <ShieldAlert style={{ color: '#60a5fa' }} />
            {t("adminPanel")}
          </h1>
          <p className="mt-1" style={{ color: '#94a3b8' }}>{t("adminPanelDesc")}</p>
        </div>
        <div className="relative w-full md:w-64">
          <input
            type="text"
            placeholder={t("searchUsers")}
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            style={inputStyle}
          />
          <Search
            size={16}
            className={`absolute ${isAr ? "right-3" : "left-3"} top-2.5`}
            style={{ color: '#64748b' }}
          />
        </div>
      </div>

      {/* جدول المستخدمين */}
      <div className="rounded-2xl overflow-hidden mb-8" style={card}>
        <div className="overflow-x-auto">
          <table className={`w-full ${isAr ? "text-right" : "text-left"}`}>
            <thead style={tableHead}>
              <tr>
                {[t("user"), t("email"), t("role"), t("vulnerabilitiesFound"), t("joinedDate"), t("actions")].map((h, i) => (
                  <th
                    key={i}
                    className="px-6 py-4 text-sm font-semibold"
                    style={{ color: '#94a3b8' }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-10" style={{ color: '#94a3b8' }}>
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="animate-spin" size={20} style={{ color: '#60a5fa' }} />
                      {t("loading")}
                    </div>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-10" style={{ color: '#64748b' }}>
                    {searchTerm ? t("noUsersFound") : t("noUsers")}
                  </td>
                </tr>
              ) : (
                users.map((user, idx) => {
                  const vulnCount = getField(user, 'totalVulnerabilities', 'total_vulnerabilities', 0);
                  return (
                    <tr
                      key={getField(user, 'uid', 'user_id')}
                      style={{
                        borderTop: '1px solid rgba(255,255,255,0.05)',
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      {/* الاسم */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
                            style={{ background: 'rgba(37,99,235,0.25)', color: '#60a5fa' }}
                          >
                            {user.name?.charAt(0).toUpperCase() || "U"}
                          </div>
                          <span className="font-medium" style={{ color: '#f1f5f9' }}>
                            {user.name || t("noName")}
                          </span>
                        </div>
                      </td>
                      {/* البريد */}
                      <td className="px-6 py-4 text-sm" style={{ color: '#94a3b8' }}>{user.email}</td>
                      {/* الدور */}
                      <td className="px-6 py-4">
                        <span
                          className="px-3 py-1 rounded-full text-xs font-semibold"
                          style={user.role === 'admin'
                            ? { background: 'rgba(139,92,246,0.2)', color: '#c4b5fd', border: '1px solid rgba(139,92,246,0.3)' }
                            : { background: 'rgba(255,255,255,0.07)', color: '#94a3b8', border: '1px solid rgba(255,255,255,0.1)' }
                          }
                        >
                          {user.role === 'admin' ? t("admin") : t("user")}
                        </span>
                      </td>
                      {/* الثغرات */}
                      <td className="px-6 py-4">
                        <button
                          onClick={() => fetchUserScans(getField(user, 'uid', 'user_id'), user.name)}
                          className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition"
                          style={vulnCount > 0
                            ? { background: 'rgba(234,88,12,0.2)', color: '#fb923c', border: '1px solid rgba(234,88,12,0.3)' }
                            : { background: 'rgba(255,255,255,0.05)', color: '#64748b', border: '1px solid rgba(255,255,255,0.08)' }
                          }
                        >
                          <Shield size={11} />
                          {vulnCount} {t("vulnerabilities")}
                        </button>
                      </td>
                      {/* التاريخ */}
                      <td className="px-6 py-4 text-sm" style={{ color: '#64748b' }}>
                        {formatDate(getField(user, 'createdAt', 'created_at'))}
                      </td>
                      {/* الإجراءات */}
                      <td className="px-6 py-4 text-center">
                        <div className="flex justify-center gap-2">
                          <button
                            onClick={() => handleRoleChange(getField(user, 'uid', 'user_id'), user.role)}
                            className="p-2 rounded-lg transition"
                            style={{ color: '#60a5fa' }}
                            onMouseEnter={e => e.currentTarget.style.background = 'rgba(37,99,235,0.15)'}
                            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                            title={t("toggleRole")}
                          >
                            <Users size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteUser(getField(user, 'uid', 'user_id'))}
                            className="p-2 rounded-lg transition"
                            style={{ color: '#f87171' }}
                            onMouseEnter={e => e.currentTarget.style.background = 'rgba(220,38,38,0.15)'}
                            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                            title={t("deleteUser")}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* إحصائيات النظام */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <StatCard
          icon={<Users size={22} style={{ color: '#60a5fa' }} />}
          label={t("totalUsers")}
          value={stats?.total_users ?? users.length}
          accent="#2563eb"
        />
        <StatCard
          icon={<ShieldAlert size={22} style={{ color: '#c4b5fd' }} />}
          label={t("totalAdmins")}
          value={stats?.admin_count ?? users.filter(u => u.role === 'admin').length}
          accent="#7c3aed"
        />
        <StatCard
          icon={<Shield size={22} style={{ color: '#6ee7b7' }} />}
          label={t("totalScans")}
          value={stats?.total_scans ?? users.reduce((acc, u) => acc + (u.scanCount || u.scan_count || 0), 0)}
          accent="#059669"
        />
        <StatCard
          icon={<AlertCircle size={22} style={{ color: '#fb923c' }} />}
          label={t("vulnerabilitiesFound")}
          value={stats?.total_vulnerabilities_found ?? users.reduce((acc, u) => acc + (u.totalVulnerabilities || u.total_vulnerabilities || 0), 0)}
          accent="#ea580c"
        />
      </div>

      {/* Modal: تفاصيل ثغرات المستخدم */}
      {selectedUser && (
        <div
          className="fixed inset-0 flex items-center justify-center z-50 p-4"
          style={{ background: 'rgba(3,8,18,0.85)', backdropFilter: 'blur(6px)' }}
          onClick={closeUserDetails}
        >
          <div
            className="max-w-4xl w-full max-h-[90vh] overflow-hidden"
            style={modalBg}
            onClick={e => e.stopPropagation()}
            dir={isAr ? "rtl" : "ltr"}
          >
            {/* رأس المودال */}
            <div
              className="flex items-center justify-between p-6"
              style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}
            >
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2" style={{ color: '#f1f5f9' }}>
                  <Shield size={20} style={{ color: '#60a5fa' }} />
                  {t("userVulnerabilities")} — {selectedUser.name}
                </h2>
                <p className="text-sm mt-1" style={{ color: '#94a3b8' }}>
                  {userScans.length} {t("scansFound")}
                </p>
              </div>
              <button
                onClick={closeUserDetails}
                className="p-2 rounded-lg transition"
                style={{ color: '#94a3b8' }}
                onMouseEnter={e => e.currentTarget.style.color = '#f1f5f9'}
                onMouseLeave={e => e.currentTarget.style.color = '#94a3b8'}
              >
                <X size={20} />
              </button>
            </div>

            {/* محتوى المودال */}
            <div className="p-6 overflow-y-auto" style={{ maxHeight: '60vh' }}>
              {loadingScans ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="animate-spin" size={32} style={{ color: '#60a5fa' }} />
                  <span className="ms-3" style={{ color: '#94a3b8' }}>{t("loading")}</span>
                </div>
              ) : userScans.length === 0 ? (
                <p className="text-center py-10" style={{ color: '#64748b' }}>{t("noScansForUser")}</p>
              ) : (
                <div className="space-y-4">
                  {userScans.map((scan, idx) => {
                    const vulns = getField(scan, 'vulnerabilities', 'vulnerabilities_found', []);
                    const vulnCount = getField(scan, 'vulnerabilitiesCount', 'vulnerabilities_count', vulns.length);
                    return (
                      <div
                        key={getField(scan, 'scanId', 'scan_id') || idx}
                        className="rounded-xl p-4 transition"
                        style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <p className="font-medium truncate max-w-md" style={{ color: '#f1f5f9' }}>{scan.url}</p>
                            <p className="text-xs mt-1 flex items-center gap-2" style={{ color: '#64748b' }}>
                              <Calendar size={11} />
                              {formatDate(scan.timestamp)}
                              <span>•</span>
                              <span
                                className="px-2 py-0.5 rounded text-xs font-semibold"
                                style={getField(scan, 'status', 'scan_status') === 'completed'
                                  ? { background: 'rgba(16,185,129,0.15)', color: '#6ee7b7' }
                                  : { background: 'rgba(255,255,255,0.05)', color: '#94a3b8' }
                                }
                              >
                                {getField(scan, 'status', 'scan_status')}
                              </span>
                            </p>
                          </div>
                          <span
                            className="px-3 py-1 rounded-full text-xs font-semibold flex-shrink-0"
                            style={vulnCount > 0
                              ? { background: 'rgba(234,88,12,0.2)', color: '#fb923c' }
                              : { background: 'rgba(16,185,129,0.15)', color: '#6ee7b7' }
                            }
                          >
                            {vulnCount} {t("vulnerabilities")}
                          </span>
                        </div>
                        {vulns.length > 0 && (
                          <div
                            className="space-y-2 mt-3 pt-3"
                            style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
                          >
                            {vulns.map((v, i) => (
                              <div
                                key={i}
                                className="flex items-start gap-3 p-3 rounded-lg"
                                style={{ background: 'rgba(255,255,255,0.03)' }}
                              >
                                <div className="flex-shrink-0 mt-0.5">{getSeverityBadge(v.severity)}</div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-sm" style={{ color: '#f1f5f9' }}>{v.type}</p>
                                  <p className="text-xs mt-0.5 truncate" style={{ color: '#94a3b8' }}>
                                    {getField(v, 'description', 'desc')}
                                  </p>
                                  {v.location && (
                                    <p className="text-xs mt-1 flex items-center gap-1" style={{ color: '#64748b' }}>
                                      <Eye size={10} /> {v.location}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ذيل المودال */}
            <div
              className="p-4 flex justify-end"
              style={{ borderTop: '1px solid rgba(255,255,255,0.08)', background: 'rgba(0,0,0,0.2)' }}
            >
              <button
                onClick={closeUserDetails}
                className="px-4 py-2 rounded-lg text-sm font-medium transition"
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  color: '#f1f5f9',
                  border: '1px solid rgba(255,255,255,0.1)',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.13)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
              >
                {t("close")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, accent }) {
  return (
    <div
      className="rounded-xl p-5 transition"
      style={{
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderLeft: `3px solid ${accent}`,
      }}
    >
      <div className="flex items-center gap-3 mb-2">
        {icon}
        <span className="text-sm" style={{ color: '#94a3b8' }}>{label}</span>
      </div>
      <p className="text-3xl font-bold" style={{ color: '#f1f5f9' }}>{value}</p>
    </div>
  );
}