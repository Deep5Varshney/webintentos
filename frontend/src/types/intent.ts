export type Role = "admin" | "analyst" | "viewer";

export type WorkspaceView = "catalog" | "payments" | "reports";

export type StepStatus =
  | "pending"
  | "running"
  | "completed"
  | "blocked"
  | "failed"
  | "recovered";

export interface Product {
  id: string;
  name: string;
  category: string;
  priceMonthly: number;
  sla: string;
  storageTb: number;
  seats: number;
}

export interface PaymentRecord {
  txnId: string;
  customer: string;
  amount: number;
  currency: string;
  status: "FAILED" | "SUCCESS";
  errorCode: string | null;
  rootCause: string | null;
  recommendedFix: string | null;
  createdAt: string;
}

export interface LastMonthReport {
  period: string;
  generatedAt: string;
  totalOrders: number;
  grossRevenueUsd: number;
  paymentSuccessRatePct: number;
  avgResolutionMinutes: number;
  rows: Array<{
    id: string;
    name: string;
    units: number;
    revenueUsd: number;
  }>;
}

export interface WorkflowStep {
  id: string;
  title: string;
  actionType:
    | "NAVIGATE_VIEW"
    | "SELECT_COMPARE_PRODUCTS"
    | "OPEN_COMPARISON_MATRIX"
    | "FILTER_FAILED_PAYMENTS"
    | "DIAGNOSE_PAYMENT_FAILURES"
    | "BUILD_LAST_MONTH_REPORT"
    | "PREPARE_REPORT_EXPORT";
  targetView: WorkspaceView;
  requiredPermission: string;
  payload: Record<string, unknown>;
  status: StepStatus;
  verificationPassed?: boolean;
  detail?: string;
}

export interface WorkflowPlan {
  planId: string;
  goal: string;
  detectedIntent: string;
  needsClarification?: boolean;
  clarificationPrompt?: string;
  clarificationOptions?: string[];
  steps: WorkflowStep[];
}

export interface AuditLogEntry {
  eventId: string;
  timestamp: string;
  role: Role;
  eventType:
    | "INTENT_PARSED"
    | "CLARIFICATION_NEEDED"
    | "PERMISSION_DENIED"
    | "STEP_EXECUTED"
    | "STEP_FAILED"
    | "STEP_RECOVERED"
    | "STATE_VERIFIED";
  intent?: string;
  stepId?: string;
  outcome: string;
  metadata?: Record<string, unknown>;
}