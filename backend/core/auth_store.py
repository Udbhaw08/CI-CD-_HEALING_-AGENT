from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from secrets import token_urlsafe


@dataclass
class SessionData:
    github_login: str
    github_token: str
    expires_at: datetime


_SESSIONS: dict[str, SessionData] = {}


def create_session(github_login: str, github_token: str, ttl_hours: int = 12) -> str:
    sid = token_urlsafe(32)
    expires_at = datetime.now(timezone.utc) + timedelta(hours=ttl_hours)
    _SESSIONS[sid] = SessionData(github_login=github_login, github_token=github_token, expires_at=expires_at)
    return sid


def get_session(session_id: str | None) -> SessionData | None:
    if not session_id:
        return None
    item = _SESSIONS.get(session_id)
    if not item:
        return None
    if item.expires_at <= datetime.now(timezone.utc):
        _SESSIONS.pop(session_id, None)
        return None
    return item


def delete_session(session_id: str | None) -> None:
    if not session_id:
        return
    _SESSIONS.pop(session_id, None)
