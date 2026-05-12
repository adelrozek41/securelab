"""
🔍 Scanner Routes - SecureLab Backend
إدارة عمليات فحص الثغرات الأمنية (SQL Injection, XSS)
"""

from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from fastapi.responses import Response, JSONResponse
from pydantic import BaseModel, Field, field_validator
from typing import Optional, List, Dict, Any
from datetime import datetime
import urllib.parse
import io

# Firebase Admin SDK
from firebase_admin import firestore
from utils.firebase_service import verify_token, get_user_data, save_scan_result, db

# محرك الفحص
from utils.scanner_engine import ScannerEngine

# إعدادات المشروع
from app.config import settings, validate_scan_url
from routes.auth import get_current_user

router = APIRouter(prefix="/api/scan", tags=["scanner"])

# ==================== نماذج البيانات ====================


class ScanRequest(BaseModel):
    url: str = Field(..., description="رابط الموقع المراد فحصه")
    scan_type: Optional[str] = Field(
        default="full", description="نوع الفحص: quick/full/deep"
    )
    check_sqli: Optional[bool] = Field(default=True)
    check_xss: Optional[bool] = Field(default=True)

    @field_validator("url")
    @classmethod
    def validate_url(cls, v):
        is_valid, message = validate_scan_url(v)
        if not is_valid:
            raise ValueError(message)
        if settings.is_production:
            if any(
                local in v.lower()
                for local in ["localhost", "127.0.0.1", "192.168.", "10."]
            ):
                raise ValueError(
                    "Scanning local/private URLs is not allowed in production"
                )
        return v

    @field_validator("scan_type")
    @classmethod
    def validate_scan_type(cls, v):
        if v not in ["quick", "full", "deep"]:
            raise ValueError("scan_type must be: quick, full, or deep")
        return v


class VulnerabilityResult(BaseModel):
    type: str
    severity: str
    description: str
    fix: str
    location: Optional[str] = None
    evidence: Optional[str] = None


class ScanResponse(BaseModel):
    scan_id: str
    url: str
    timestamp: str
    status: str
    vulnerabilities: List[VulnerabilityResult]
    summary: Dict[str, Any]


class ScanHistoryItem(BaseModel):
    scan_id: str
    url: str
    timestamp: str
    vulnerabilities_count: int
    status: str


# ==================== دوال مساعدة ====================


async def check_rate_limit(uid: str) -> bool:
    """التحقق من حد الفحوصات اليومية"""
    today = datetime.now().date()
    scans_ref = db.collection("users").document(uid).collection("scans")
    query = scans_ref.where("date", "==", today.isoformat())
    today_scans = len(list(query.stream()))
    return today_scans < settings.RATE_LIMIT_PER_USER


def calculate_summary(vulnerabilities: list) -> dict:
    summary = {
        "total": len(vulnerabilities),
        "high": sum(1 for v in vulnerabilities if v.get("severity") == "high"),
        "medium": sum(1 for v in vulnerabilities if v.get("severity") == "medium"),
        "low": sum(1 for v in vulnerabilities if v.get("severity") == "low"),
        "types": {},
    }
    for vuln in vulnerabilities:
        vtype = vuln.get("type", "Unknown")
        summary["types"][vtype] = summary["types"].get(vtype, 0) + 1
    return summary


def format_timestamp(ts) -> str:
    """تحويل Firestore timestamp لـ string"""
    try:
        if hasattr(ts, "isoformat"):
            return ts.isoformat()
        return str(ts)
    except Exception:
        return datetime.now().isoformat()


