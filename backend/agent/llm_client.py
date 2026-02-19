from __future__ import annotations

import os
import re
from pathlib import Path
from dotenv import load_dotenv
from openai import OpenAI

class LLMNotConfigured(RuntimeError):
    pass

_DIFF_HEADER_RE = re.compile(r"^diff --git a/.+ b/.+$", re.MULTILINE)
_PATCH_META_PREFIXES = (
    "diff --git ",
    "index ",
    "--- ",
    "+++ ",
    "@@",
    "new file mode ",
    "deleted file mode ",
    "old mode ",
    "new mode ",
    "similarity index ",
    "rename from ",
    "rename to ",
    "Binary files ",
    "GIT binary patch",
    "literal ",
    "delta ",
    "\\ No newline at end of file",
)

# Load env vars from common project locations so backend/.env works reliably.
_ROOT_DIR = Path(__file__).resolve().parents[2]
_BACKEND_DIR = Path(__file__).resolve().parents[1]
load_dotenv(_ROOT_DIR / ".env", override=False)
load_dotenv(_BACKEND_DIR / ".env", override=False)

def _require_env(name: str) -> str:
    v = os.getenv(name, "").strip()
    if not v:
        raise LLMNotConfigured(f"{name} not set")
    return v


def _resolve_client_config() -> tuple[str, str, dict[str, str]]:
    """
    Supports:
      - OpenAI: LLM_PROVIDER=openai, OPENAI_API_KEY, optional OPENAI_BASE_URL
      - OpenRouter: LLM_PROVIDER=openrouter, OPENROUTER_API_KEY
      - Auto: infer provider from available API key
    """
    provider = os.getenv("LLM_PROVIDER", "").strip().lower()
    openai_key = os.getenv("OPENAI_API_KEY", "").strip()
    openrouter_key = os.getenv("OPENROUTER_API_KEY", "").strip()

    if not provider:
        if openrouter_key:
            provider = "openrouter"
        elif openai_key.startswith("sk-or-"):
            provider = "openrouter"
        elif openai_key:
            provider = "openai"
        else:
            raise LLMNotConfigured(
                "Set OPENAI_API_KEY or OPENROUTER_API_KEY (and optionally LLM_PROVIDER)"
            )

    headers: dict[str, str] = {}
    if provider == "openrouter":
        api_key = openrouter_key or openai_key
        if not api_key:
            raise LLMNotConfigured("OPENROUTER_API_KEY (or OPENAI_API_KEY) not set for openrouter provider")
        base_url = os.getenv("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1").strip()
        headers = {
            "HTTP-Referer": os.getenv("OPENROUTER_SITE_URL", "https://github.com/rift-cicd").strip(),
            "X-Title": os.getenv("OPENROUTER_APP_NAME", "RIFT CI/CD Healing Agent").strip(),
        }
        return api_key, base_url, headers

    if provider == "openai":
        # Compatibility: route OpenRouter-style keys even if provider was set to openai.
        if openai_key.startswith("sk-or-") and not os.getenv("OPENAI_BASE_URL", "").strip():
            provider = "openrouter"
            api_key = openrouter_key or openai_key
            if not api_key:
                raise LLMNotConfigured("OPENROUTER_API_KEY (or OPENAI_API_KEY) not set for openrouter provider")
            base_url = os.getenv("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1").strip()
            headers = {
                "HTTP-Referer": os.getenv("OPENROUTER_SITE_URL", "https://github.com/rift-cicd").strip(),
                "X-Title": os.getenv("OPENROUTER_APP_NAME", "RIFT CI/CD Healing Agent").strip(),
            }
            return api_key, base_url, headers

        api_key = _require_env("OPENAI_API_KEY")
        base_url = os.getenv("OPENAI_BASE_URL", "").strip()
        return api_key, base_url, headers

    raise LLMNotConfigured("LLM_PROVIDER must be one of: openai, openrouter")


