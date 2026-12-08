import React from "react";
import { AuditTrailDrawer } from "./components/AuditTrailDrawer";
import { IntentCommandBar } from "./components/IntentCommandBar";
import { WorkflowExecutionPanel } from "./components/WorkflowExecutionPanel";
import { WorkspaceCanvas } from "./components/WorkspaceCanvas";
import { AppStateProvider } from "./store/appStateContext";

export const App: React.FC = () => {
  return (
    <AppStateProvider>
      <div className="min-h-screen bg-slate-950 text-slate-100">
        <div className="mx-auto max-w-7xl space-y-4 px-4 py-6">
          <IntentCommandBar />

          <div className="grid gap-4 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-4">
              <WorkflowExecutionPanel />
              <AuditTrailDrawer />
            </div>

            <div className="lg:col-span-8">
              <WorkspaceCanvas />
            </div>
          </div>
        </div>
      </div>
    </AppStateProvider>
  );
};

export default App;