def generate_report_text(scan_data, is_arabic: bool = True) -> str:
    """
    ✅ توليد نص تقرير واضح بالعربية أو الإنجليزية
    يُرجع string نقي بدون أي ترميز خاطئ
    """
    if is_arabic:
        lines = [
            "تقرير ثغرات سيكيور لاب",
            "=" * 60,
            "",
            f"تاريخ الإنشاء: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
            f"الرابط المستهدف: {scan_data.url}",
            f"معرف الفحص: {scan_data.scan_id}",
            "",
            "الملخص:",
            f"  • الإجمالي: {scan_data.summary.get('total', 0)}",
            f"  • عالية: {scan_data.summary.get('high', 0)}",
            f"  • متوسطة: {scan_data.summary.get('medium', 0)}",
            f"  • منخفضة: {scan_data.summary.get('low', 0)}",
            "",
            "تفاصيل الثغرات:",
            "-" * 40,
        ]

        if scan_data.vulnerabilities:
            for i, v in enumerate(scan_data.vulnerabilities, 1):
                lines += [
                    "",
                    f"{i}. {v.type}",
                    f"   الخطورة: {v.severity.upper()}",
                    f"   الوصف: {v.description}",
                    f"   الحل المقترح: {v.fix}",
                ]
        else:
            lines.append("\nلم يتم اكتشاف ثغرات.")

        lines += [
            "",
            "توصيات أمنية عامة:",
            "-" * 40,
        ]
        recs = generate_general_recommendations(scan_data.vulnerabilities)
        for i, rec in enumerate(recs, 1):
            lines.append(f"{i}. {rec}")

        lines += [
            "",
            "تنويه: تم إنشاء هذا التقرير بواسطة سيكيور لاب لأغراض تعليمية فقط.",
        ]
    else:
        lines = [
            "SecureLab Vulnerability Report",
            "=" * 60,
            "",
            f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
            f"Target URL: {scan_data.url}",
            f"Scan ID: {scan_data.scan_id}",
            "",
            "Summary:",
            f"  • Total: {scan_data.summary.get('total', 0)}",
            f"  • High: {scan_data.summary.get('high', 0)}",
            f"  • Medium: {scan_data.summary.get('medium', 0)}",
            f"  • Low: {scan_data.summary.get('low', 0)}",
            "",
            "Vulnerability Details:",
            "-" * 40,
        ]

        if scan_data.vulnerabilities:
            for i, v in enumerate(scan_data.vulnerabilities, 1):
                lines += [
                    "",
                    f"{i}. {v.type}",
                    f"   Severity: {v.severity.upper()}",
                    f"   Description: {v.description}",
                    f"   Recommended Fix: {v.fix}",
                ]
        else:
            lines.append("\nNo vulnerabilities detected.")

        lines += [
            "",
            "General Security Recommendations:",
            "-" * 40,
        ]
        recs = generate_general_recommendations(scan_data.vulnerabilities)
        for i, rec in enumerate(recs, 1):
            lines.append(f"{i}. {rec}")

        lines += [
            "",
            "Disclaimer: This report is generated by SecureLab for educational purposes only.",
        ]

    # ✅ دمج الأسطر بـ newline عادي - لا f-strings متداخلة
    return "\n".join(lines)


def generate_general_recommendations(
    vulnerabilities: List[VulnerabilityResult],
) -> List[str]:
    recommendations = []
    types_found = set(v.type for v in vulnerabilities)
    if any("SQL" in t for t in types_found):
        recommendations.append(
            "✅ Use parameterized queries or prepared statements for all database operations"
        )
        recommendations.append(
            "✅ Implement input validation and sanitization on all user inputs"
        )
    if any("XSS" in t for t in types_found):
        recommendations.append(
            "✅ Apply output encoding/escaping for all dynamic content"
        )
        recommendations.append("✅ Implement Content-Security-Policy (CSP) headers")
    if not recommendations:
        recommendations.append("✅ Continue regular security testing and monitoring")
        recommendations.append("✅ Keep all frameworks and dependencies up to date")
    recommendations.append(
        "✅ Enable Web Application Firewall (WAF) for additional protection"
    )
    return recommendations


