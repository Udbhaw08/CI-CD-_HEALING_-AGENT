# Autonomous Healing Backend (Python + Node)

## Stage Agents

1. `repo_analyst_agent`
- Detects ecosystem and project root.
- Chooses docker image + lint/test commands.

2. `test_runner_agent`
- Runs lint/tests in Docker.
- Uses profile-specific setup/lint/test commands.
- Runs additional verifier commands (Python compile check / Node typecheck) when available.

3. `failure_parser_agent`
- Converts raw logs to structured issues:
  `LINTING`, `SYNTAX`, `LOGIC`, `TYPE_ERROR`, `IMPORT`, `INDENTATION`.

4. `fix_planner_agent`
- Prioritizes issues:
  syntax/indent/import/type first, then linting, then logic.

5. `code_editor_agent`
- Applies fixes via LLM-first strategy (`FIX_STRATEGY` configurable).
- Uses two-pass generation: plan JSON -> unified diff patch.
- Enforces patch safety rules before applying.

6. `git_operator` (inside orchestrator)
- Commits with required message prefix:
  `[AI-AGENT] Fix <bug_type> in <file>:<line>`
- Pushes when authorized.
- Falls back to local-only mode if push permission is missing.

7. `verifier` (inside orchestrator loop)
- Re-runs lint/tests after each fix iteration.
- Stops on pass or retry-limit exhaustion.

## Auth + Repo Permissions

- OAuth endpoints:
  - `GET /auth/github/login`
  - `GET /auth/github/callback`
  - `GET /auth/me`
  - `POST /auth/logout`
- `POST /api/runs` automatically uses GitHub session token if logged in.
- If no token/write access, run still completes in local-only mode.

## Configuration

Use `backend/.env`:
- `OPENAI_API_KEY`
- `GITHUB_CLIENT_ID`
- `GITHUB_CLIENT_SECRET`
- Optional overrides:
  - `CI_LINT_CMD`
  - `CI_TEST_CMD`
  - `CI_DOCKER_IMAGE`
  - `FIX_STRATEGY` (`llm_first`, `llm_only`, `deterministic_first`)
