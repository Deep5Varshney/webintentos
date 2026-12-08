from datetime import datetime, timezone
from typing import Any, Literal, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import uuid

app = FastAPI(title="WebIntentOS API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Role = Literal["admin", "analyst", "viewer"]

ROLE_PERMISSIONS: dict[Role, set[str]] = {
    "admin": {"catalog:read", "catalog:compare", "payments:read", "payments:diagnose", "reports:generate", "reports:export"},
    "analyst": {"catalog:read", "catalog:compare", "payments:read", "payments:diagnose", "reports:generate", "reports:export"},
    "viewer": {"catalog:read", "payments:read", "reports:generate"},
}

PRODUCTS = [
    {
        "id": "PRD-101",
        "name": "Nexus Cloud Pro",
        "category": "Infrastructure",
        "price_monthly": 149,
        "sla": "99.99%",
        "storage_tb": 5,
        "seats": 25,
    },
    {
        "id": "PRD-102",
        "name": "Nexus Cloud Scale",
        "category": "Infrastructure",
        "price_monthly": 299,
        "sla": "99.995%",
        "storage_tb": 20,
        "seats": 100,
    },
    {
        "id": "PRD-103",
        "name": "Nexus Cloud Enterprise",
        "category": "Infrastructure",
        "price_monthly": 699,
        "sla": "99.999%",
        "storage_tb": 100,
        "seats": 500,
    },
    {
        "id": "PRD-104",
        "name": "Pulse Analytics Starter",
        "category": "Analytics",
        "price_monthly": 79,
        "sla": "99.9%",
        "storage_tb": 1,
        "seats": 10,
    },
]

PAYMENTS = [
    {
        "txn_id": "TXN-8841",
        "customer": "Aarav Mehta",
        "amount": 299.0,
        "currency": "USD",
        "status": "FAILED",
        "error_code": "ISSUER_3DS_TIMEOUT",
        "root_cause": "3D-Secure challenge timed out at issuing bank gateway after 45s.",
        "recommended_fix": "Retry payment with fallback acquirer route or send fresh 3DS link.",
        "created_at": "2026-12-08T11:15:00Z",
    },
    {
        "txn_id": "TXN-8842",
        "customer": "Priya Nair",
        "amount": 149.0,
        "currency": "USD",
        "status": "FAILED",
        "error_code": "INSUFFICIENT_FUNDS",
        "root_cause": "Card issuer declined authorization due to insufficient available balance.",
        "recommended_fix": "Notify customer to use an alternate payment method or billing card.",
        "created_at": "2026-12-08T13:40:00Z",
    },
    {
        "txn_id": "TXN-8843",
        "customer": "Rohan Kapoor",
        "amount": 699.0,
        "currency": "USD",
        "status": "SUCCESS",
        "error_code": None,
        "root_cause": None,
        "recommended_fix": None,
        "created_at": "2026-12-08T14:05:00Z",
    },
]

AUDIT_LOG: list[dict[str, Any]] = []


class WorkflowStep(BaseModel):
    id: str
    title: str
    action_type: str
    target_view: Literal["catalog", "payments", "reports"]
    required_permission: str
    payload: dict[str, Any] = Field(default_factory=dict)
    status: Literal["pending", "running", "completed", "blocked", "failed", "recovered"] = "pending"
    verification_passed: Optional[bool] = None
    detail: Optional[str] = None


class IntentPlanRequest(BaseModel):
    goal: str
    role: Role = "analyst"
    simulate_failure: bool = False


class IntentPlanResponse(BaseModel):
    plan_id: str
    goal: str
    detected_intent: str
    needs_clarification: bool = False
    clarification_prompt: Optional[str] = None
    clarification_options: list[str] = Field(default_factory=list)
    steps: list[WorkflowStep]


class PermissionCheckRequest(BaseModel):
    role: Role
    permission: str


class AuditEvent(BaseModel):
    event_id: str
    timestamp: str
    role: Role
    event_type: str
    intent: Optional[str] = None
    step_id: Optional[str] = None
    outcome: str
    metadata: dict[str, Any] = Field(default_factory=dict)


def record_audit(role: Role, event_type: str, outcome: str, intent: Optional[str] = None, step_id: Optional[str] = None, metadata: Optional[dict[str, Any]] = None) -> dict[str, Any]:
    event = {
        "event_id": f"AUD-{uuid.uuid4().hex[:8].upper()}",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "role": role,
        "event_type": event_type,
        "intent": intent,
        "step_id": step_id,
        "outcome": outcome,
        "metadata": metadata or {},
    }
    AUDIT_LOG.insert(0, event)
    return event


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "WebIntentOS"}


