import csv
import io
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List
from . import db

OPEN_STATUSES = {"SUBMITTED", "ASSIGNED", "VERIFIED", "IN_PROGRESS", "REOPENED"}
CLOSED_STATUSES = {"RESOLVED", "CLOSED"}


def _parse_dt(val: Any) -> datetime:
    if isinstance(val, datetime):
        return val if val.tzinfo else val.replace(tzinfo=timezone.utc)
    s = str(val or "").strip()
    if not s:
        return datetime.now(timezone.utc)
    try:
        s_norm = s.replace("Z", "+00:00").replace(" ", "T")
        dt = datetime.fromisoformat(s_norm)
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except Exception:
        return datetime.now(timezone.utc)


def get_overview() -> Dict[str, Any]:
    now = datetime.now(timezone.utc)
    complaints = db.fetch_all(
        """
        SELECT c.*, w.code AS ward_code, w.name_en AS ward_name,
               cat.name_en AS category_name, cat.color AS category_color
        FROM complaints c
        JOIN wards w ON w.id = c.ward_id
        LEFT JOIN categories cat ON cat.code = c.category_code
        """
    )
    feedbacks = db.fetch_all("SELECT rating, sentiment FROM citizen_feedback")
    tankers = db.fetch_all("SELECT status FROM water_tankers")
    deliveries = db.fetch_all("SELECT status FROM tanker_deliveries")
    setu = db.fetch_all("SELECT status, appointment_date FROM setu_appointments")
    wards = db.fetch_all("SELECT id, code, name_en FROM wards ORDER BY zone_number")

    total = len(complaints)
    open_cnt = 0
    resolved_cnt = 0
    breached_cnt = 0
    at_risk_cnt = 0
    escalated_cnt = 0
    met_sla_cnt = 0
    res_hours: List[float] = []

    by_status: Dict[str, int] = {}
    by_category: Dict[str, Dict[str, Any]] = {}
    by_channel: Dict[str, int] = {}
    by_ward: Dict[int, Dict[str, Any]] = {
        w["id"]: {
            "ward_id": w["id"],
            "code": w["code"],
            "ward_name": w["name_en"],
            "total": 0,
            "open": 0,
            "resolved": 0,
            "breached": 0,
            "sla_pct": 100.0,
        }
        for w in wards
    }

    today_str = now.date().isoformat()
    daily: Dict[str, Dict[str, Any]] = {}
    for offset in range(13, -1, -1):
        d = (now.date() - timedelta(days=offset)).isoformat()
        daily[d] = {"date": d, "label": (now.date() - timedelta(days=offset)).strftime("%d %b"), "filed": 0, "resolved": 0}

    for c in complaints:
        st = c["status"]
        by_status[st] = by_status.get(st, 0) + 1
        ch = c.get("channel") or "WEB"
        by_channel[ch] = by_channel.get(ch, 0) + 1

        cat_code = c["category_code"]
        if cat_code not in by_category:
            by_category[cat_code] = {
                "code": cat_code,
                "name": c.get("category_name") or cat_code,
                "color": c.get("category_color") or "#0F2D52",
                "total": 0,
                "open": 0,
                "resolved": 0,
                "breached": 0,
            }
        by_category[cat_code]["total"] += 1

        w_bucket = by_ward.get(c["ward_id"])
        if w_bucket:
            w_bucket["total"] += 1

        created_dt = _parse_dt(c["created_at"])
        due_dt = _parse_dt(c["sla_due_at"])
        c_day = created_dt.date().isoformat()
        if c_day in daily:
            daily[c_day]["filed"] += 1

        if (c.get("escalation_level") or 0) > 0:
            escalated_cnt += 1

        if st in CLOSED_STATUSES:
            resolved_cnt += 1
            by_category[cat_code]["resolved"] += 1
            if w_bucket:
                w_bucket["resolved"] += 1
            res_dt = _parse_dt(c.get("resolved_at") or c.get("updated_at"))
            hrs = max(0.2, (res_dt - created_dt).total_seconds() / 3600.0)
            res_hours.append(hrs)
            if res_dt <= due_dt and not c.get("sla_breached"):
                met_sla_cnt += 1
            r_day = res_dt.date().isoformat()
            if r_day in daily:
                daily[r_day]["resolved"] += 1
        elif st in OPEN_STATUSES:
            open_cnt += 1
            by_category[cat_code]["open"] += 1
            if w_bucket:
                w_bucket["open"] += 1
            if now > due_dt or c.get("sla_breached"):
                breached_cnt += 1
                by_category[cat_code]["breached"] += 1
                if w_bucket:
                    w_bucket["breached"] += 1
            else:
                total_ms = max(1.0, float(c.get("sla_hours") or 24) * 3600.0)
                used = (now - created_dt).total_seconds()
                if used / total_ms >= 0.75:
                    at_risk_cnt += 1
                met_sla_cnt += 1

    sla_compliance = round((met_sla_cnt / total) * 100, 1) if total else 100.0
    avg_res_hours = round(sum(res_hours) / len(res_hours), 1) if res_hours else 0.0

    for wb in by_ward.values():
        wb["sla_pct"] = round(((wb["total"] - wb["breached"]) / wb["total"]) * 100, 1) if wb["total"] else 100.0

    avg_rating = round(sum(int(f["rating"]) for f in feedbacks) / len(feedbacks), 2) if feedbacks else 0.0
    sentiment_counts = {"POSITIVE": 0, "NEUTRAL": 0, "NEGATIVE": 0}
    for f in feedbacks:
        s = f.get("sentiment") or "NEUTRAL"
        if s in sentiment_counts:
            sentiment_counts[s] += 1

    active_tankers = sum(1 for t in tankers if t["status"] in ("FILLING", "DISPATCHED", "IN_TRANSIT"))
    verified_deliveries = sum(1 for d in deliveries if d["status"] == "VERIFIED")
    setu_today = sum(1 for s in setu if str(s["appointment_date"]) == today_str and s["status"] != "CANCELLED")
    setu_active = sum(1 for s in setu if s["status"] in ("BOOKED", "CHECKED_IN"))

    return {
        "kpis": {
            "total_complaints": total,
            "open_complaints": open_cnt,
            "resolved_complaints": resolved_cnt,
            "resolution_rate_pct": round((resolved_cnt / total) * 100, 1) if total else 0.0,
            "sla_compliance_pct": sla_compliance,
            "sla_breached": breached_cnt,
            "sla_at_risk": at_risk_cnt,
            "escalated_count": escalated_cnt,
            "avg_resolution_hours": avg_res_hours,
            "avg_rating": avg_rating,
            "feedback_count": len(feedbacks),
            "active_tankers": active_tankers,
            "total_tankers": len(tankers),
            "verified_deliveries": verified_deliveries,
            "setu_today": setu_today,
            "setu_active": setu_active,
        },
        "by_status": [{"status": k, "count": v} for k, v in by_status.items()],
        "by_category": sorted(by_category.values(), key=lambda x: x["total"], reverse=True),
        "by_channel": [{"channel": k, "count": v} for k, v in by_channel.items()],
        "by_ward": list(by_ward.values()),
        "daily_trend": list(daily.values()),
        "sentiment": sentiment_counts,
        "generated_at": now.isoformat(),
    }


