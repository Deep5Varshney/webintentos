import React from "react";
import { Download, History, Trash2 } from "lucide-react";
import { useAppState } from "../store/appStateContext";

export const AuditTrailDrawer: React.FC = () => {
  const { auditLog, clearAuditLog } = useAppState();

  const handleExportAudit = () => {
    const blob = new Blob([JSON.stringify(auditLog, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "webintentos-audit-trail.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
      <div className="flex items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-indigo-400" />
          <h2 className="text-sm font-semibold text-white">Auditable Action Trail</h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportAudit}
            disabled={auditLog.length === 0}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            <span>JSON</span>
          </button>
          <button
            type="button"
            onClick={clearAuditLog}
            disabled={auditLog.length === 0}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-700 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {auditLog.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-800 p-5 text-center text-xs text-slate-500">
          Every intent parse, permission check, state change, failure, and verification appears here.
        </p>
      ) : (
        <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
          {auditLog.map((item) => (
            <div
              key={item.eventId}
              className="rounded-lg border border-slate-800 bg-slate-950/90 p-2.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-medium text-indigo-300">
                  {item.eventType}
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  {item.role} • {new Date(item.timestamp).toLocaleTimeString()}
                </span>
              </div>
              <p className="mt-1 text-slate-200">{item.outcome}</p>
              {item.stepId && (
                <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                  step: {item.stepId} {item.intent ? `• intent: ${item.intent}` : ""}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};