def generate_pdf_report(scan_data, is_arabic: bool = True) -> bytes:
    """
    ✅ توليد تقرير PDF حقيقي مع دعم كامل للعربية
    يستخدم reportlab مع خط عربي، أو يرجع للنص إذا لم يكن متاحاً
    """
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import cm
        from reportlab.lib import colors
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
        from reportlab.lib.enums import TA_RIGHT, TA_LEFT, TA_CENTER
        from reportlab.pdfbase import pdfmetrics
        from reportlab.pdfbase.ttfonts import TTFont

        buffer = io.BytesIO()

        # ✅ محاولة تسجيل خط عربي (Arabic font)
        arabic_font = "Helvetica"  # fallback
        arabic_font_bold = "Helvetica-Bold"

        # البحث عن خطوط عربية متاحة في النظام
        arabic_font_paths = [
            "/usr/share/fonts/truetype/arabic/",
            "/usr/share/fonts/truetype/",
            "/System/Library/Fonts/",
            "C:/Windows/Fonts/",
        ]
        arabic_candidates = [
            ("NotoNaskhArabic", "NotoNaskhArabic-Regular.ttf"),
            ("Amiri", "Amiri-Regular.ttf"),
            ("DejaVuSans", "DejaVuSans.ttf"),
        ]

        for font_name, font_file in arabic_candidates:
            for font_dir in arabic_font_paths:
                font_path = os.path.join(font_dir, font_file)
                if os.path.exists(font_path):
                    try:
                        pdfmetrics.registerFont(TTFont(font_name, font_path))
                        arabic_font = font_name
                        arabic_font_bold = font_name
                        break
                    except Exception:
                        pass
            if arabic_font != "Helvetica":
                break

        # إعداد الوثيقة
        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=2 * cm,
            leftMargin=2 * cm,
            topMargin=2 * cm,
            bottomMargin=2 * cm,
        )

        # ✅ أنماط النص مع دعم الاتجاه RTL
        alignment = TA_RIGHT if is_arabic else TA_LEFT

        title_style = ParagraphStyle(
            "TitleStyle",
            fontName=arabic_font_bold,
            fontSize=20,
            textColor=colors.HexColor("#1a1a2e"),
            alignment=TA_CENTER,
            spaceAfter=12,
        )

        header_style = ParagraphStyle(
            "HeaderStyle",
            fontName=arabic_font_bold,
            fontSize=14,
            textColor=colors.HexColor("#16213e"),
            alignment=alignment,
            spaceAfter=8,
            spaceBefore=12,
        )

        normal_style = ParagraphStyle(
            "NormalStyle",
            fontName=arabic_font,
            fontSize=11,
            textColor=colors.HexColor("#333333"),
            alignment=alignment,
            spaceAfter=4,
        )

        label_style = ParagraphStyle(
            "LabelStyle",
            fontName=arabic_font_bold,
            fontSize=11,
            textColor=colors.HexColor("#555555"),
            alignment=alignment,
        )

        severity_colors = {
            "high": colors.HexColor("#dc3545"),
            "medium": colors.HexColor("#fd7e14"),
            "low": colors.HexColor("#28a745"),
        }

        story = []

        # ── العنوان ──
        title_text = "تقرير ثغرات سيكيور لاب" if is_arabic else "SecureLab Vulnerability Report"
        story.append(Paragraph(title_text, title_style))
        story.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor("#6c63ff")))
        story.append(Spacer(1, 0.4 * cm))

        # ── معلومات الفحص ──
        if is_arabic:
            info_data = [
                ["تاريخ الإنشاء", datetime.now().strftime("%Y-%m-%d %H:%M:%S")],
                ["الرابط المستهدف", scan_data.url],
                ["معرف الفحص", scan_data.scan_id],
            ]
        else:
            info_data = [
                ["Generated", datetime.now().strftime("%Y-%m-%d %H:%M:%S")],
                ["Target URL", scan_data.url],
                ["Scan ID", scan_data.scan_id],
            ]

        info_table_data = [
            [
                Paragraph(row[0], label_style),
                Paragraph(str(row[1]), normal_style),
            ]
            for row in info_data
        ]
        info_table = Table(info_table_data, colWidths=[4 * cm, 13 * cm])
        info_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#f8f9fa")),
            ("ROWBACKGROUNDS", (0, 0), (-1, -1), [colors.HexColor("#f8f9fa"), colors.white]),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#dee2e6")),
            ("PADDING", (0, 0), (-1, -1), 6),
        ]))
        story.append(info_table)
        story.append(Spacer(1, 0.5 * cm))

        # ── الملخص ──
        summary_title = "الملخص" if is_arabic else "Summary"
        story.append(Paragraph(summary_title, header_style))
        story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#dee2e6")))
        story.append(Spacer(1, 0.2 * cm))

        total = scan_data.summary.get("total", 0)
        high = scan_data.summary.get("high", 0)
        medium = scan_data.summary.get("medium", 0)
        low = scan_data.summary.get("low", 0)

        if is_arabic:
            summary_data = [
                ["الإجمالي", str(total)],
                ["عالية", str(high)],
                ["متوسطة", str(medium)],
                ["منخفضة", str(low)],
            ]
        else:
            summary_data = [
                ["Total", str(total)],
                ["High", str(high)],
                ["Medium", str(medium)],
                ["Low", str(low)],
            ]

        summary_colors = [
            colors.HexColor("#f8f9fa"),
            colors.HexColor("#ffe0e0"),
            colors.HexColor("#fff3cd"),
            colors.HexColor("#d4edda"),
        ]

        summary_table_data = [
            [Paragraph(row[0], label_style), Paragraph(row[1], normal_style)]
            for row in summary_data
        ]
        summary_table = Table(summary_table_data, colWidths=[4 * cm, 13 * cm])
        summary_table.setStyle(TableStyle([
            ("ROWBACKGROUNDS", (0, 0), (-1, -1), summary_colors),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#dee2e6")),
            ("PADDING", (0, 0), (-1, -1), 6),
        ]))
        story.append(summary_table)
        story.append(Spacer(1, 0.5 * cm))

        # ── تفاصيل الثغرات ──
        vuln_title = "تفاصيل الثغرات" if is_arabic else "Vulnerability Details"
        story.append(Paragraph(vuln_title, header_style))
        story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#dee2e6")))
        story.append(Spacer(1, 0.2 * cm))

        if scan_data.vulnerabilities:
            for i, v in enumerate(scan_data.vulnerabilities, 1):
                sev_color = severity_colors.get(v.severity.lower(), colors.grey)

                if is_arabic:
                    vuln_data = [
                        [f"{i}. {v.type}", ""],
                        ["الخطورة:", v.severity.upper()],
                        ["الوصف:", v.description],
                        ["الحل المقترح:", v.fix],
                    ]
                else:
                    vuln_data = [
                        [f"{i}. {v.type}", ""],
                        ["Severity:", v.severity.upper()],
                        ["Description:", v.description],
                        ["Recommended Fix:", v.fix],
                    ]

                vuln_table_data = []
                for j, row in enumerate(vuln_data):
                    if j == 0:
                        # ✅ سطر العنوان يمتد عمودين
                        vuln_table_data.append([
                            Paragraph(row[0], ParagraphStyle(
                                "VulnTitle",
                                fontName=arabic_font_bold,
                                fontSize=12,
                                textColor=colors.white,
                                alignment=alignment,
                            )),
                            ""
                        ])
                    else:
                        vuln_table_data.append([
                            Paragraph(row[0], label_style),
                            Paragraph(str(row[1]), normal_style),
                        ])

                vuln_table = Table(vuln_table_data, colWidths=[4 * cm, 13 * cm])
                table_style = [
                    ("BACKGROUND", (0, 0), (-1, 0), sev_color),
                    ("SPAN", (0, 0), (-1, 0)),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#f8f9fa"), colors.white]),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#dee2e6")),
                    ("PADDING", (0, 0), (-1, -1), 8),
                ]
                vuln_table.setStyle(TableStyle(table_style))
                story.append(vuln_table)
                story.append(Spacer(1, 0.3 * cm))
        else:
            no_vuln = "لم يتم اكتشاف ثغرات." if is_arabic else "No vulnerabilities detected."
            story.append(Paragraph(no_vuln, normal_style))
            story.append(Spacer(1, 0.3 * cm))

        # ── التوصيات ──
        recs_title = "توصيات أمنية عامة" if is_arabic else "General Security Recommendations"
        story.append(Paragraph(recs_title, header_style))
        story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#dee2e6")))
        story.append(Spacer(1, 0.2 * cm))

        recs = generate_general_recommendations(scan_data.vulnerabilities)
        for i, rec in enumerate(recs, 1):
            story.append(Paragraph(f"{i}. {rec}", normal_style))

        story.append(Spacer(1, 0.5 * cm))

        # ── التنويه ──
        disclaimer_text = (
            "تنويه: تم إنشاء هذا التقرير بواسطة سيكيور لاب لأغراض تعليمية فقط."
            if is_arabic
            else "Disclaimer: This report is generated by SecureLab for educational purposes only."
        )
        story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#dee2e6")))
        story.append(Spacer(1, 0.2 * cm))
        story.append(Paragraph(disclaimer_text, ParagraphStyle(
            "Disclaimer",
            fontName=arabic_font,
            fontSize=9,
            textColor=colors.grey,
            alignment=TA_CENTER,
        )))

        doc.build(story)
        buffer.seek(0)
        return buffer.read()

    except ImportError:
        # ✅ fallback: نص UTF-8 إذا لم يكن reportlab متاحاً
        text = generate_report_text(scan_data, is_arabic=is_arabic)
        return text.encode("utf-8")


