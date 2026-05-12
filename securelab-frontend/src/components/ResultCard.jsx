// src/components/ResultCard.jsx
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  AlertCircle,
  Info,
  ChevronDown,
  ChevronUp,
  MapPin,
  Eye,
  Wrench,
  Shield,
} from "lucide-react";

const severityConfig = {
  high: {
    accentColor: "#ef4444",
    accentBg: "rgba(239,68,68,0.12)",
    accentBorder: "rgba(239,68,68,0.28)",
    badgeBg: "rgba(239,68,68,0.18)",
    badgeColor: "#fca5a5",
    icon: <AlertTriangle size={18} style={{ color: "#f87171", flexShrink: 0, marginTop: 2 }} />,
    labelKey: "severityHigh",
  },
  medium: {
    accentColor: "#f59e0b",
    accentBg: "rgba(245,158,11,0.1)",
    accentBorder: "rgba(245,158,11,0.25)",
    badgeBg: "rgba(245,158,11,0.18)",
    badgeColor: "#fde68a",
    icon: <AlertCircle size={18} style={{ color: "#fbbf24", flexShrink: 0, marginTop: 2 }} />,
    labelKey: "severityMedium",
  },
  low: {
    accentColor: "#3b82f6",
    accentBg: "rgba(59,130,246,0.1)",
    accentBorder: "rgba(59,130,246,0.25)",
    badgeBg: "rgba(59,130,246,0.18)",
    badgeColor: "#93c5fd",
    icon: <Info size={18} style={{ color: "#60a5fa", flexShrink: 0, marginTop: 2 }} />,
    labelKey: "severityLow",
  },
};

export default function ResultCard({
  type,
  severity = "low",
  description,
  fix,
  location = "",
  evidence = "",
  isAr = false,
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const cfg = severityConfig[severity] || severityConfig.low;

  return (
    <div
      className="overflow-hidden rounded-2xl transition-all duration-200"
      style={{
        background: cfg.accentBg,
        border: `1px solid ${cfg.accentBorder}`,
        borderLeft: `3px solid ${cfg.accentColor}`,
      }}
    >
      {/* Header */}
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            {cfg.icon}
            <div className="min-w-0 flex-1">
              <h3
                className="text-sm font-bold leading-snug"
                style={{ color: "#f1f5f9" }}
              >
                {type}
              </h3>
              {location && (
                <p
                  className="mt-1 flex items-center gap-1 truncate text-xs"
                  style={{ color: "#64748b" }}
                >
                  <MapPin size={10} />
                  <span className="truncate">{location}</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <span
              className="text-xs font-bold px-2.5 py-1 rounded-full"
              style={{
                background: cfg.badgeBg,
                color: cfg.badgeColor,
                border: `1px solid ${cfg.accentBorder}`,
              }}
            >
              {t(cfg.labelKey)}
            </span>
            <button
              onClick={() => setExpanded(!expanded)}
              className="p-1.5 rounded-lg transition"
              style={{
                background: "rgba(255,255,255,0.07)",
                border: "1px solid rgba(255,255,255,0.1)",
                color: "#94a3b8",
                cursor: "pointer",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = "rgba(255,255,255,0.13)")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.background = "rgba(255,255,255,0.07)")
              }
              aria-label="toggle details"
            >
              {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>
        </div>

        {/* Description */}
        <p
          className="text-sm mt-3 leading-relaxed"
          style={{ color: "#cbd5e1" }}
        >
          {description}
        </p>

        {/* Show details button */}
        {!expanded && (
          <button
            onClick={() => setExpanded(true)}
            className="mt-3 text-xs font-semibold flex items-center gap-1 transition"
            style={{
              color: cfg.accentColor,
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: 0,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.75")}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
          >
            <ChevronDown size={12} />
            {isAr ? "عرض التفاصيل والحل" : "Show Details & Fix"}
          </button>
        )}
      </div>

      {/* Expanded Content */}
      {expanded && (
        <div
          className="px-5 pb-5 space-y-3"
          style={{ borderTop: `1px solid ${cfg.accentBorder}`, paddingTop: 16 }}
        >
          {/* Evidence */}
          {evidence && (
            <div
              className="flex items-start gap-2 rounded-xl px-3 py-2.5 text-xs"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
                color: "#94a3b8",
              }}
            >
              <Eye size={13} style={{ marginTop: 1, flexShrink: 0, color: "#64748b" }} />
              <span>
                <span className="font-semibold" style={{ color: "#f1f5f9" }}>
                  {isAr ? "الدليل: " : "Evidence: "}
                </span>
                {evidence}
              </span>
            </div>
          )}

          {/* Fix */}
          {fix && (
            <div
              className="rounded-xl px-4 py-3"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              <p
                className="text-xs font-bold mb-2 flex items-center gap-1.5"
                style={{ color: "#94a3b8" }}
              >
                <Wrench size={12} style={{ color: "#6ee7b7" }} />
                {isAr ? "الحل المقترح" : "Recommended Fix"}
              </p>
              <p
                className="text-sm leading-relaxed"
                style={{ color: "#cbd5e1" }}
              >
                {fix}
              </p>
            </div>
          )}

          {/* Shield note */}
          <div
            className="flex items-center gap-2 text-xs rounded-lg px-3 py-2"
            style={{
              background: "rgba(16,185,129,0.07)",
              border: "1px solid rgba(16,185,129,0.15)",
              color: "#6ee7b7",
            }}
          >
            <Shield size={11} />
            {isAr
              ? "طبّق الحل المقترح لتأمين موقعك."
              : "Apply the recommended fix to secure your site."}
          </div>
        </div>
      )}
    </div>
  );
}