def get_officer_performance() -> List[Dict[str, Any]]:
    staff = db.fetch_all(
        """
        SELECT u.id, u.full_name, u.role, u.department, u.designation, u.employee_code,
               u.phone, u.is_on_duty, w.name_en AS ward_name
        FROM users u
        LEFT JOIN wards w ON w.id = u.ward_id
        WHERE u.role IN ('FIELD_STAFF', 'WARD_OFFICER', 'DEPT_OFFICER')
        ORDER BY u.role, u.full_name
        """
    )
    complaints = db.fetch_all(
        """
        SELECT c.id, c.status, c.assigned_officer_id, c.assigned_field_id,
               c.created_at, c.resolved_at, c.sla_due_at, c.sla_breached,
               c.qr_verified, c.gps_verified, c.gps_verify_distance_m,
               f.rating
        FROM complaints c
        LEFT JOIN citizen_feedback f ON f.complaint_id = c.id
        """
    )

    now = datetime.now(timezone.utc)
    report: List[Dict[str, Any]] = []
    for s in staff:
        uid = s["id"]
        is_field = s["role"] == "FIELD_STAFF"
        mine = [
            c for c in complaints if (c["assigned_field_id"] == uid if is_field else c["assigned_officer_id"] == uid)
        ]
        assigned = len(mine)
        resolved = [c for c in mine if c["status"] in CLOSED_STATUSES]
        open_cnt = sum(1 for c in mine if c["status"] in OPEN_STATUSES)
        breached = sum(
            1
            for c in mine
            if c.get("sla_breached") or (c["status"] in OPEN_STATUSES and now > _parse_dt(c["sla_due_at"]))
        )
        res_hrs = [
            max(0.3, (_parse_dt(c["resolved_at"] or now) - _parse_dt(c["created_at"])).total_seconds() / 3600.0)
            for c in resolved
        ]
        avg_hrs = round(sum(res_hrs) / len(res_hrs), 1) if res_hrs else 0.0
        sla_pct = round(((assigned - breached) / assigned) * 100, 1) if assigned else 100.0
        ratings = [int(c["rating"]) for c in mine if c.get("rating") is not None]
        avg_rating = round(sum(ratings) / len(ratings), 2) if ratings else 0.0
        gps_verified = sum(1 for c in mine if c.get("gps_verified"))
        qr_verified = sum(1 for c in mine if c.get("qr_verified"))
        dists = [int(c["gps_verify_distance_m"]) for c in mine if c.get("gps_verify_distance_m") is not None]
        avg_dist = round(sum(dists) / len(dists)) if dists else None

        res_ratio = (len(resolved) / assigned) * 100 if assigned else 50.0
        rating_score = (avg_rating / 5.0) * 100 if ratings else 78.0
        verify_bonus = min(100.0, ((gps_verified + qr_verified) / max(1, assigned)) * 50 + 50)
        composite = round(sla_pct * 0.40 + res_ratio * 0.25 + rating_score * 0.20 + verify_bonus * 0.15, 1)

        report.append(
            {
                "id": uid,
                "full_name": s["full_name"],
                "role": s["role"],
                "department": s["department"] or "General",
                "designation": s["designation"] or s["role"],
                "employee_code": s["employee_code"],
                "ward_name": s["ward_name"] or "Nagpur Division",
                "is_on_duty": bool(s["is_on_duty"]),
                "assigned": assigned,
                "open": open_cnt,
                "resolved": len(resolved),
                "breached": breached,
                "sla_pct": sla_pct,
                "avg_resolution_hours": avg_hrs,
                "avg_rating": avg_rating,
                "ratings_count": len(ratings),
                "gps_verified_count": gps_verified,
                "qr_verified_count": qr_verified,
                "avg_gps_distance_m": avg_dist,
                "performance_score": composite,
            }
        )

    report.sort(key=lambda r: (r["performance_score"], r["resolved"]), reverse=True)
    return report


def officer_performance_csv() -> str:
    rows = get_officer_performance()
    buf = io.StringIO()
    fields = [
        "employee_code", "full_name", "role", "designation", "ward_name", "department",
        "assigned", "open", "resolved", "breached", "sla_pct", "avg_resolution_hours",
        "avg_rating", "gps_verified_count", "qr_verified_count", "performance_score",
    ]
    writer = csv.DictWriter(buf, fieldnames=fields, extrasaction="ignore")
    writer.writeheader()
    writer.writerows(rows)
    return buf.getvalue()