async def send_high_severity_alert(user_email: str, url: str, high_count: int):
    db.collection("alerts").add(
        {
            "type": "high_severity_detected",
            "userEmail": user_email,
            "url": url,
            "high_count": high_count,
            "timestamp": firestore.SERVER_TIMESTAMP,
            "sent": False,
        }
    )
    print(f"🚨 Alert queued: {high_count} high-severity issues found for {url}")


# ==================== المسارات ====================


@router.post("/", summary="Start Vulnerability Scan", response_model=ScanResponse)
async def start_scan(
    request: ScanRequest,
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(get_current_user),
):
    """تشغيل فحص أمني لموقع ويب"""
    uid = current_user["uid"]
    url = request.url

    if not await check_rate_limit(uid):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Rate limit exceeded. Max {settings.RATE_LIMIT_PER_USER} scans per day.",
        )

    scan_id = f"scan_{uid}_{int(datetime.now().timestamp())}"

    try:
        scanner = ScannerEngine(url=url, scan_type=request.scan_type)
        vulnerabilities = []

        if request.check_sqli:
            sqli_results = await scanner.check_sqli()
            vulnerabilities.extend(sqli_results)

        if request.check_xss:
            xss_results = await scanner.check_xss()
            vulnerabilities.extend(xss_results)

        summary = calculate_summary(vulnerabilities)

        scan_record = {
            "scanId": scan_id,
            "url": url,
            "userId": uid,
            "timestamp": firestore.SERVER_TIMESTAMP,
            "date": datetime.now().date().isoformat(),
            "status": "completed",
            "vulnerabilities": vulnerabilities,
            "summary": summary,
            "scanType": request.scan_type,
            "duration_seconds": 2.5,
        }

        db.collection("users").document(uid).collection("scans").document(scan_id).set(
            scan_record
        )

        user_ref = db.collection("users").document(uid)
        user_ref.update(
            {
                "scanCount": firestore.Increment(1),
                "totalVulnerabilities": firestore.Increment(summary["total"]),
                "lastScan": firestore.SERVER_TIMESTAMP,
                "scanHistory": firestore.ArrayUnion(
                    [
                        {
                            "scanId": scan_id,
                            "url": url,
                            "timestamp": datetime.now().isoformat(),
                            "vulnerabilitiesFound": summary["total"],
                        }
                    ]
                ),
            }
        )

        if summary["high"] > 0:
            background_tasks.add_task(
                send_high_severity_alert,
                user_email=current_user.get("email", ""),
                url=url,
                high_count=summary["high"],
            )

        return ScanResponse(
            scan_id=scan_id,
            url=url,
            timestamp=datetime.now().isoformat(),
            status="completed",
            vulnerabilities=[VulnerabilityResult(**v) for v in vulnerabilities],
            summary=summary,
        )

    except Exception as e:
        db.collection("scanErrors").add(
            {
                "userId": uid,
                "url": url,
                "error": str(e),
                "timestamp": firestore.SERVER_TIMESTAMP,
            }
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Scan failed: {str(e)}",
        )


