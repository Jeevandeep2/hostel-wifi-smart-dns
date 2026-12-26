import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]
from dotenv import load_dotenv

load_dotenv(BASE_DIR / ".env")

DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR / 'hostel_dns.db'}")
SECRET_KEY = os.getenv("SECRET_KEY", "development-only-change-this-secret")
ADMIN_USERNAME = os.getenv("ADMIN_USERNAME", "admin")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "HostelAdmin@123")
UPSTREAM_DNS = os.getenv("UPSTREAM_DNS", "1.1.1.1")
DNS_PORT = int(os.getenv("DNS_PORT", "5353"))
RISK_THRESHOLD = float(os.getenv("RISK_THRESHOLD", "0.82"))

if os.getenv("VERCEL") and DATABASE_URL.startswith("sqlite"):
    raise RuntimeError(
        "Vercel needs a persistent PostgreSQL DATABASE_URL. SQLite files are not durable there."
    )
if os.getenv("VERCEL") and (
    ADMIN_USERNAME == "admin" or ADMIN_PASSWORD == "HostelAdmin@123"
):
    raise RuntimeError(
        "Set a unique ADMIN_USERNAME and ADMIN_PASSWORD in the Vercel project settings."
    )
