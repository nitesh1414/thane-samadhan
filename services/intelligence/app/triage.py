"""
Multilingual (English, Marathi, Hindi) deterministic civic triage & sentiment engine.
Provides fast, transparent, zero-external-API-key category suggestion, urgency scoring,
and citizen feedback sentiment classification.
"""

from typing import Dict, List, Tuple

CATEGORY_KEYWORDS: Dict[str, List[str]] = {
    "POTHOLE": [
        "pothole", "potholes", "crater", "road damage", "broken road", "asphalt", "tar", "bump", "speed breaker",
        "खड्डा", "खड्डे", "रस्ता खराब", "रस्ता फुटला", "गड्ढा", "गड्ढे", "सड़क खराब", "टूटी सड़क",
    ],
    "WATERLOGGING": [
        "waterlogging", "water logging", "flood", "flooded", "stagnant", "rainwater", "submerged", "ankle deep",
        "पाणी साचले", "पाणी तुंबले", "पूर", "जलभराव", "पानी भरा", "बाढ़",
    ],
    "SANITATION": [
        "garbage", "trash", "waste", "bin", "dump", "smell", "foul", "sweeping", "clean", "litter", "dirty", "dead animal", "toilet",
        "कचरा", "स्वच्छता", "घाण", "दुर्गंधी", "कूड़ा", "गंदगी", "बदबू", "सफाई",
    ],
    "WATER_SUPPLY": [
        "water supply", "no water", "pipe leak", "pipeline", "burst pipe", "low pressure", "contaminated water", "dirty water", "tanker",
        "पाणी पुरवठा", "पाणी नाही", "पाईप", "गळती", "टँकर", "पानी नहीं", "पाइप लीक", "गंदा पानी", "टैंकर",
    ],
    "STREETLIGHT": [
        "streetlight", "street light", "lamp", "pole", "dark", "bulb", "not working", "flickering", "light off",
        "पथदिवा", "पथदिवे", "लाईट", "अंधार", "दिवा बंद", "स्ट्रीटलाइट", "बल्ब", "अंधेरा", "खंभा",
    ],
    "TRAFFIC": [
        "traffic", "signal", "jam", "congestion", "parking", "illegal parking", "zebra crossing", "junction", "encroachment",
        "वाहतूक", "सिग्नल", "कोंडी", "पार्किंग", "ट्रैफिक", "जाम",
    ],
    "DRAINAGE": [
        "drain", "drainage", "gutter", "manhole", "sewage", "overflow", "choked", "nalla", "stormwater", "open lid",
        "गटार", "मॅनहोल", "नाला", "सांडपाणी", "नाली", "सीवर", "मैनहोल",
    ],
    "TREE_FALL": [
        "tree", "branch", "fallen tree", "uprooted", "pruning", "leaning tree",
        "झाड", "फांदी", "झाड पडले", "पेड़", "डाली", "पेड़ गिरा",
    ],
}

CRITICAL_WORDS = [
    "urgent", "emergency", "accident", "live wire", "electric", "electrocution", "spark", "open manhole",
    "fallen tree", "blocking", "hospital", "school", "flooded", "burst", "contaminated", "collapsed", "dangerous",
    "तातडीचे", "अपघात", "धोकादायक", "आणीबाणी", "आग", "तुरंत", "आपातकाल", "दुर्घटना", "खतरनाक",
]

HIGH_WORDS = [
    "severe", "major", "overflowing", "stinking", "no water", "3 days", "week", "dark", "signal not working",
    "heavy", "deep", "blocked", "मोठा", "तीव्र", "बंद", "गंभीर", "गहरा", "कई दिनों",
]

POSITIVE_WORDS = [
    "good", "great", "fast", "quick", "resolved", "clean", "thanks", "thank you", "excellent", "happy", "satisfied", "prompt", "nice",
    "छान", "उत्तम", "धन्यवाद", "समाधानी", "लवकर", "अच्छा", "बढ़िया", "संतुष्ट", "जल्दी",
]

NEGATIVE_WORDS = [
    "bad", "poor", "slow", "delay", "delayed", "worst", "incomplete", "still", "not done", "rude", "pathetic", "fake", "again",
    "वाईट", "उशीर", "अपूर्ण", "अजूनही", "खराब", "देरी", "अधूरा", "अभी भी", "बेकार",
]


def detect_language(text: str) -> str:
    if any("\u0900" <= ch <= "\u097f" for ch in text):
        marathi_markers = ["आहे", "नाही", "मध्ये", "येथे", "झाले", "जिल्हा", "खड्डा", "पाणी", "कचरा", "रस्ता", "कृपया", "नागपूर"]
        if any(m in text for m in marathi_markers):
            return "mr"
        return "hi"
    return "en"


def triage_text(text: str, current_category: str = "") -> Dict[str, object]:
    lower = (text or "").lower()
    scores: Dict[str, int] = {}
    matched_terms: List[str] = []

    for cat, words in CATEGORY_KEYWORDS.items():
        score = 0
        for w in words:
            if w in lower:
                score += 2 if " " in w or len(w) > 6 else 1
                matched_terms.append(w)
        if score > 0:
            scores[cat] = score

    if scores:
        best_cat = max(scores.items(), key=lambda kv: kv[1])[0]
        confidence = min(0.96, 0.55 + scores[best_cat] * 0.12)
    else:
        best_cat = current_category or "OTHER"
        confidence = 0.40

    if any(w in lower for w in CRITICAL_WORDS):
        priority = "CRITICAL"
        reason = "Safety/emergency risk keywords detected"
    elif any(w in lower for w in HIGH_WORDS) or best_cat in ("WATERLOGGING", "TREE_FALL", "TRAFFIC"):
        priority = "HIGH"
        reason = "High public-impact severity indicator"
    elif best_cat in ("POTHOLE", "SANITATION", "WATER_SUPPLY", "DRAINAGE", "STREETLIGHT"):
        priority = "MEDIUM"
        reason = "Standard municipal SLA priority"
    else:
        priority = "LOW"
        reason = "Routine civic maintenance request"

    lang = detect_language(text or "")
    unique_terms = list(dict.fromkeys(matched_terms))[:5]
    return {
        "suggested_category": best_cat,
        "confidence": round(confidence, 2),
        "suggested_priority": priority,
        "detected_language": lang,
        "matched_keywords": unique_terms,
        "summary": f"{best_cat} · {priority} ({reason})",
    }


def score_sentiment(rating: int, comment: str = "") -> Tuple[str, float]:
    lower = (comment or "").lower()
    pos = sum(1 for w in POSITIVE_WORDS if w in lower)
    neg = sum(1 for w in NEGATIVE_WORDS if w in lower)
    base = (rating - 3) * 0.4 + (pos - neg) * 0.25
    score = max(-1.0, min(1.0, round(base, 2)))
    if rating >= 4 and neg <= pos:
        return "POSITIVE", max(score, 0.35)
    if rating <= 2 or neg > pos + 1:
        return "NEGATIVE", min(score, -0.35)
    return "NEUTRAL", score
