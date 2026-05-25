# 🤖 Agentic Development & Workspace Skills (`AGENTS.md`)

This repository is fully optimized for **Agentic Development**. It integrates custom, workspace-locked LLM skills, security policy settings, and automated development workflows. This guide serves as an operational manual for both human developers and AI agents (like Claude, Gemini, or Antigravity) working on the codebase.

---

## 🗺️ The Agent Ecosystem Layout

AI agents operating in this workspace use the following configuration structure:

```
ecommerce-fastapi-react/
├── .agents/
│   └── skills/
│       ├── frontend-design/      # Specialized guidelines for premium UI/UX design
│       └── skill-creator/        # Framework to build, test, and refine new skills
├── .claude/
│   └── settings.local.json       # Pre-approved command execution permissions
└── skills-lock.json              # Version locking for workspace skills
```

---

## 🎨 Workspace Skills Directory

This project maintains specialized workspace skills to ensure design quality and streamline workflow automation.

### 1. `frontend-design`
> **Path:** [`.agents/skills/frontend-design/SKILL.md`](file:///.agents/skills/frontend-design/SKILL.md)  
> **Trigger:** Triggered when building or editing React components, landing pages, dashboards, CSS layouts, or when beautifying any web UI.

#### 🎯 Core Objective
Prevent "AI slop" (clichéd layouts, overused system fonts like Inter/Arial, generic purple-on-white gradients, and uninspired cookie-cutter spacing). This skill guides agents to build distinctive, high-fidelity, and unforgettable frontend interfaces.

#### 📐 Design Principles for Agents
*   **Bespoke Typography:** Choose expressive, characterful fonts (e.g., from Google Fonts like Outfit, Space Grotesk, or Syne) for headers, paired with highly readable sans-serif body text. Avoid browser defaults.
*   **Theme & Color:** Commit to an intentional, high-contrast, or sleek color palette. Use CSS variables to maintain harmony. Avoid safe, diluted color schemes.
*   **Depth & Texture:** Elevate layouts with gradient meshes, grain overlays, delicate drop shadows, noise textures, and layered transparencies.
*   **Dynamic Motion:** Implement well-orchestrated, CSS-only staggered reveals, responsive hover states, and smooth transition animations (using Framer Motion where applicable).
*   **Spatial Composition:** Break grids intentionally. Use asymmetrical layouts, overlapping layers, and generous negative space.

---

### 2. `skill-creator`
> **Path:** [`.agents/skills/skill-creator/SKILL.md`](file:///.agents/skills/skill-creator/SKILL.md)  
> **Trigger:** Triggered when the developer wants to create a new skill, test existing skills, analyze LLM agent benchmarks, or run triggering optimization.

#### 🎯 Core Objective
Facilitate a structured framework for drafting, benchmarking, and optimizing LLM instructions. It implements a formal iteration loop using local subagents.

#### 🔄 The Iteration & Eval Loop
```mermaid
graph TD
    A[Capture Intent & Context] --> B[Draft/Edit SKILL.md]
    B --> C[Define Test Cases in JSON]
    C --> D[Spawn Subagents: Skill vs. Baseline]
    D --> E[Collect Token & Timing Data]
    E --> F[Grade and Aggregate Results]
    F --> G[Launch HTML Reviewer generate_review.py]
    G --> H[Human Analyst Review & Feedback]
    H -->|Iterate| B
    H -->|Approve| I[Package & Install .skill File]
```

#### 🛠️ Essential Commands for Skill Iteration
*   **Aggregate benchmarks:**
    ```bash
    python -m scripts.aggregate_benchmark <workspace>/iteration-N --skill-name <name>
    ```
*   **Launch the Review Viewer (Cowork/Headless):**
    ```bash
    nohup python <skill-creator-path>/eval-viewer/generate_review.py \
      <workspace>/iteration-N \
      --skill-name "my-skill" \
      --benchmark <workspace>/iteration-N/benchmark.json \
      --static <output_path> \
      > /dev/null 2>&1 &
    ```
*   **Optimize triggering description:**
    ```bash
    python -m scripts.run_loop \
      --eval-set <path-to-trigger-eval.json> \
      --skill-path <path-to-skill> \
      --model <model-id> \
      --max-iterations 5 \
      --verbose
    ```

---

## 🔒 Execution Permissions & Sandbox settings

To reduce prompts and speed up development, the workspace provides configured permissions for AI assistants in [`.claude/settings.local.json`](file:///.claude/settings.local.json).

### Pre-Approved Commands
Agents are allowed to execute the following commands autonomously:
*   `docker compose *` (Managing local backend, frontend, and DB containers)
*   `docker --version` (System status verification)
*   `curl -sf http://localhost:8000/health` (Backend API health checks)

> [!WARNING]
> Any command executing arbitrary downloaded code (e.g., using `curl | sh` or running untested third-party packages) is strictly prohibited from running automatically and requires explicit human developer confirmation.

---

## 📜 Agent Guidelines for Code Integrity

When modifying code or creating new files in this repository, agents **MUST** adhere to the following architectural guidelines:

### 🐍 Backend (FastAPI)
*   Follow clean architecture principles. Place logic inside `services/` and data access inside `repositories/`.
*   Validate all request payloads using Pydantic schemas.
*   Enforce security: issue JWT tokens only over HTTPS, rate-limit authentication routes using `slowapi`, and check uploaded image content-types.

### ⚛️ Frontend (React + Vite)
*   Use TypeScript for robust type safety.
*   Structure components carefully. Separate page-level layouts (`pages/`) from reusable core controls (`components/`).
*   State management should use lightweight stores (Zustand or Context API) instead of bloating global states.
*   Avoid inline styling; declare cohesive Tailwind classes or modular vanilla CSS classes leveraging the design system variables.

### 📝 Documentation & Style
*   Preserve all pre-existing comments, docstrings, and Spanish translations (such as in `docs/PBM_Ecommerce_React_Vite_FastAPI.md`) unless requested otherwise.
*   Write clear, semantic, and descriptive commit messages (following Conventional Commits).