@app.post("/api/intent/plan", response_model=IntentPlanResponse)
def plan_intent(req: IntentPlanRequest) -> IntentPlanResponse:
    text = req.goal.strip().lower()
    plan_id = f"PLN-{uuid.uuid4().hex[:6].upper()}"

    # Ambiguous / underspecified goal -> ask for clarification instead of guessing blindly
    if len(text) < 4 or text in {"help", "do something", "compare", "report", "fix"}:
        record_audit(req.role, "INTENT_CLARIFICATION_REQUESTED", "CLARIFICATION_NEEDED", intent="AMBIGUOUS", metadata={"goal": req.goal})
        return IntentPlanResponse(
            plan_id=plan_id,
            goal=req.goal,
            detected_intent="AMBIGUOUS_OBJECTIVE",
            needs_clarification=True,
            clarification_prompt="Your objective is broad. Which concrete workflow would you like me to construct and execute?",
            clarification_options=[
                "Compare three products (PRD-101, PRD-102, PRD-103)",
                "Find why this payment failed",
                "Prepare this report using last month's data",
            ],
            steps=[],
        )

    if "compare" in text or "product" in text:
        product_ids = ["PRD-101", "PRD-102", "PRD-103"]
        steps = [
            WorkflowStep(
                id="STP-1",
                title="Navigate to Product Catalog",
                action_type="NAVIGATE_VIEW",
                target_view="catalog",
                required_permission="catalog:read",
                payload={"view": "catalog"},
            ),
            WorkflowStep(
                id="STP-2",
                title="Select 3 products for comparison",
                action_type="SELECT_COMPARE_PRODUCTS",
                target_view="catalog",
                required_permission="catalog:compare",
                payload={"product_ids": product_ids, "force_fail": req.simulate_failure},
            ),
            WorkflowStep(
                id="STP-3",
                title="Open side-by-side comparison matrix",
                action_type="OPEN_COMPARISON_MATRIX",
                target_view="catalog",
                required_permission="catalog:compare",
                payload={"comparison_active": True},
            ),
        ]
        record_audit(req.role, "WORKFLOW_PLANNED", "PLANNED", intent="COMPARE_PRODUCTS", metadata={"plan_id": plan_id, "step_count": len(steps)})
        return IntentPlanResponse(plan_id=plan_id, goal=req.goal, detected_intent="COMPARE_PRODUCTS", steps=steps)

    if "payment" in text or "failed" in text or "txn" in text:
        steps = [
            WorkflowStep(
                id="STP-1",
                title="Switch workspace to Payments & Diagnostics",
                action_type="NAVIGATE_VIEW",
                target_view="payments",
                required_permission="payments:read",
                payload={"view": "payments"},
            ),
            WorkflowStep(
                id="STP-2",
                title="Filter failed transactions & inspect error codes",
                action_type="FILTER_FAILED_PAYMENTS",
                target_view="payments",
                required_permission="payments:read",
                payload={"status_filter": "FAILED", "force_fail": req.simulate_failure},
            ),
            WorkflowStep(
                id="STP-3",
                title="Run root-cause diagnostic on failed payments",
                action_type="DIAGNOSE_PAYMENT_FAILURES",
                target_view="payments",
                required_permission="payments:diagnose",
                payload={"selected_txn_id": "TXN-8841"},
            ),
        ]
        record_audit(req.role, "WORKFLOW_PLANNED", "PLANNED", intent="DIAGNOSE_FAILED_PAYMENT", metadata={"plan_id": plan_id, "step_count": len(steps)})
        return IntentPlanResponse(plan_id=plan_id, goal=req.goal, detected_intent="DIAGNOSE_FAILED_PAYMENT", steps=steps)

    if "report" in text or "last month" in text or "export" in text:
        steps = [
            WorkflowStep(
                id="STP-1",
                title="Open Reports Builder workspace",
                action_type="NAVIGATE_VIEW",
                target_view="reports",
                required_permission="reports:generate",
                payload={"view": "reports"},
            ),
            WorkflowStep(
                id="STP-2",
                title="Aggregate last month's (November 2026) metrics",
                action_type="BUILD_LAST_MONTH_REPORT",
                target_view="reports",
                required_permission="reports:generate",
                payload={"period": "2026-11", "force_fail": req.simulate_failure},
            ),
            WorkflowStep(
                id="STP-3",
                title="Mark report ready for CSV/JSON export",
                action_type="PREPARE_REPORT_EXPORT",
                target_view="reports",
                required_permission="reports:export",
                payload={"export_ready": True},
            ),
        ]
        record_audit(req.role, "WORKFLOW_PLANNED", "PLANNED", intent="PREPARE_LAST_MONTH_REPORT", metadata={"plan_id": plan_id, "step_count": len(steps)})
        return IntentPlanResponse(plan_id=plan_id, goal=req.goal, detected_intent="PREPARE_LAST_MONTH_REPORT", steps=steps)

    # Unrecognized specific goal -> offer clarification
    record_audit(req.role, "INTENT_UNRECOGNIZED", "CLARIFICATION_NEEDED", intent="UNKNOWN", metadata={"goal": req.goal})
    return IntentPlanResponse(
        plan_id=plan_id,
        goal=req.goal,
        detected_intent="UNKNOWN_INTENT",
        needs_clarification=True,
        clarification_prompt=f'I could not map "{req.goal}" to a verified state workflow. Choose one of the supported intents below:',
        clarification_options=[
            "I need to compare these three products.",
            "Find why this payment failed.",
            "Prepare this report using last month's data.",
        ],
        steps=[],
    )


