import React from "react";
import {
  CheckCircle2,
  Clock,
  Lock,
  RefreshCw,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { useAppState } from "../store/appStateContext";
import { StepStatus } from "../types/intent";

const statusBadge: Record<StepStatus, { label: string; classes: string; icon: React.ReactNode }> = {
  pending: {
    label: "Pending",
    classes: "border-slate-700 bg-slate-800 text-slate-300",
    icon: <Clock className="h-3.5 w-3.5 text-slate-400" />,
  },
  running: {
    label: "Running",
    classes: "border-indigo-500/50 bg-indigo-950/60 text-indigo-200",
    icon: <RefreshCw className="h-3.5 w-3.5 animate-spin text-indigo-400" />,
  },
  completed: {
    label: "Verified",
    classes: "border-emerald-500/40 bg-emerald-950/50 text-emerald-300",
    icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />,
  },
  recovered: {
    label: "Recovered",
    classes: "border-teal-500/40 bg-teal-950/50 text-teal-300",
    icon: <RotateCcw className="h-3.5 w-3.5 text-teal-400" />,
  },
  blocked: {
    label: "Blocked (RBAC)",
    classes: "border-rose-500/40 bg-rose-950/50 text-rose-300",
    icon: <Lock className="h-3.5 w-3.5 text-rose-400" />,
  },
  failed: {
    label: "Failed",
    classes: "border-amber-500/50 bg-amber-950/60 text-amber-200",
    icon: <XCircle className="h-3.5 w-3.5 text-amber-400" />,
  },
};

export const WorkflowExecutionPanel: React.FC = () => {
  const { plan, retryFailedStep, isExecuting, setRole, role } = useAppState();

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
      <div className="flex items-center justify-between gap-2 pb-3">
        <div>
          <h2 className="text-sm font-semibold text-white">Constructed Interaction Workflow</h2>
          <p className="text-xs text-slate-400">
            {plan
              ? `Intent: ${plan.detectedIntent} • Plan ${plan.planId}`
              : "Submit a goal to synthesize and execute a shortest-path state workflow."}
          </p>
        </div>
      </div>

      {!plan || plan.steps.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
          No active workflow steps yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {plan.steps.map((step, index) => {
            const badge = statusBadge[step.status];
            return (
              <div
                key={step.id}
                className="rounded-lg border border-slate-800 bg-slate-950/80 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-slate-500">0{index + 1}</span>
                      <span className="text-xs font-medium text-white">{step.title}</span>
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-slate-400">
                      action: {step.actionType} • perm: {step.requiredPermission}
                    </p>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badge.classes}`}
                  >
                    {badge.icon}
                    {badge.label}
                  </span>
                </div>

                {step.detail && (
                  <p className="mt-2 text-xs text-slate-300">{step.detail}</p>
                )}
                {step.verificationPassed !== undefined && (
                    <p className="mt-1 font-mono text-[10px] text-emerald-400">
                        state_verification: {step.verificationPassed ? "PASSED" : "FAILED / NOT_RUN"}
                    </p>
                )}

                {step.status === "failed" && (
                  <button
                    type="button"
                    disabled={isExecuting}
                    onClick={() => retryFailedStep(step.id)}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-md bg-amber-600 px-3 py-1 text-xs font-medium text-white hover:bg-amber-500 disabled:opacity-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Retry & Recover</span>
                  </button>
                )}

                {step.status === "blocked" && role === "viewer" && (
                  <button
                    type="button"
                    onClick={() => setRole("analyst")}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-md border border-indigo-500/50 bg-indigo-950/60 px-3 py-1 text-xs font-medium text-indigo-200 hover:bg-indigo-900/60"
                  >
                    <span>Switch Role to Analyst & Continue</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};