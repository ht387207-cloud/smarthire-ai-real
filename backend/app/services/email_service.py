import hashlib
import logging
import re
import secrets
import smtplib
import socket
from email.message import EmailMessage
from typing import Tuple
import httpx
from app.config import get_settings

logger = logging.getLogger("smarthire.email")

# Common disposable, placeholder, and fake domains that must be rejected on registration
BLOCKED_EMAIL_DOMAINS = {
    "example.com",
    "example.org",
    "example.net",
    "test.com",
    "fake.com",
    "demo.com",
    "abc.com",
    "xyz.com",
    "mailinator.com",
    "tempmail.com",
    "temp-mail.org",
    "10minutemail.com",
    "guerrillamail.com",
    "yopmail.com",
    "trashmail.com",
    "throwawaymail.com",
    "sharklasers.com",
    "getnada.com",
    "dispostable.com",
    "maildrop.cc",
    "fakeinbox.com",
    "localhost",
}


def validate_real_email(email: str) -> Tuple[bool, str]:
    """
    Verify email syntax, block disposable/fake domains, and check DNS MX records
    so non-existent or fake email domains are rejected.
    """
    cleaned = email.strip().lower()
    if not re.match(r"^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$", cleaned):
        return False, "Please enter a valid email address."

    local_part, domain = cleaned.rsplit("@", 1)
    if len(local_part) < 2 or ".." in cleaned or domain in BLOCKED_EMAIL_DOMAINS:
        return False, "Disposable, temporary, or placeholder emails are not allowed. Use a real email address."

    # Check DNS MX records via DNS-over-HTTPS so fake domains are rejected cleanly
    try:
        resp = httpx.get(
            "https://dns.google/resolve",
            params={"name": domain, "type": "MX"},
            timeout=5.0,
        )
        if resp.status_code == 200:
            data = resp.json()
            # Status 3 = NXDOMAIN (domain does not exist)
            if data.get("Status") == 3 or not data.get("Answer"):
                return False, f"The email domain '{domain}' cannot receive emails. Please enter a real email address."
            return True, ""
    except Exception:
        # Fallback to local OS DNS check if DoH is unreachable
        try:
            socket.getaddrinfo(domain, None)
            return True, ""
        except socket.gaierror:
            return False, f"The email domain '{domain}' does not exist. Please check your email address."

    return True, ""


def generate_otp_code() -> str:
    """Generate a cryptographically random 6-digit numeric OTP."""
    return f"{secrets.randbelow(900000) + 100000}"


def hash_otp(email: str, otp_code: str) -> str:
    """Hash OTP together with normalized email and server SECRET_KEY."""
    settings = get_settings()
    payload = f"{email.strip().lower()}:{otp_code.strip()}:{settings.SECRET_KEY}"
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def send_otp_email(to_email: str, otp_code: str) -> Tuple[bool, str]:
    """
    Send the 6-digit verification OTP via configured SMTP.
    Returns (sent_via_smtp, status_message).
    """
    settings = get_settings()
    smtp_host = (settings.SMTP_HOST or "").strip()
    smtp_user = (settings.SMTP_USER or "").strip()
    smtp_pass = (settings.SMTP_PASSWORD or "").strip()

    if not smtp_host or not smtp_user or not smtp_pass:
        logger.info("SMTP not configured; OTP generated for %s in preview mode.", to_email)
        return False, "SMTP email server is not configured yet."

    msg = EmailMessage()
    msg["Subject"] = "SmartHire AI — Your Email Verification OTP"
    msg["From"] = settings.FROM_EMAIL or smtp_user
    msg["To"] = to_email
    msg.set_content(
        f"Welcome to SmartHire AI!\n\n"
        f"Your 6-digit verification code is: {otp_code}\n\n"
        f"This code expires in 10 minutes. Do not share it with anyone.\n"
    )

    try:
        with smtplib.SMTP(smtp_host, int(settings.SMTP_PORT or 587), timeout=12) as server:
            server.starttls()
            server.login(smtp_user, smtp_pass)
            server.send_message(msg)
        return True, f"A 6-digit verification OTP was sent to {to_email}."
    except Exception as exc:
        logger.warning("SMTP send failed (%s).", type(exc).__name__)
        return False, "Could not deliver email via SMTP; check SMTP configuration."
