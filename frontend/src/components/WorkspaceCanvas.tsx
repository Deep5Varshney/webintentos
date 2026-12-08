import React from "react";
import { CreditCard, Download, FileSpreadsheet, Package } from "lucide-react";
import { useAppState } from "../store/appStateContext";
import { WorkspaceView } from "../types/intent";

export const WorkspaceCanvas: React.FC = () => {
  const {
    activeView,
    setActiveView,
    products,
    selectedProductIds,
    toggleProductSelection,
    comparisonOpen,
    setComparisonOpen,
    payments,
    paymentFilter,
    setPaymentFilter,
    selectedTxnId,
    setSelectedTxnId,
    report,
    exportReady,
    role,
  } = useAppState();

  const comparedProducts = products.filter((p) => selectedProductIds.includes(p.id));
  const filteredPayments =
    paymentFilter === "ALL"
      ? payments
      : payments.filter((p) => p.status === paymentFilter);
  const diagnosedTxn = payments.find((p) => p.txnId === selectedTxnId) || null;

  const handleDownloadReportJson = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "last-month-report-nov-2026.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const tabs: Array<{ id: WorkspaceView; label: string; icon: React.ReactNode }> = [
    { id: "catalog", label: "Product Catalog", icon: <Package className="h-4 w-4" /> },
    { id: "payments", label: "Payments & Failures", icon: <CreditCard className="h-4 w-4" /> },
    { id: "reports", label: "Reports & Exports", icon: <FileSpreadsheet className="h-4 w-4" /> },
  ];

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="flex gap-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveView(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                activeView === tab.id
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-800/70 text-slate-300 hover:bg-slate-800"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <span className="font-mono text-xs text-slate-400">
          state.view = "{activeView}"
        </span>
      </div>

      {activeView === "catalog" && (
        <div className="mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-400">
              Selected for comparison: <strong className="text-white">{selectedProductIds.length}</strong>{" "}
              ({selectedProductIds.join(", ") || "none"})
            </p>
            <button
              type="button"
              onClick={() => setComparisonOpen(!comparisonOpen)}
              className="rounded-md border border-slate-700 bg-slate-800 px-3 py-1 text-xs text-slate-200 hover:bg-slate-700"
            >
              {comparisonOpen ? "Hide Comparison Matrix" : "Show Comparison Matrix"}
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {products.map((product) => {
              const checked = selectedProductIds.includes(product.id);
              return (
                <div
                  key={product.id}
                  onClick={() => toggleProductSelection(product.id)}
                  className={`cursor-pointer rounded-lg border p-3 transition ${
                    checked
                      ? "border-indigo-500 bg-indigo-950/30"
                      : "border-slate-800 bg-slate-950/70 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-white">{product.name}</span>
                    <span className="font-mono text-xs text-indigo-300">${product.priceMonthly}/mo</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {product.id} • SLA {product.sla} • {product.storageTb} TB • {product.seats} seats
                  </p>
                </div>
              );
            })}
          </div>

          {comparisonOpen && comparedProducts.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-indigo-500/40 bg-slate-950">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-slate-900 text-slate-300">
                  <tr>
                    <th className="px-3 py-2">Feature</th>
                    {comparedProducts.map((p) => (
                      <th key={p.id} className="px-3 py-2">
                        {p.name} ({p.id})
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-200">
                  <tr>
                    <td className="px-3 py-2 text-slate-400">Monthly Price</td>
                    {comparedProducts.map((p) => (
                      <td key={p.id} className="px-3 py-2 font-mono">
                        ${p.priceMonthly}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-slate-400">Uptime SLA</td>
                    {comparedProducts.map((p) => (
                      <td key={p.id} className="px-3 py-2 font-mono">
                        {p.sla}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-slate-400">Storage</td>
                    {comparedProducts.map((p) => (
                      <td key={p.id} className="px-3 py-2">
                        {p.storageTb} TB
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-slate-400">Included Seats</td>
                    {comparedProducts.map((p) => (
                      <td key={p.id} className="px-3 py-2">
                        {p.seats}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeView === "payments" && (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(["ALL", "FAILED", "SUCCESS"] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setPaymentFilter(status)}
                className={`rounded-md px-3 py-1 text-xs font-medium ${
                  paymentFilter === status
                    ? "bg-amber-600 text-white"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {filteredPayments.map((txn) => (
              <div
                key={txn.txnId}
                onClick={() => setSelectedTxnId(txn.txnId)}
                className={`cursor-pointer rounded-lg border p-3 text-xs transition ${
                  selectedTxnId === txn.txnId
                    ? "border-amber-500 bg-amber-950/20"
                    : "border-slate-800 bg-slate-950/70 hover:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-medium text-white">
                    {txn.txnId} — {txn.customer} (${txn.amount})
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      txn.status === "FAILED"
                        ? "bg-rose-950 text-rose-300 border border-rose-500/40"
                        : "bg-emerald-950 text-emerald-300 border border-emerald-500/40"
                    }`}
                  >
                    {txn.status}
                  </span>
                </div>
                {txn.errorCode && (
                  <p className="mt-1 font-mono text-[11px] text-amber-300">
                    Code: {txn.errorCode}
                  </p>
                )}
              </div>
            ))}
          </div>

          {diagnosedTxn && diagnosedTxn.status === "FAILED" && (
            <div className="rounded-lg border border-amber-500/40 bg-slate-950 p-3.5 text-xs">
              <p className="font-semibold text-amber-300">
                Failure Root Cause — {diagnosedTxn.txnId} ({diagnosedTxn.errorCode})
              </p>
              <p className="mt-1 text-slate-200">{diagnosedTxn.rootCause}</p>
              <p className="mt-2 text-slate-400">
                <strong className="text-slate-200">Recommended Action:</strong>{" "}
                {diagnosedTxn.recommendedFix}
              </p>
            </div>
          )}
        </div>
      )}

      {activeView === "reports" && (
        <div className="mt-4 space-y-4">
          {!report ? (
            <p className="rounded-lg border border-dashed border-slate-800 p-5 text-xs text-slate-400">
              No report generated yet. Run{' '}
              <span className="font-mono text-slate-200">
                "Prepare this report using last month&apos;s data."
              </span>{' '}
              to populate November 2026 metrics.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    {report.period} Performance Summary
                  </h3>
                  <p className="text-xs text-slate-400">
                    {report.totalOrders} orders • ${report.grossRevenueUsd.toLocaleString()} gross
                    revenue • {report.paymentSuccessRatePct}% payment success
                  </p>
                </div>

                {exportReady && role !== "viewer" && (
                  <button
                    type="button"
                    onClick={handleDownloadReportJson}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export Report JSON</span>
                  </button>
                )}
              </div>

              <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 bg-slate-900 text-slate-300">
                    <tr>
                      <th className="px-3 py-2">Product ID</th>
                      <th className="px-3 py-2">Product</th>
                      <th className="px-3 py-2">Units</th>
                      <th className="px-3 py-2">Revenue (USD)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-200">
                    {report.rows.map((row) => (
                      <tr key={row.id}>
                        <td className="px-3 py-2 font-mono">{row.id}</td>
                        <td className="px-3 py-2">{row.name}</td>
                        <td className="px-3 py-2 font-mono">{row.units}</td>
                        <td className="px-3 py-2 font-mono">
                          ${row.revenueUsd.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
};