@app.post("/api/permissions/check")
def check_permission(req: PermissionCheckRequest) -> dict[str, Any]:
    allowed = req.permission in ROLE_PERMISSIONS[req.role]
    record_audit(
        req.role,
        "PERMISSION_CHECK",
        "ALLOWED" if allowed else "DENIED",
        metadata={"permission": req.permission},
    )
    if not allowed:
        raise HTTPException(
            status_code=403,
            detail=f"Role '{req.role}' lacks required permission '{req.permission}'.",
        )
    return {"allowed": True, "role": req.role, "permission": req.permission}


@app.get("/api/products")
def get_products() -> dict[str, Any]:
    return {"items": PRODUCTS}


@app.get("/api/payments")
def get_payments(status: Optional[str] = None) -> dict[str, Any]:
    if status:
        filtered = [p for p in PAYMENTS if p["status"].upper() == status.upper()]
        return {"items": filtered}
    return {"items": PAYMENTS}


@app.get("/api/reports/last-month")
def get_last_month_report() -> dict[str, Any]:
    return {
        "period": "November 2026",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "kpis": {
            "total_orders": 1420,
            "gross_revenue_usd": 318450.0,
            "payment_success_rate_pct": 97.6,
            "avg_resolution_minutes": 11.4,
        },
        "top_products": [
            {"id": "PRD-102", "name": "Nexus Cloud Scale", "units": 610, "revenue_usd": 182390.0},
            {"id": "PRD-101", "name": "Nexus Cloud Pro", "units": 690, "revenue_usd": 102810.0},
            {"id": "PRD-103", "name": "Nexus Cloud Enterprise", "units": 120, "revenue_usd": 33250.0},
        ],
    }


@app.post("/api/audit/log")
def append_audit_event(event: AuditEvent) -> dict[str, Any]:
    payload = event.model_dump()
    AUDIT_LOG.insert(0, payload)
    return {"recorded": True, "event": payload}


@app.get("/api/audit/log")
def list_audit_events() -> dict[str, Any]:
    return {"events": AUDIT_LOG}