from api.schemas import sanitize_upper_underscores
import re

_BRANCH_RE = re.compile(r"^[A-Z0-9_]+_AI_Fix$")

def build_branch_name(team_name: str, team_leader: str) -> str:
    # EXACT REQUIRED FORMAT:
    # TEAM_NAME_LEADER_NAME_AI_Fix
    branch = f"{sanitize_upper_underscores(team_name)}_{sanitize_upper_underscores(team_leader)}_AI_Fix"
    if not _BRANCH_RE.fullmatch(branch):
        raise ValueError("Generated branch name does not match required format")
    return branch