def _normalize_diff(raw: str) -> str:
    diff = (raw or "").strip()
    if not diff:
        return ""

    if diff.startswith("```"):
        lines = diff.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].startswith("```"):
            lines = lines[:-1]
        diff = "\n".join(lines).strip()

    if not _DIFF_HEADER_RE.search(diff):
        idx = diff.find("diff --git ")
        if idx >= 0:
            diff = diff[idx:].strip()

    # Keep only contiguous git patch lines. This avoids trailing prose that
    # can make `git apply` fail with "corrupt patch".
    trimmed: list[str] = []
    in_patch = False
    for line in diff.splitlines():
        if line.startswith("```"):
            if in_patch:
                break
            continue
        if not in_patch:
            if line.startswith("diff --git "):
                in_patch = True
                trimmed.append(line)
            continue

        if (
            line == ""
            or line[0:1] in ("+", "-", " ")
            or line.startswith(_PATCH_META_PREFIXES)
        ):
            trimmed.append(line)
            continue
        break

    if trimmed:
        diff = "\n".join(trimmed).strip()

    return diff


def llm_generate_patch(prompt: str) -> str:
    """
    Returns ONLY a unified diff patch.
    Uses standard OpenAI Chat Completions API (OpenRouter compatible).
    """
    return llm_generate_patch_with_model(prompt=prompt, model_override=None, temperature=0.2)


def llm_generate_patch_with_model(
    prompt: str,
    model_override: str | None = None,
    temperature: float = 0.2,
) -> str:
    api_key, base_url, headers = _resolve_client_config()
    primary_model = (model_override or os.getenv("OPENAI_MODEL", "gpt-4o-mini")).strip()
    fallback_models = [m.strip() for m in os.getenv("OPENAI_MODEL_FALLBACKS", "").split(",") if m.strip()]
    model_candidates = [primary_model] + [m for m in fallback_models if m != primary_model]

    client = OpenAI(
        api_key=api_key,
        base_url=base_url or None,
        default_headers=headers or None,
    )
    max_tokens = int(os.getenv("LLM_PATCH_MAX_TOKENS", "8000"))

    system = (
        "You are a senior software engineer. "
        "Return ONLY a unified diff patch starting with 'diff --git'. "
        "No explanations, no markdown, no extra text. "
        "Make the smallest change possible."
    )

    last_err: Exception | None = None
    for model in model_candidates:
        candidate = model
        if "openrouter.ai" in (base_url or "") and "/" not in candidate:
            candidate = f"openai/{candidate}"
        try:
            resp = client.chat.completions.create(
                model=candidate,
                messages=[
                    {"role": "system", "content": system},
                    {"role": "user", "content": prompt},
                ],
                temperature=temperature,
                max_tokens=max_tokens,
            )
            diff = _normalize_diff(resp.choices[0].message.content or "")
            if not _DIFF_HEADER_RE.search(diff):
                raise RuntimeError(
                    f"LLM did not return a valid unified diff (missing diff --git header). Got: {diff[:100]}"
                )
            return diff
        except Exception as exc:
            last_err = exc
            continue

    raise RuntimeError(f"All patch model attempts failed: {last_err}")


def llm_generate_text(system_prompt: str, user_prompt: str, temperature: float = 0.0) -> str:
    return llm_generate_text_with_model(
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        model_override=None,
        temperature=temperature,
        max_tokens_override=None,
    )


def llm_generate_text_with_model(
    system_prompt: str,
    user_prompt: str,
    model_override: str | None = None,
    temperature: float = 0.0,
    max_tokens_override: int | None = None,
) -> str:
    api_key, base_url, headers = _resolve_client_config()
    primary_model = (model_override or os.getenv("OPENAI_MODEL", "gpt-4o-mini")).strip()
    fallback_models = [m.strip() for m in os.getenv("OPENAI_MODEL_FALLBACKS", "").split(",") if m.strip()]
    model_candidates = [primary_model] + [m for m in fallback_models if m != primary_model]

    client = OpenAI(
        api_key=api_key,
        base_url=base_url or None,
        default_headers=headers or None,
    )
    max_tokens = max_tokens_override if max_tokens_override is not None else int(os.getenv("LLM_TEXT_MAX_TOKENS", "2000"))

    last_err: Exception | None = None
    for model in model_candidates:
        candidate = model
        if "openrouter.ai" in (base_url or "") and "/" not in candidate:
            candidate = f"openai/{candidate}"
        try:
            resp = client.chat.completions.create(
                model=candidate,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                temperature=temperature,
                max_tokens=max_tokens,
            )
            return (resp.choices[0].message.content or "").strip()
        except Exception as exc:
            last_err = exc
            continue

    raise RuntimeError(f"All text model attempts failed: {last_err}")
