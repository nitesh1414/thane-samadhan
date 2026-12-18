"""
Approximate administrative GeoJSON boundaries for Thane Municipal Corporation's
9 Ward Committees (Prabhaag Samitis). Coordinates follow GeoJSON [lng, lat] order.
Note: Polygons are illustrative planning approximations suitable for civic ward
visualization and point-in-polygon routing; replace with official TMC GIS shapefiles
in production.
"""

WARDS_GEO = [
    {
        "code": "NPD",
        "name_en": "Naupada-Kopri",
        "center": [19.1905, 72.9715],
        "polygon": [
            [72.9520, 19.1740],
            [72.9890, 19.1740],
            [72.9905, 19.1975],
            [72.9720, 19.2015],
            [72.9560, 19.1950],
            [72.9520, 19.1740],
        ],
    },
    {
        "code": "WGL",
        "name_en": "Wagle Estate",
        "center": [19.1965, 72.9485],
        "polygon": [
            [72.9330, 19.1800],
            [72.9520, 19.1740],
            [72.9595, 19.1995],
            [72.9540, 19.2090],
            [72.9360, 19.2060],
            [72.9330, 19.1800],
        ],
    },
    {
        "code": "LKM",
        "name_en": "Lokmanya-Savarkar Nagar",
        "center": [19.2105, 72.9510],
        "polygon": [
            [72.9360, 19.2060],
            [72.9560, 19.2060],
            [72.9630, 19.2165],
            [72.9535, 19.2245],
            [72.9365, 19.2215],
            [72.9360, 19.2060],
        ],
    },
    {
        "code": "VTK",
        "name_en": "Vartak Nagar",
        "center": [19.2095, 72.9685],
        "polygon": [
            [72.9560, 19.1950],
            [72.9720, 19.2015],
            [72.9795, 19.2185],
            [72.9630, 19.2235],
            [72.9560, 19.2090],
            [72.9560, 19.1950],
        ],
    },
    {
        "code": "UTH",
        "name_en": "Uthalsar",
        "center": [19.2070, 72.9845],
        "polygon": [
            [72.9720, 19.2015],
            [72.9905, 19.1975],
            [72.9960, 19.2130],
            [72.9890, 19.2225],
            [72.9775, 19.2200],
            [72.9720, 19.2015],
        ],
    },
    {
        "code": "MJW",
        "name_en": "Majhiwada-Manpada",
        "center": [19.2420, 72.9755],
        "polygon": [
            [72.9480, 19.2235],
            [72.9890, 19.2210],
            [72.9980, 19.2480],
            [72.9860, 19.2790],
            [72.9560, 19.2760],
            [72.9460, 19.2480],
            [72.9480, 19.2235],
        ],
    },
    {
        "code": "KLW",
        "name_en": "Kalwa",
        "center": [19.2005, 73.0055],
        "polygon": [
            [72.9905, 19.1860],
            [73.0195, 19.1860],
            [73.0250, 19.2110],
            [73.0120, 19.2235],
            [72.9945, 19.2180],
            [72.9905, 19.1860],
        ],
    },
    {
        "code": "MBR",
        "name_en": "Mumbra",
        "center": [19.1775, 73.0235],
        "polygon": [
            [73.0030, 19.1560],
            [73.0380, 19.1560],
            [73.0420, 19.1880],
            [73.0195, 19.1930],
            [73.0020, 19.1840],
            [73.0030, 19.1560],
        ],
    },
    {
        "code": "DVA",
        "name_en": "Diva",
        "center": [19.1875, 73.0495],
        "polygon": [
            [73.0350, 19.1680],
            [73.0680, 19.1680],
            [73.0710, 19.2040],
            [73.0410, 19.2070],
            [73.0340, 19.1890],
            [73.0350, 19.1680],
        ],
    },
]

THANE_LANDMARKS = [
    {"name": "Masunda Lake (Talao Pali)", "lat": 19.1943, "lng": 72.9765, "type": "lake"},
    {"name": "Upvan Lake", "lat": 19.2240, "lng": 72.9565, "type": "lake"},
    {"name": "TMC HQ Pachpakhadi", "lat": 19.2015, "lng": 72.9688, "type": "civic"},
    {"name": "Thane Railway Station", "lat": 19.1860, "lng": 72.9759, "type": "transit"},
    {"name": "Viviana Mall / Majiwada", "lat": 19.2090, "lng": 72.9718, "type": "landmark"},
    {"name": "Hiranandani Estate", "lat": 19.2546, "lng": 72.9822, "type": "landmark"},
    {"name": "Kalwa Bridge", "lat": 19.1978, "lng": 72.9935, "type": "transit"},
    {"name": "Diva Junction", "lat": 19.1889, "lng": 73.0419, "type": "transit"},
]