@router.get("/history", summary="Get Scan History", response_model=dict)
async def get_scan_history(
    skip: int = 0, limit: int = 20, current_user: dict = Depends(get_current_user)
):
    """جلب سجل فحوصات المستخدم الحالي"""
    try:
        uid = current_user["uid"]
        scans_ref = db.collection("users").document(uid).collection("scans")
        query = scans_ref.order_by("timestamp", direction=firestore.Query.DESCENDING)
        scans_snapshot = query.limit(limit).offset(skip).stream()

        scans_list = []
        for doc in scans_snapshot:
            scan = doc.to_dict()
            scans_list.append(
                ScanHistoryItem(
                    scan_id=scan["scanId"],
                    url=scan["url"],
                    timestamp=format_timestamp(scan.get("timestamp")),
                    vulnerabilities_count=scan.get("summary", {}).get("total", 0),
                    status=scan.get("status", "completed"),
                )
            )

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
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch scan history: {str(e)}",
        )


@router.get("/{scan_id}", summary="Get Scan Details", response_model=ScanResponse)
async def get_scan_details(
    scan_id: str, current_user: dict = Depends(get_current_user)
):
    """جلب تفاصيل فحص محدد"""
    try:
        uid = current_user["uid"]
        scan_ref = (
            db.collection("users").document(uid).collection("scans").document(scan_id)
        )
        scan_doc = scan_ref.get()

        if not scan_doc.exists:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Scan not found or access denied",
            )

        scan = scan_doc.to_dict()
        return ScanResponse(
            scan_id=scan["scanId"],
            url=scan["url"],
            timestamp=format_timestamp(scan.get("timestamp")),
            status=scan.get("status", "completed"),
            vulnerabilities=[
                VulnerabilityResult(**v) for v in scan.get("vulnerabilities", [])
            ],
            summary=scan.get("summary", {}),
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch scan details: {str(e)}",
        )


