"""
Approximate district boundaries for the Nagpur Division civic demonstration.

The polygons are intentionally simplified planning shapes, not official revenue
or municipal boundaries. They are suitable only for demonstration routing and
point-in-polygon tests. Replace them with approved GIS shapefiles before any
production deployment. Coordinates use GeoJSON [longitude, latitude] order.
"""

WARDS_GEO = [
    {
        "code": "NAG",
        "name_en": "Nagpur",
        "center": [79.0882, 21.1458],
        "polygon": [
            [79.0200, 21.0800], [79.1600, 21.0800], [79.1600, 21.2200],
            [79.0200, 21.2200], [79.0200, 21.0800],
        ],
    },
    {
        "code": "WRD",
        "name_en": "Wardha",
        "center": [78.5960, 20.7452],
        "polygon": [
            [78.5200, 20.6800], [78.6700, 20.6800], [78.6700, 20.8200],
            [78.5200, 20.8200], [78.5200, 20.6800],
        ],
    },
    {
        "code": "BHD",
        "name_en": "Bhandara",
        "center": [79.6410, 21.1660],
        "polygon": [
            [79.5800, 21.1000], [79.7000, 21.1000], [79.7000, 21.2300],
            [79.5800, 21.2300], [79.5800, 21.1000],
        ],
    },
    {
        "code": "GON",
        "name_en": "Gondia",
        "center": [80.2102, 21.1454],
        "polygon": [
            [80.1400, 21.0800], [80.2800, 21.0800], [80.2800, 21.2200],
            [80.1400, 21.2200], [80.1400, 21.0800],
        ],
    },
    {
        "code": "CHD",
        "name_en": "Chandrapur",
        "center": [79.2961, 19.9615],
        "polygon": [
            [79.2200, 19.8800], [79.3700, 19.8800], [79.3700, 20.0500],
            [79.2200, 20.0500], [79.2200, 19.8800],
        ],
    },
    {
        "code": "GAD",
        "name_en": "Gadchiroli",
        "center": [80.0100, 20.1656],
        "polygon": [
            [79.9400, 20.0800], [80.0800, 20.0800], [80.0800, 20.2500],
            [79.9400, 20.2500], [79.9400, 20.0800],
        ],
    },
]

# Approximate demonstration landmarks. These are not a verified place directory.
NAGPUR_LANDMARKS = [
    {"name": "Divisional Commissioner Office, Civil Lines", "lat": 21.1517, "lng": 79.0812, "type": "civic", "code": "NAG"},
    {"name": "Nagpur Railway Station", "lat": 21.1535, "lng": 79.0875, "type": "transit", "code": "NAG"},
    {"name": "Wardha Collector Office", "lat": 20.7452, "lng": 78.5960, "type": "civic", "code": "WRD"},
    {"name": "Bhandara Collector Office", "lat": 21.1660, "lng": 79.6410, "type": "civic", "code": "BHD"},
    {"name": "Gondia Collector Office", "lat": 21.1454, "lng": 80.2102, "type": "civic", "code": "GON"},
    {"name": "Chandrapur Collector Office", "lat": 19.9615, "lng": 79.2961, "type": "civic", "code": "CHD"},
    {"name": "Gadchiroli Collector Office", "lat": 20.1656, "lng": 80.0100, "type": "civic", "code": "GAD"},
]
