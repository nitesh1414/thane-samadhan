import os
from pathlib import Path
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parents[3]
load_dotenv(ROOT_DIR / ".env")

DB_CLIENT = os.getenv("DB_CLIENT", "auto").lower()
MYSQL_HOST = os.getenv("MYSQL_HOST", "127.0.0.1")
MYSQL_PORT = int(os.getenv("MYSQL_PORT", "3306"))
MYSQL_DATABASE = os.getenv("MYSQL_DATABASE", "thane_samadhan")
MYSQL_USER = os.getenv("MYSQL_USER", "ts360_user")
MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "ts360_secure_password")
MYSQL_SSL = os.getenv("MYSQL_SSL", "false").lower() == "true"

_raw_sqlite = os.getenv("SQLITE_PATH", "./data/thane_samadhan.db")
SQLITE_PATH = str((ROOT_DIR / _raw_sqlite).resolve()) if not os.path.isabs(_raw_sqlite) else _raw_sqlite

INTELLIGENCE_PORT = int(os.getenv("INTELLIGENCE_PORT", "8001"))
APP_REGION = os.getenv("APP_REGION", "ap-south-1")
