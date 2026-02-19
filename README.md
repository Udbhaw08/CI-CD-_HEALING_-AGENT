# 🚀 Autonomous CI/CD Healing Agent (Phoenix)

[![Author](https://img.shields.io/badge/Author-Adarsh%20Singh-blue.svg)](https://github.com/Aadarshsingh16)
[![Framework](https://img.shields.io/badge/Backend-FastAPI%20%7C%20Python-009688.svg)](https://fastapi.tiangolo.com/)
[![Frontend](https://img.shields.io/badge/Frontend-React%20%7C%20Vite%20%7C%20TypeScript-61DAFB.svg)](https://vitejs.dev/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**An AI-Powered Self-Healing Repository Engine.**  
Phoenix is an autonomous system that detects CI test failures, analyzes raw compiler/test logs, formulates minimal AI-driven patches, commits code changes to isolated fix branches, and iteratively repairs repositories — given only a GitHub repository URL.

---

## 🔗 Project Links

- **GitHub Repository**: [Aadarshsingh16/CI-CD-_HEALING_-AGENT](https://github.com/Aadarshsingh16/CI-CD-_HEALING_-AGENT.git)
- **Live Frontend Dashboard**: [Live Site](https://autonomous-ci-cd-healing-agent-ten.vercel.app/)
- **Backend API Docs**: [FastAPI OpenAPI Docs](https://autonomous-ci-cd-healing-agent-s3br.onrender.com/docs#/runs)
- **Video Demonstration**: [LinkedIn Demonstration Post](https://www.linkedin.com/posts/adarsh-singh-44356b307_rift2026-hackathon-devops-activity-7430437335823110144-tFoB)

---

## 🧠 Core Capabilities

- **100% Fully Autonomous Pipeline**: Zero hardcoded repository rules. Operates directly on arbitrary repository topologies.
- **Ecosystem & Test Detection**: Automatically recognizes Python (`pytest`, `unittest`), Node/TypeScript (`jest`, `vitest`, `mocha`, `tsc`), Go (`go test`), and custom test runners.
- **Sandboxed Container Execution**: Runs builds and tests inside isolated Docker containers with memory/time boundaries (with automatic native shell fallback if Docker is uninstalled).
- **Structured Log Parsing**: Converts noisy, unstructured stack traces into actionable JSON error objects with file targets, line numbers, and error classifications.
- **Two-Pass Minimal Patching**: Employs LLMs (OpenAI GPT-4o / Claude / Mistral) to generate surgical unified diff patches that preserve original code architecture and business logic.
- **Controlled Self-Healing Loop**: Retries up to a configurable limit (default: 5 iterations) and halts immediately upon achieving 100% test pass rates.
- **Automated Git Workflows**: Manages branch creation, atomic commits tagged with `[AI-AGENT]`, and GitHub pull request / push integrations.

---

## 📊 System Architecture & Workflow

Phoenix uses an orchestrated multi-agent sequential pipeline built with **FastAPI** and **LangGraph / Custom Multi-Agent Controllers**.

<p align="center">
  <img src="ahishek.drawio.png" width="850" alt="Agentic Architecture Flow Diagram" />
</p>

### 🔄 Multi-Agent Interaction Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Frontend UI
    participant API as FastAPI Backend
    participant Analyst as 1. Repo Analyst Agent
    participant Runner as 2. Test Runner Agent (Docker/Local)
    participant Parser as 3. Failure Parser Agent
    participant Planner as 4. Fix Planner Agent
    participant LLM as 5. Code Editor Agent (LLM)
    participant Git as 6. Git Operator Agent
    participant Verifier as 7. Verifier Loop

    User->>API: POST /api/runs (repo_url, retry_limit)
    API->>Git: Clone repository into isolated workspace
    loop Self-Healing Iteration (up to retry_limit)
        API->>Analyst: Inspect workspace & detect test/build commands
        Analyst-->>API: Command profile (e.g. pytest, ruff)
        API->>Runner: Execute lint & test suite
        Runner-->>API: Command exit code & raw stdout/stderr
        alt Tests Pass (Exit Code 0)
            API-->>User: Status: SUCCESS (0 errors remaining)
        else Tests Fail
            API->>Parser: Parse stdout/stderr logs
            Parser-->>API: Structured error list (file, line, category)
            API->>Planner: Prioritize issues (syntax/imports -> types -> logic)
            Planner-->>API: Prioritized repair queue
            API->>LLM: Generate plan JSON & unified diff patch
            LLM-->>API: Verified code patch
            API->>Git: Apply patch & create git commit [AI-AGENT]
            API->>Verifier: Re-run test suite to validate patch
        end
    end
```

---

## 🔬 The 7-Stage Agent Protocol

1. **Repo Analyst Agent** ([`test_detector.py`](file:///c:/Users/adars/Autonomous-CI-CD-Healing-Agent/backend/agent/test_detector.py)): Inspects repository topology, detects language ecosystems, and configures Docker images & test runner commands.
2. **Test Runner Agent** ([`sandbox_runner.py`](file:///c:/Users/adars/Autonomous-CI-CD-Healing-Agent/backend/agent/sandbox_runner.py)): Executes test and lint commands inside Docker container sandboxes (with automatic local native shell fallback).
3. **Failure Parser Agent** ([`parser.py`](file:///c:/Users/adars/Autonomous-CI-CD-Healing-Agent/backend/agent/parser.py)): Converts raw, unstructured terminal output into structured error issues classified as `LINTING`, `SYNTAX`, `LOGIC`, `TYPE_ERROR`, `IMPORT`, or `INDENTATION`.
4. **Fix Planner Agent** ([`fixer.py`](file:///c:/Users/adars/Autonomous-CI-CD-Healing-Agent/backend/agent/fixer.py)): Sorts and dependency-orders errors so structural syntax and import errors are fixed prior to complex logical regressions.
5. **Code Editor Agent** ([`patcher.py`](file:///c:/Users/adars/Autonomous-CI-CD-Healing-Agent/backend/agent/patcher.py)): Utilizes a 2-pass LLM prompt strategy (JSON Repair Plan $\rightarrow$ Unified Diff Patch Generation) enforcing strict safety rules.
6. **Git Operator Agent** ([`repo_manager.py`](file:///c:/Users/adars/Autonomous-CI-CD-Healing-Agent/backend/agent/repo_manager.py)): Isolated git branch management (`fix/phoenix-<timestamp>`), atomic commits with formatted messages (`[AI-AGENT] Fix <bug_type> in <file>:<line>`), and remote pushes.
7. **Verifier** ([`orchestrator.py`](file:///c:/Users/adars/Autonomous-CI-CD-Healing-Agent/backend/agent/orchestrator.py)): Manages the outer retry loop, scoring code quality improvements, and closing the run when all tests pass.

---

## 🛠 Supported Bug & Error Types

| Bug Category | Example Error | Healing Strategy |
| :--- | :--- | :--- |
| **Syntax Errors** | `SyntaxError: unexpected EOF`, missing colons | Direct AST / LLM syntax structural repair |
| **Dependency / Imports** | `ModuleNotFoundError: No module named 'x'` | Auto-installs missing dependencies & fixes import paths |
| **Type Errors** | `TypeError: unsupported operand type(s)` | Type-signature correction and type conversion fixes |
| **Logical Regressions** | Off-by-one errors, inverted boolean conditions | Test-driven patch generation from assertion context |
| **Linting Violations** | PEP8 / E501, unused imports, formatting | Automated linter rule compliance & code cleanup |

---

## 💻 Tech Stack

- **Backend**: Python 3.12, FastAPI, Uvicorn, Pydantic v2, LangGraph, Docker API, OpenAI API
- **Frontend**: React 18, TypeScript, Vite 6, GSAP, Framer Motion, Lenis Smooth Scroll, Lucide Icons, TailwindCSS
- **Deployment**: Vercel (Frontend SPA), Render (Backend API), GitHub OAuth API

---

## 📦 Project Structure

```text
Autonomous-CI-CD-Healing-Agent/
├── backend/                    # FastAPI Server & Multi-Agent Engine
│   ├── agent/                 # Agent Implementation Files
│   │   ├── orchestrator.py    # Main 7-Stage Agent Orchestrator Loop
│   │   ├── test_detector.py   # Repo Analyst & Command Resolver
│   │   ├── sandbox_runner.py  # Docker & Local Shell Execution Sandbox
│   │   ├── parser.py          # Log Failure Parser
│   │   ├── fixer.py           # Fix Planner & Severity Prioritizer
│   │   ├── patcher.py         # Diff Generator & Patch Applicator
│   │   └── repo_manager.py    # Git Branch & Remote Operator
│   ├── api/                   # REST API & OAuth Endpoints
│   │   ├── routes.py          # /api/runs endpoints
│   │   ├── auth_routes.py     # GitHub OAuth Login & Callback
│   │   └── schemas.py         # Pydantic Request/Response Models
│   ├── core/                  # Path & Storage Utilities
│   ├── main.py                # FastAPI Application Entrypoint
│   └── requirements.txt       # Python Dependencies
├── PHOENIX-frontend/           # React + Vite Dashboard UI
│   ├── src/
│   │   ├── components/        # Cinematic Dashboard Widgets & Displays
│   │   ├── pages/             # Main Dashboard & System Architecture Views
│   │   └── index.css          # Global Styling & Design Tokens
│   ├── vercel.json            # Vercel SPA Rewrite Rules
│   └── package.json           # Frontend Dependencies
└── README.md                  # System Documentation
```

---

## ⚙️ Local Development Setup

### 1. Prerequisites
- Python 3.10+
- Node.js 18+
- Git
- *(Optional)* Docker Desktop (if omitted, the agent automatically falls back to local shell execution)

### 2. Backend Setup
```bash
# Navigate to backend directory
cd backend

# Create & activate virtual environment
python -m venv venv
# On Windows:
.\venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
```

Configure `.env`:
```env
OPENAI_API_KEY=your_openai_api_key_here
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret
APP_BASE_URL=http://127.0.0.1:8000
FRONTEND_BASE_URL=http://localhost:3000
```

Start the backend server:
```bash
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

### 3. Frontend Setup
```bash
# Navigate to frontend directory
cd PHOENIX-frontend

# Install node dependencies
npm install

# Start Vite development server
npm run dev
```

The frontend will start at `http://localhost:3000` (or `http://localhost:5173`).

---

## 📡 API Reference

### Trigger a Healing Run
```bash
POST /api/runs
Content-Type: application/json

{
  "repo_url": "https://github.com/example/broken-repo.git",
  "team_name": "Phoenix",
  "team_leader": "Adarsh Singh",
  "retry_limit": 5
}
```

### Response
```json
{
  "run_id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "branch_name": "fix/phoenix-1740000000",
  "status": "QUEUED"
}
```

### Fetch Run Results
```bash
GET /api/runs/{run_id}/results
```

---

## 👤 Author & Maintainer

**Adarsh Singh**
- **GitHub**: [@Aadarshsingh16](https://github.com/Aadarshsingh16)
- **LinkedIn**: [Adarsh Singh](https://www.linkedin.com/in/adarsh-singh-44356b307)
- **Project**: Autonomous CI/CD Healing Agent (Phoenix)

---

## 📄 License
This project is licensed under the [MIT License](LICENSE).
