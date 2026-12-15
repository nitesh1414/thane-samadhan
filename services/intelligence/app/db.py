import os
import sqlite3
from typing import Any, Dict, List, Optional, Tuple
import pymysql
from . import config

_active_driver: Optional[str] = None


def _can_connect_mysql() -> bool:
    if config.DB_CLIENT == "sqlite":
        return False
    if config.DB_CLIENT == "auto" and not os.getenv("MYSQL_PASSWORD_EXPLICIT"):
        # Quick probe with short timeout only when explicitly configured via env or docker
        if config.MYSQL_HOST == "127.0.0.1" and not os.getenv("MYSQL_HOST"):
            return False
    try:
        conn = pymysql.connect(
            host=config.MYSQL_HOST,
            port=config.MYSQL_PORT,
            user=config.MYSQL_USER,
            password=config.MYSQL_PASSWORD,
            database=config.MYSQL_DATABASE,
            connect_timeout=1.5,
            charset="utf8mb4",
            cursorclass=pymysql.cursors.DictCursor,
        )
        conn.close()
        return True
    except Exception:
        return False


def get_driver() -> str:
    global _active_driver
    if _active_driver is None:
        if config.DB_CLIENT == "mysql" or (config.DB_CLIENT == "auto" and _can_connect_mysql()):
            _active_driver = "mysql"
        else:
            _active_driver = "sqlite"
    return _active_driver


def fetch_all(sql: str, params: Tuple[Any, ...] = ()) -> List[Dict[str, Any]]:
    driver = get_driver()
    if driver == "mysql":
        mysql_sql = sql.replace("?", "%s")
        conn = pymysql.connect(
            host=config.MYSQL_HOST,
            port=config.MYSQL_PORT,
            user=config.MYSQL_USER,
            password=config.MYSQL_PASSWORD,
            database=config.MYSQL_DATABASE,
            charset="utf8mb4",
            cursorclass=pymysql.cursors.DictCursor,
            connect_timeout=5,
        )
        try:
            with conn.cursor() as cur:
                cur.execute(mysql_sql, params)
                return list(cur.fetchall())
        finally:
            conn.close()

    if not os.path.exists(config.SQLITE_PATH):
        return []
    conn = sqlite3.connect(config.SQLITE_PATH, timeout=5.0)
    conn.row_factory = sqlite3.Row
    try:
        conn.execute("PRAGMA busy_timeout = 5000")
        cur = conn.execute(sql, params)
        return [dict(row) for row in cur.fetchall()]
    finally:
        conn.close()


def fetch_one(sql: str, params: Tuple[Any, ...] = ()) -> Optional[Dict[str, Any]]:
    rows = fetch_all(sql, params)
    return rows[0] if rows else None
