from typing import Optional
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel

from . import analytics, config, db, gis, triage
from .wards_geojson import NAGPUR_LANDMARKS, WARDS_GEO

app = FastAPI(
    title="Nagpur Samadhan 360 — Intelligence & GIS Service",
    version="1.0.0",
    description="Python FastAPI analytics, GIS point-in-polygon district routing, hotspot clustering, and multilingual (EN/MR/HI) triage engine.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class TriageRequest(BaseModel):
    text: str
    category_code: Optional[str] = ""
    lat: Optional[float] = None
    lng: Optional[float] = None


class SentimentRequest(BaseModel):
    rating: int
    comment: Optional[str] = ""


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "nagpur-samadhan-intelligence",
        "runtime": "python-fastapi",
        "db_driver": db.get_driver(),
        "region": config.APP_REGION,
    }


@app.get("/api/gis/resolve-ward")
def api_resolve_ward(lat: float = Query(...), lng: float = Query(...)):
    return gis.resolve_ward(lat, lng)


@app.get("/api/gis/hotspots")
def api_hotspots(radius_m: float = Query(550.0, ge=100, le=3000), min_points: int = Query(2, ge=2, le=10)):
    return {"hotspots": gis.find_hotspots(radius_m=radius_m, min_points=min_points)}


@app.get("/api/gis/landmarks")
def api_landmarks():
    return {"landmarks": NAGPUR_LANDMARKS, "wards_count": len(WARDS_GEO)}


@app.post("/api/triage")
def api_triage(payload: TriageRequest):
    result = triage.triage_text(payload.text, payload.category_code or "")
    if payload.lat is not None and payload.lng is not None:
        result["ward"] = gis.resolve_ward(payload.lat, payload.lng)
        result["nearby_duplicates"] = gis.find_nearby_duplicates(
            payload.lat, payload.lng, str(result["suggested_category"])
        )
    else:
        result["nearby_duplicates"] = []
    return result


@app.post("/api/sentiment")
def api_sentiment(payload: SentimentRequest):
    label, score = triage.score_sentiment(payload.rating, payload.comment or "")
    return {"sentiment": label, "score": score}


@app.get("/api/analytics/overview")
def api_overview():
    return analytics.get_overview()


@app.get("/api/analytics/officers")
def api_officers():
    return {"officers": analytics.get_officer_performance()}


@app.get("/api/analytics/officers.csv")
def api_officers_csv():
    return PlainTextResponse(
        content=analytics.officer_performance_csv(),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="nagpur-officer-performance.csv"'},
    )
