import json
import math
from typing import Any, Dict, List, Optional
from . import db
from .wards_geojson import WARDS_GEO


def haversine_meters(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def point_in_polygon(lat: float, lng: float, ring: List[List[float]]) -> bool:
    """Ray-casting algorithm. Ring coordinates are [lng, lat]."""
    inside = False
    n = len(ring)
    if n < 3:
        return False
    j = n - 1
    for i in range(n):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        intersect = ((yi > lat) != (yj > lat)) and (
            lng < (xj - xi) * (lat - yi) / ((yj - yi) or 1e-12) + xi
        )
        if intersect:
            inside = not inside
        j = i
    return inside


def resolve_ward(lat: float, lng: float) -> Dict[str, Any]:
    wards = db.fetch_all(
        "SELECT id, code, name_en, name_mr, name_hi, zone_number, center_lat, center_lng, geojson_polygon FROM wards"
    )
    if wards:
        for w in wards:
            try:
                poly = json.loads(w["geojson_polygon"])
                ring = poly.get("coordinates", [[]])[0]
                if point_in_polygon(lat, lng, ring):
                    return {
                        "ward_id": w["id"],
                        "code": w["code"],
                        "name_en": w["name_en"],
                        "name_mr": w["name_mr"],
                        "name_hi": w["name_hi"],
                        "match_type": "polygon",
                        "distance_to_center_m": round(
                            haversine_meters(lat, lng, float(w["center_lat"]), float(w["center_lng"]))
                        ),
                    }
            except Exception:
                continue

        # Nearest ward centroid fallback for border/edge coordinates
        nearest = min(
            wards,
            key=lambda w: haversine_meters(lat, lng, float(w["center_lat"]), float(w["center_lng"])),
        )
        return {
            "ward_id": nearest["id"],
            "code": nearest["code"],
            "name_en": nearest["name_en"],
            "name_mr": nearest["name_mr"],
            "name_hi": nearest["name_hi"],
            "match_type": "nearest_centroid",
            "distance_to_center_m": round(
                haversine_meters(lat, lng, float(nearest["center_lat"]), float(nearest["center_lng"]))
            ),
        }

    # Static fallback before DB seed
    for w in WARDS_GEO:
        if point_in_polygon(lat, lng, w["polygon"]):
            return {"ward_id": 1, "code": w["code"], "name_en": w["name_en"], "match_type": "polygon"}
    nearest = min(WARDS_GEO, key=lambda w: haversine_meters(lat, lng, w["center"][0], w["center"][1]))
    return {"ward_id": 1, "code": nearest["code"], "name_en": nearest["name_en"], "match_type": "nearest_centroid"}


def find_hotspots(radius_m: float = 550.0, min_points: int = 2) -> List[Dict[str, Any]]:
    """Lightweight density clustering (BFS epsilon-neighborhood) for civic hotspots."""
    rows = db.fetch_all(
        """
        SELECT c.id, c.ticket_no, c.category_code, c.status, c.priority, c.lat, c.lng,
               c.sla_breached, w.name_en AS ward_name
        FROM complaints c
        JOIN wards w ON w.id = c.ward_id
        WHERE c.status IN ('SUBMITTED','ASSIGNED','VERIFIED','IN_PROGRESS','REOPENED')
        """
    )
    if not rows:
        return []

    visited = set()
    clusters: List[Dict[str, Any]] = []

    for i, row in enumerate(rows):
        if i in visited:
            continue
        neighbors = [
            j
            for j, other in enumerate(rows)
            if haversine_meters(float(row["lat"]), float(row["lng"]), float(other["lat"]), float(other["lng"]))
            <= radius_m
        ]
        if len(neighbors) < min_points:
            visited.add(i)
            continue

        cluster_idx = set(neighbors)
        queue = list(neighbors)
        while queue:
            curr = queue.pop(0)
            if curr in visited:
                continue
            visited.add(curr)
            c_neighbors = [
                j
                for j, other in enumerate(rows)
                if j not in cluster_idx
                and haversine_meters(
                    float(rows[curr]["lat"]), float(rows[curr]["lng"]), float(other["lat"]), float(other["lng"])
                )
                <= radius_m
            ]
            if len(c_neighbors) >= min_points - 1:
                for n_idx in c_neighbors:
                    cluster_idx.add(n_idx)
                    queue.append(n_idx)

        members = [rows[idx] for idx in cluster_idx]
        avg_lat = sum(float(m["lat"]) for m in members) / len(members)
        avg_lng = sum(float(m["lng"]) for m in members) / len(members)
        cat_counts: Dict[str, int] = {}
        breached = 0
        for m in members:
            cat_counts[m["category_code"]] = cat_counts.get(m["category_code"], 0) + 1
            if m["sla_breached"]:
                breached += 1
        dominant = max(cat_counts.items(), key=lambda kv: kv[1])[0]
        severity = "CRITICAL" if breached >= 2 or len(members) >= 4 else ("HIGH" if len(members) >= 3 else "MEDIUM")
        clusters.append(
            {
                "id": f"HS-{len(clusters) + 1}",
                "center_lat": round(avg_lat, 6),
                "center_lng": round(avg_lng, 6),
                "radius_m": int(radius_m),
                "count": len(members),
                "breached_count": breached,
                "dominant_category": dominant,
                "ward_name": members[0]["ward_name"],
                "severity": severity,
                "tickets": [m["ticket_no"] for m in members[:8]],
            }
        )

    clusters.sort(key=lambda c: (c["count"], c["breached_count"]), reverse=True)
    return clusters


def find_nearby_duplicates(
    lat: float, lng: float, category_code: Optional[str] = None, radius_m: float = 250.0
) -> List[Dict[str, Any]]:
    rows = db.fetch_all(
        """
        SELECT id, ticket_no, title, category_code, status, lat, lng, created_at
        FROM complaints
        WHERE status IN ('SUBMITTED','ASSIGNED','VERIFIED','IN_PROGRESS','REOPENED')
        ORDER BY created_at DESC
        LIMIT 200
        """
    )
    matches = []
    for r in rows:
        if category_code and r["category_code"] != category_code:
            continue
        dist = haversine_meters(lat, lng, float(r["lat"]), float(r["lng"]))
        if dist <= radius_m:
            matches.append(
                {
                    "ticket_no": r["ticket_no"],
                    "title": r["title"],
                    "category_code": r["category_code"],
                    "status": r["status"],
                    "distance_m": round(dist),
                    "created_at": str(r["created_at"]),
                }
            )
    matches.sort(key=lambda m: m["distance_m"])
    return matches[:5]