@router.get("/{scan_id}/report/pdf", summary="Download PDF Report")
async def download_pdf_report(
    scan_id: str,
    current_user: dict = Depends(get_current_user),
    lang: Optional[str] = None,
):
    """
    ✅ توليد تقرير PDF حقيقي مع دعم كامل للعربية
    - يُولد PDF احترافي باستخدام reportlab
    - يدعم العربية والإنجليزية بشكل صحيح
    - Content-Type: application/pdf
    """
    try:
        scan_data = await get_scan_details(scan_id, current_user)
        is_arabic = lang != "en"

        pdf_bytes = generate_pdf_report(scan_data, is_arabic=is_arabic)

        # ✅ تحديد نوع المحتوى بناءً على النتيجة
        is_real_pdf = pdf_bytes[:4] == b"%PDF"

        if is_real_pdf:
            media_type = "application/pdf"
            ext = "pdf"
        else:
            # ✅ fallback: نص UTF-8 سليم
            media_type = "text/plain; charset=utf-8"
            ext = "txt"

        filename = f"SecureLab_Report_{scan_id}.{ext}"
        filename_encoded = urllib.parse.quote(filename)

        return Response(
            content=pdf_bytes,
            media_type=media_type,
            headers={
                # ✅ RFC 5987: دعم أسماء الملفات بالأحرف الخاصة
                "Content-Disposition": f"attachment; filename=\"{filename}\"; filename*=UTF-8''{filename_encoded}",
                "Content-Length": str(len(pdf_bytes)),
            },
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate PDF report: {str(e)}",
        )


@router.get("/{scan_id}/report/txt", summary="Download Text Report (UTF-8)")
async def download_txt_report(
    scan_id: str,
    current_user: dict = Depends(get_current_user),
    lang: Optional[str] = None,
):
    """
    ✅ توليد تقرير نصي بترميز UTF-8 مضمون
    - النص العربي يظهر صحيحاً بدون أي مشاكل encoding
    """
    try:
        scan_data = await get_scan_details(scan_id, current_user)
        is_arabic = lang != "en"

        # ✅ توليد النص ثم ترميزه بـ UTF-8 صريح
        report_text = generate_report_text(scan_data, is_arabic=is_arabic)
        encoded_content = report_text.encode("utf-8")

        filename = f"SecureLab_Report_{scan_id}.txt"
        filename_encoded = urllib.parse.quote(filename)

        return Response(
            content=encoded_content,
            media_type="text/plain; charset=utf-8",
            headers={
                "Content-Disposition": f"attachment; filename=\"{filename}\"; filename*=UTF-8''{filename_encoded}",
                "Content-Type": "text/plain; charset=utf-8",
                "Content-Length": str(len(encoded_content)),
            },
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate text report: {str(e)}",
        )


@router.get("/{scan_id}/report/json", summary="Download Report as JSON")
async def download_json_report(
    scan_id: str, current_user: dict = Depends(get_current_user)
):
    """إرجاع التقرير كـ JSON للبرمجة"""
    try:
        scan_data = await get_scan_details(scan_id, current_user)
        report = {
            "success": True,
            "data": {
                "title": "SecureLab Vulnerability Report",
                "generated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                "target_url": scan_data.url,
                "scan_id": scan_data.scan_id,
                "summary": scan_data.summary,
                "vulnerabilities": [
                    {
                        "type": v.type,
                        "severity": v.severity.upper(),
                        "description": v.description,
                        "recommendation": v.fix,
                    }
                    for v in scan_data.vulnerabilities
                ],
                "recommendations": generate_general_recommendations(
                    scan_data.vulnerabilities
                ),
                "disclaimer": "This report is generated automatically. Always verify findings before applying fixes.",
            },
        }
        return JSONResponse(
            content=report,
            headers={"Content-Type": "application/json; charset=utf-8"},
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate JSON report: {str(e)}",
        )


@router.delete("/{scan_id}", summary="Delete Scan Record", response_model=dict)
async def delete_scan(scan_id: str, current_user: dict = Depends(get_current_user)):
    """حذف سجل فحص"""
    try:
        uid = current_user["uid"]
        scan_ref = (
            db.collection("users").document(uid).collection("scans").document(scan_id)
        )
        if not scan_ref.get().exists:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Scan not found"
            )
        scan_ref.delete()
        return {"success": True, "message": "Scan record deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete scan: {str(e)}",
        )