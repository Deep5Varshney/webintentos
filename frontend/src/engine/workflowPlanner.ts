import { WorkflowPlan } from "../types/intent";

const KNOWN_PRODUCT_IDS = ["PRD-101", "PRD-102", "PRD-103", "PRD-104"];
const KNOWN_TXN_IDS = ["TXN-8841", "TXN-8842", "TXN-8843"];

function extractProductIds(raw: string): string[] {
  const upper = raw.toUpperCase();
  const matched = KNOWN_PRODUCT_IDS.filter((id) => upper.includes(id));
  if (matched.length >= 2) return matched.slice(0, 3);
  if (matched.length === 1) {
    const others = KNOWN_PRODUCT_IDS.filter((id) => id !== matched[0]).slice(0, 2);
    return [matched[0], ...others];
  }
  return ["PRD-101", "PRD-102", "PRD-103"];
}

function extractTxnId(raw: string): string {
  const upper = raw.toUpperCase();
  const matched = KNOWN_TXN_IDS.find((id) => upper.includes(id));
  return matched || "TXN-8841";
}

export function buildWorkflowPlan(goal: string, simulateFailure = false): WorkflowPlan {
  const trimmed = goal.trim();
  const normalized = trimmed.toLowerCase();
  const planId = `PLN-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

  if (!normalized || normalized.length < 4 || ["help", "compare", "report", "fix", "payment"].includes(normalized)) {
    return {
      planId,
      goal: trimmed,
      detectedIntent: "AMBIGUOUS_INTENT",
      needsClarification: true,
      clarificationPrompt:
        "Your objective needs clarification before constructing a state workflow. Pick one of these concrete goals:",
      clarificationOptions: [
        "I need to compare these three products.",
        "Find why payment TXN-8842 failed.",
        "Prepare this report using last month's data.",
      ],
      steps: [],
    };
  }

  if (normalized.includes("compare") || normalized.includes("product") || normalized.includes("prd-")) {
    const productIds = extractProductIds(trimmed);
    return {
      planId,
      goal: trimmed,
      detectedIntent: "COMPARE_PRODUCTS",
      steps: [
        {
          id: "STP-1",
          title: "Navigate to Product Catalog",
          actionType: "NAVIGATE_VIEW",
          targetView: "catalog",
          requiredPermission: "catalog:read",
          payload: { view: "catalog" },
          status: "pending",
        },
        {
          id: "STP-2",
          title: `Select ${productIds.join(", ")} for comparison`,
          actionType: "SELECT_COMPARE_PRODUCTS",
          targetView: "catalog",
          requiredPermission: "catalog:compare",
          payload: {
            productIds,
            forceFail: simulateFailure,
          },
          status: "pending",
        },
        {
          id: "STP-3",
          title: "Activate side-by-side comparison matrix",
          actionType: "OPEN_COMPARISON_MATRIX",
          targetView: "catalog",
          requiredPermission: "catalog:compare",
          payload: { comparisonOpen: true },
          status: "pending",
        },
      ],
    };
  }

  if (normalized.includes("payment") || normalized.includes("failed") || normalized.includes("txn")) {
    const txnId = extractTxnId(trimmed);
    return {
      planId,
      goal: trimmed,
      detectedIntent: "DIAGNOSE_FAILED_PAYMENT",
      steps: [
        {
          id: "STP-1",
          title: "Navigate to Payments & Failure Diagnostics",
          actionType: "NAVIGATE_VIEW",
          targetView: "payments",
          requiredPermission: "payments:read",
          payload: { view: "payments" },
          status: "pending",
        },
        {
          id: "STP-2",
          title: "Filter transaction list to FAILED status",
          actionType: "FILTER_FAILED_PAYMENTS",
          targetView: "payments",
          requiredPermission: "payments:read",
          payload: { statusFilter: "FAILED", forceFail: simulateFailure },
          status: "pending",
        },
        {
          id: "STP-3",
          title: `Inspect root cause & recovery action for ${txnId}`,
          actionType: "DIAGNOSE_PAYMENT_FAILURES",
          targetView: "payments",
          requiredPermission: "payments:diagnose",
          payload: { selectedTxnId: txnId },
          status: "pending",
        },
      ],
    };
  }

  if (normalized.includes("report") || normalized.includes("last month") || normalized.includes("export")) {
    return {
      planId,
      goal: trimmed,
      detectedIntent: "PREPARE_LAST_MONTH_REPORT",
      steps: [
        {
          id: "STP-1",
          title: "Navigate to Reports & Exports view",
          actionType: "NAVIGATE_VIEW",
          targetView: "reports",
          requiredPermission: "reports:generate",
          payload: { view: "reports" },
          status: "pending",
        },
        {
          id: "STP-2",
          title: "Load November 2026 metrics & product breakdown",
          actionType: "BUILD_LAST_MONTH_REPORT",
          targetView: "reports",
          requiredPermission: "reports:generate",
          payload: { period: "November 2026", forceFail: simulateFailure },
          status: "pending",
        },
        {
          id: "STP-3",
          title: "Enable report export state (requires reports:export)",
          actionType: "PREPARE_REPORT_EXPORT",
          targetView: "reports",
          requiredPermission: "reports:export",
          payload: { exportReady: true },
          status: "pending",
        },
      ],
    };
  }

  return {
    planId,
    goal: trimmed,
    detectedIntent: "UNSUPPORTED_GOAL",
    needsClarification: true,
    clarificationPrompt: `Could not map "${trimmed}" to an executable state workflow. Select one of these verified objectives:`,
    clarificationOptions: [
      "I need to compare these three products.",
      "Find why payment TXN-8842 failed.",
      "Prepare this report using last month's data.",
    ],
    steps: [],
  };
}