# WebIntentOS — Intent-Based Web Navigation & State Execution Platform

**Project ID:** `SNH-WD-05` | **Track:** Web Development | **Event:** SNH — Build. Break. Innovate.  
**Author:** Deepshikha Varshney

WebIntentOS is an intent-native web application that translates high-level user goals into ordered, permission-checked, shortest-path workflows that directly mutate live application state rather than acting as a passive chat overlay.

---

## Key Capabilities

* **Intent Interpretation & Entity Extraction:** Parses natural-language objectives (product comparisons, failed payment root-cause checks, and monthly reports), extracts target product/transaction IDs when present, and offers clarification options when a goal is ambiguous or unsupported.
* **Dynamic Workflow Construction:** Converts intents into ordered step plans (`STP-1` .. `STP-N`) with typed actions (`NAVIGATE_VIEW`, `SELECT_COMPARE_PRODUCTS`, `OPEN_COMPARISON_MATRIX`, `FILTER_FAILED_PAYMENTS`, `DIAGNOSE_PAYMENT_FAILURES`, `BUILD_LAST_MONTH_REPORT`, `PREPARE_REPORT_EXPORT`).
* **Role-Based Access Control (RBAC):** Validates step-level permissions across `admin`, `analyst`, and `viewer` roles (`catalog:*`, `payments:*`, `reports:*`) before executing state changes.
* **Live State Execution & Post-State Verification:** Directly updates workspace state across **Product Catalog**, **Payments & Failures**, and **Reports & Exports**, recording `before -> after` verification checks on each step.
* **Failure Detection & Recovery:** Detects simulated or runtime step failures, halts unsafe follow-on steps, and supports **Retry & Recover** as well as role-based recovery.
* **Auditable Action Trail:** Logs timestamped events (`INTENT_PARSED`, `CLARIFICATION_NEEDED`, `PERMISSION_DENIED`, `STEP_EXECUTED`, `STEP_FAILED`, `STEP_RECOVERED`, `STATE_VERIFIED`) with one-click JSON export.

---

## Tech Stack

* **Frontend:** React 18, TypeScript, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React
* **Backend:** Python, FastAPI, Pydantic, Uvicorn

---

## Repository Structure

```text
webintentos/
├── backend/
│   └── main.py                     # FastAPI REST endpoints (/health, /api/intent/plan, /api/permissions/check, /api/audit/log, etc.)
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AuditTrailDrawer.tsx
│   │   │   ├── IntentCommandBar.tsx
│   │   │   ├── WorkflowExecutionPanel.tsx
│   │   │   └── WorkspaceCanvas.tsx
│   │   ├── data/
│   │   │   └── mockDomainData.ts
│   │   ├── engine/
│   │   │   └── workflowPlanner.ts
│   │   ├── store/
│   │   │   └── appStateContext.tsx
│   │   ├── types/
│   │   │   └── intent.ts
│   │   ├── App.tsx
│   │   ├── index.css
│   │   ├── main.tsx
│   │   └── vite-env.d.ts
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
└── README.md
```

---

## Getting Started

### 1. Run the Frontend (Vite)

```powershell
cd D:\Tech.M\webintentos\frontend
npm install
npm run dev
```

Open `http://localhost:5173/` in your browser.

### 2. Run the Backend (FastAPI)

```powershell
cd D:\Tech.M\webintentos\backend
uvicorn main:app --reload --port 8000
```

---

## Sample Workflows to Test

1. **Product Comparison:** `"I need to compare these three products."` — Switches to **Product Catalog**, selects products, opens the side-by-side comparison matrix, and verifies state.
2. **Failed Payment Diagnosis:** `"Find why payment TXN-8842 failed."` — Switches to **Payments & Failures**, filters to `FAILED`, and displays root-cause diagnostics.
3. **Monthly Report & RBAC:** `"Prepare this report using last month's data."` — Generates the report and checks export permissions (`viewer` is blocked; `analyst`/`admin` can proceed).
4. **Failure & Recovery:** Toggle **Simulate Step Failure** before running a goal, inspect the failure in the workflow panel and audit log, and click **Retry & Recover**.
