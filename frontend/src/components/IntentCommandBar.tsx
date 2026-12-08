import React, { useState } from "react";
import { AlertTriangle, Compass, Play, ShieldCheck } from "lucide-react";
import { useAppState } from "../store/appStateContext";
import { Role } from "../types/intent";

const PRESET_GOALS = [
  "I need to compare these three products.",
  "Find why this payment failed.",
  "Prepare this report using last month's data.",
  "compare",
];

export const IntentCommandBar: React.FC = () => {
  const {
    role,
    setRole,
    submitGoal,
    isExecuting,
    simulateFailure,
    setSimulateFailure,
    plan,
  } = useAppState();
  const [input, setInput] = useState("I need to compare these three products.");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitGoal(input);
  };

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
        <div className="flex items-center gap-2">
          <Compass className="h-5 w-5 text-indigo-400" />
          <h1 className="text-base font-semibold tracking-tight text-white">
            WebIntentOS — Express Your Objective
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-1.5 text-slate-300">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>Role:</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-slate-100 focus:border-indigo-500 focus:outline-none"
            >
              <option value="analyst">analyst (full workflow + export)</option>
              <option value="admin">admin (full access)</option>
              <option value="viewer">viewer (restricted export/diagnose)</option>
            </select>
          </label>

          <label className="flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-slate-200">
            <input
              type="checkbox"
              checked={simulateFailure}
              onChange={(e) => setSimulateFailure(e.target.checked)}
              className="accent-amber-500"
            />
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
            <span>Simulate Step Failure</span>
          </label>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:flex-row">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='e.g., "I need to compare these three products."'
          className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={isExecuting}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Play className="h-4 w-4" />
          <span>{isExecuting ? "Executing..." : "Plan & Execute"}</span>
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-400">Sample goals:</span>
        {PRESET_GOALS.map((sample) => (
          <button
            key={sample}
            type="button"
            disabled={isExecuting}
            onClick={() => {
              setInput(sample);
              submitGoal(sample);
            }}
            className="rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1 text-xs text-slate-300 transition hover:border-indigo-500/60 hover:text-white"
          >
            {sample}
          </button>
        ))}
      </div>

      {plan?.needsClarification && (
        <div className="mt-3 rounded-lg border border-amber-500/40 bg-amber-950/30 p-3 text-xs text-amber-200">
          <p className="font-medium">{plan.clarificationPrompt}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {plan.clarificationOptions?.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setInput(opt);
                  submitGoal(opt);
                }}
                className="rounded-md border border-amber-400/40 bg-amber-900/40 px-2.5 py-1 text-amber-100 hover:bg-amber-800/50"
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};