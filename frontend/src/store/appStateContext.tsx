import React, { createContext, useContext, useMemo, useState } from "react";
import {
  LAST_MONTH_REPORT,
  MOCK_PAYMENTS,
  MOCK_PRODUCTS,
  ROLE_PERMISSIONS,
} from "../data/mockDomainData";
import { buildWorkflowPlan } from "../engine/workflowPlanner";
import {
  AuditLogEntry,
  LastMonthReport,
  PaymentRecord,
  Product,
  Role,
  WorkflowPlan,
  WorkflowStep,
  WorkspaceView,
} from "../types/intent";

const API_BASE = "http://localhost:8000";

interface AppStateContextValue {
  role: Role;
  setRole: (role: Role) => void;
  activeView: WorkspaceView;
  setActiveView: (view: WorkspaceView) => void;
  products: Product[];
  selectedProductIds: string[];
  toggleProductSelection: (id: string) => void;
  comparisonOpen: boolean;
  setComparisonOpen: (open: boolean) => void;
  payments: PaymentRecord[];
  paymentFilter: "ALL" | "FAILED" | "SUCCESS";
  setPaymentFilter: (filter: "ALL" | "FAILED" | "SUCCESS") => void;
  selectedTxnId: string | null;
  setSelectedTxnId: (txnId: string | null) => void;
  report: LastMonthReport | null;
  exportReady: boolean;
  simulateFailure: boolean;
  setSimulateFailure: (value: boolean) => void;
  plan: WorkflowPlan | null;
  isExecuting: boolean;
  submitGoal: (goal: string) => Promise<void>;
  retryFailedStep: (stepId: string) => Promise<void>;
  auditLog: AuditLogEntry[];
  clearAuditLog: () => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function syncAuditToBackend(entry: AuditLogEntry): Promise<void> {
  try {
    await fetch(`${API_BASE}/api/audit/log`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_id: entry.eventId,
        timestamp: entry.timestamp,
        role: entry.role,
        event_type: entry.eventType,
        intent: entry.intent ?? null,
        step_id: entry.stepId ?? null,
        outcome: entry.outcome,
        metadata: entry.metadata ?? {},
      }),
    });
  } catch {
    // Keep local audit trail working even if backend server is stopped
  }
}

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [role, setRole] = useState<Role>("analyst");
  const [activeView, setActiveView] = useState<WorkspaceView>("catalog");
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>(["PRD-101"]);
  const [comparisonOpen, setComparisonOpen] = useState<boolean>(false);
  const [paymentFilter, setPaymentFilter] = useState<"ALL" | "FAILED" | "SUCCESS">("ALL");
  const [selectedTxnId, setSelectedTxnId] = useState<string | null>(null);
  const [report, setReport] = useState<LastMonthReport | null>(null);
  const [exportReady, setExportReady] = useState<boolean>(false);
  const [simulateFailure, setSimulateFailure] = useState<boolean>(false);
  const [plan, setPlan] = useState<WorkflowPlan | null>(null);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);

  const pushAudit = (
    eventType: AuditLogEntry["eventType"],
    outcome: string,
    extra: Partial<AuditLogEntry> = {}
  ) => {
    const entry: AuditLogEntry = {
      eventId: `AUD-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      timestamp: new Date().toISOString(),
      role,
      eventType,
      outcome,
      ...extra,
    };
    setAuditLog((prev) => [entry, ...prev]);
    void syncAuditToBackend(entry);
  };

  const toggleProductSelection = (id: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const applySingleStep = async (
    step: WorkflowStep,
    detectedIntent: string,
    isRetry = false
  ): Promise<WorkflowStep> => {
    if (!ROLE_PERMISSIONS[role].has(step.requiredPermission)) {
      pushAudit("PERMISSION_DENIED", `Missing permission: ${step.requiredPermission}`, {
        intent: detectedIntent,
        stepId: step.id,
        metadata: { actionType: step.actionType, targetView: step.targetView },
      });
      return {
        ...step,
        status: "blocked",
        verificationPassed: false,
        detail: `Blocked by RBAC: role "${role}" lacks "${step.requiredPermission}". Switch role to Analyst/Admin or request access.`,
      };
    }

    await sleep(300);

    if (step.payload.forceFail && !isRetry) {
      pushAudit("STEP_FAILED", "Simulated downstream timeout during state patch", {
        intent: detectedIntent,
        stepId: step.id,
        metadata: { actionType: step.actionType },
      });
      return {
        ...step,
        status: "failed",
        verificationPassed: false,
        detail: "Transient failure detected during state patch. Click 'Retry & Recover' to re-run with state verification.",
      };
    }

    let verificationPassed = false;
    let detail = "";

    switch (step.actionType) {
      case "NAVIGATE_VIEW": {
        const prevView = activeView;
        const target = step.payload.view as WorkspaceView;
        setActiveView(target);
        verificationPassed = true;
        detail = `view: "${prevView}" → "${target}"`;
        break;
      }
      case "SELECT_COMPARE_PRODUCTS": {
        const prevIds = [...selectedProductIds];
        const ids = (step.payload.productIds as string[]) || [];
        setSelectedProductIds(ids);
        verificationPassed = ids.length >= 2;
        detail = `selectedProducts: [${prevIds.join(", ")}] → [${ids.join(", ")}]`;
        break;
      }
      case "OPEN_COMPARISON_MATRIX": {
        const prevOpen = comparisonOpen;
        setComparisonOpen(true);
        verificationPassed = true;
        detail = `comparisonOpen: ${prevOpen} → true`;
        break;
      }
      case "FILTER_FAILED_PAYMENTS": {
        const prevFilter = paymentFilter;
        setPaymentFilter("FAILED");
        const failedCount = MOCK_PAYMENTS.filter((p) => p.status === "FAILED").length;
        verificationPassed = failedCount >= 1;
        detail = `paymentFilter: "${prevFilter}" → "FAILED" (${failedCount} failed txns matched)`;
        break;
      }
      case "DIAGNOSE_PAYMENT_FAILURES": {
        const prevTxn = selectedTxnId;
        const txnId = (step.payload.selectedTxnId as string) || "TXN-8841";
        setSelectedTxnId(txnId);
        const match = MOCK_PAYMENTS.find((p) => p.txnId === txnId);
        verificationPassed = Boolean(match?.rootCause);
        detail = match
          ? `selectedTxn: "${prevTxn ?? "none"}" → "${txnId}" (${match.errorCode})`
          : `No diagnostic record found for ${txnId}.`;
        break;
      }
      case "BUILD_LAST_MONTH_REPORT": {
        const hadReport = Boolean(report);
        const builtReport: LastMonthReport = {
          ...LAST_MONTH_REPORT,
          generatedAt: new Date().toISOString(),
        };
        setReport(builtReport);
        verificationPassed = builtReport.rows.length > 0 && builtReport.grossRevenueUsd > 0;
        detail = `report(${builtReport.period}): ${hadReport ? "refreshed" : "uninitialized"} → ready (${builtReport.totalOrders} orders, $${builtReport.grossRevenueUsd.toLocaleString()})`;
        break;
      }
      case "PREPARE_REPORT_EXPORT": {
        const prevReady = exportReady;
        setExportReady(true);
        verificationPassed = true;
        detail = `exportReady: ${prevReady} → true`;
        break;
      }
    }

    const nextStatus: WorkflowStep["status"] = isRetry ? "recovered" : "completed";

    pushAudit(isRetry ? "STEP_RECOVERED" : "STEP_EXECUTED", detail, {
      intent: detectedIntent,
      stepId: step.id,
      metadata: { actionType: step.actionType, verificationPassed },
    });

    pushAudit(
      "STATE_VERIFIED",
      verificationPassed ? `Verified ${detail}` : `State check failed for ${step.actionType}`,
      {
        intent: detectedIntent,
        stepId: step.id,
        metadata: { verificationPassed },
      }
    );

    return {
      ...step,
      status: nextStatus,
      verificationPassed,
      detail,
    };
  };

  const submitGoal = async (goal: string) => {
    if (!goal.trim() || isExecuting) return;
    setIsExecuting(true);

    const newPlan = buildWorkflowPlan(goal, simulateFailure);
    setPlan(newPlan);

    if (newPlan.needsClarification) {
      pushAudit("CLARIFICATION_NEEDED", newPlan.clarificationPrompt || "Clarification requested", {
        intent: newPlan.detectedIntent,
        metadata: { goal },
      });
      setIsExecuting(false);
      return;
    }

    pushAudit("INTENT_PARSED", `Constructed ${newPlan.steps.length}-step workflow for ${newPlan.detectedIntent}`, {
      intent: newPlan.detectedIntent,
      metadata: { planId: newPlan.planId, goal },
    });

    const updatedSteps: WorkflowStep[] = [...newPlan.steps];

    for (let i = 0; i < updatedSteps.length; i++) {
      updatedSteps[i] = { ...updatedSteps[i], status: "running" };
      setPlan({ ...newPlan, steps: [...updatedSteps] });

      const resultStep = await applySingleStep(updatedSteps[i], newPlan.detectedIntent, false);
      updatedSteps[i] = resultStep;
      setPlan({ ...newPlan, steps: [...updatedSteps] });

      if (resultStep.status === "blocked" || resultStep.status === "failed") {
        break;
      }
    }

    setIsExecuting(false);
  };

  const retryFailedStep = async (stepId: string) => {
    if (!plan || isExecuting) return;
    setIsExecuting(true);

    const idx = plan.steps.findIndex((s) => s.id === stepId);
    if (idx === -1) {
      setIsExecuting(false);
      return;
    }

    const updatedSteps = [...plan.steps];
    updatedSteps[idx] = { ...updatedSteps[idx], status: "running" };
    setPlan({ ...plan, steps: [...updatedSteps] });

    const recoveredStep = await applySingleStep(updatedSteps[idx], plan.detectedIntent, true);
    updatedSteps[idx] = recoveredStep;
    setPlan({ ...plan, steps: [...updatedSteps] });

    if (recoveredStep.status === "recovered" || recoveredStep.status === "completed") {
      for (let i = idx + 1; i < updatedSteps.length; i++) {
        updatedSteps[i] = { ...updatedSteps[i], status: "running" };
        setPlan({ ...plan, steps: [...updatedSteps] });

        const nextRes = await applySingleStep(updatedSteps[i], plan.detectedIntent, false);
        updatedSteps[i] = nextRes;
        setPlan({ ...plan, steps: [...updatedSteps] });

        if (nextRes.status === "blocked" || nextRes.status === "failed") {
          break;
        }
      }
    }

    setIsExecuting(false);
  };

  const clearAuditLog = () => setAuditLog([]);

  const value = useMemo<AppStateContextValue>(
    () => ({
      role,
      setRole,
      activeView,
      setActiveView,
      products: MOCK_PRODUCTS,
      selectedProductIds,
      toggleProductSelection,
      comparisonOpen,
      setComparisonOpen,
      payments: MOCK_PAYMENTS,
      paymentFilter,
      setPaymentFilter,
      selectedTxnId,
      setSelectedTxnId,
      report,
      exportReady,
      simulateFailure,
      setSimulateFailure,
      plan,
      isExecuting,
      submitGoal,
      retryFailedStep,
      auditLog,
      clearAuditLog,
    }),
    [
      role,
      activeView,
      selectedProductIds,
      comparisonOpen,
      paymentFilter,
      selectedTxnId,
      report,
      exportReady,
      simulateFailure,
      plan,
      isExecuting,
      auditLog,
    ]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
};

export const useAppState = (): AppStateContextValue => {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error("useAppState must be used inside AppStateProvider");
  return ctx;
};