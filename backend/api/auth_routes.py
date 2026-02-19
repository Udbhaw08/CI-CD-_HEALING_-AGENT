from __future__ import annotations

from urllib.parse import urlencode

import requests
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import RedirectResponse, JSONResponse

from api.schemas import AuthMeResponse
from core.auth_store import create_session, delete_session, get_session
from core.config import settings


router = APIRouter(prefix="/auth", tags=["auth"])


def _require_oauth_config() -> None:
    if not settings.github_client_id or not settings.github_client_secret:
        raise HTTPException(status_code=500, detail="GitHub OAuth is not configured")


@router.get("/github/login")
def github_login():
    _require_oauth_config()
    callback = f"{settings.app_base_url.rstrip('/')}/auth/github/callback"
    params = {
        "client_id": settings.github_client_id,
        "redirect_uri": callback,
        "scope": settings.github_oauth_scope,
    }
    return RedirectResponse(f"https://github.com/login/oauth/authorize?{urlencode(params)}")


@router.get("/github/callback")
def github_callback(code: str):
    _require_oauth_config()
    token_resp = requests.post(
        "https://github.com/login/oauth/access_token",
        headers={"Accept": "application/json"},
        data={
            "client_id": settings.github_client_id,
            "client_secret": settings.github_client_secret,
            "code": code,
        },
        timeout=20,
    )
    payload = token_resp.json()
    access_token = (payload.get("access_token") or "").strip()
    if not access_token:
        raise HTTPException(status_code=401, detail=f"OAuth exchange failed: {payload}")

    user_resp = requests.get(
        "https://api.github.com/user",
        headers={"Authorization": f"Bearer {access_token}", "Accept": "application/vnd.github+json"},
        timeout=20,
    )
    if user_resp.status_code >= 400:
        raise HTTPException(status_code=401, detail="Unable to fetch GitHub user profile")

    gh_login = str(user_resp.json().get("login", "")).strip() or "unknown"
    sid = create_session(github_login=gh_login, github_token=access_token)
    resp = RedirectResponse(settings.frontend_base_url)
    resp.set_cookie("session_id", sid, httponly=True, samesite="lax", secure=False, max_age=12 * 60 * 60)
    return resp


@router.get("/me", response_model=AuthMeResponse)
def me(request: Request):
    session = get_session(request.cookies.get("session_id"))
    if not session:
        return AuthMeResponse(authenticated=False, github_login="")
    return AuthMeResponse(authenticated=True, github_login=session.github_login)


@router.post("/logout")
def logout(request: Request):
    sid = request.cookies.get("session_id")
    delete_session(sid)
    resp = JSONResponse({"ok": True})
    resp.delete_cookie("session_id")
    return resp
