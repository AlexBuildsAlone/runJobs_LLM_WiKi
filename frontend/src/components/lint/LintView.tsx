import { useState } from "react";
import { AlertTriangle, AlertCircle, Info, Play } from "lucide-react";
import { api } from "../../lib/api";
import { useWikiStore } from "../../stores/wiki-store";
import { useAppStore } from "../../stores/app-store";
import { cn } from "../../lib/utils";
import type { LintReport } from "../../types";

const severityConfig = {
  error: {
    icon: AlertCircle,
    color: "text-red-500",
    bg: "bg-red-100 dark:bg-red-900/30",
    label: "Errors",
  },
  warning: {
    icon: AlertTriangle,
    color: "text-amber-500",
    bg: "bg-amber-100 dark:bg-amber-900/30",
    label: "Warnings",
  },
  info: {
    icon: Info,
    color: "text-blue-500",
    bg: "bg-blue-100 dark:bg-blue-900/30",
    label: "Info",
  },
};

export function LintView() {
  const [report, setReport] = useState<LintReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fetchPage = useWikiStore((s) => s.fetchPage);
  const setView = useAppStore((s) => s.setView);

  const handleRunLint = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.lint();
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lint failed");
    } finally {
      setLoading(false);
    }
  };

  const severityCounts = report
    ? {
        error: report.issues.filter((i) => i.severity === "error").length,
        warning: report.issues.filter((i) => i.severity === "warning").length,
        info: report.issues.filter((i) => i.severity === "info").length,
      }
    : null;

  return (
    <div className="max-w-4xl mx-auto p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Lint Report</h1>
        <button
          onClick={handleRunLint}
          disabled={loading}
          className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors",
            loading
              ? "bg-tertiary text-muted"
              : "bg-accent text-white hover:bg-[var(--accent-hover)]",
          )}
        >
          <Play size={14} />
          {loading ? "Running..." : "Run Lint"}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {report && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-4 gap-3">
            <div className="rounded-lg border border-primary p-4 text-center">
              <div className="text-2xl font-bold">{report.totalPages}</div>
              <div className="text-xs text-muted">Total Pages</div>
            </div>
            {(["error", "warning", "info"] as const).map((sev) => {
              const config = severityConfig[sev];
              const Icon = config.icon;
              return (
                <div
                  key={sev}
                  className={cn(
                    "rounded-lg border border-primary p-4 text-center",
                    config.bg,
                  )}
                >
                  <div className="flex items-center justify-center gap-1.5">
                    <Icon size={16} className={config.color} />
                    <span className="text-2xl font-bold">
                      {severityCounts?.[sev] || 0}
                    </span>
                  </div>
                  <div className="text-xs text-muted">{config.label}</div>
                </div>
              );
            })}
          </div>

          {/* Issues List */}
          {report.issues.length === 0 ? (
            <div className="text-center py-8 text-muted">
              No issues found. Your wiki is clean!
            </div>
          ) : (
            <div className="space-y-2">
              {report.issues.map((issue, i) => {
                const config = severityConfig[issue.severity];
                const Icon = config.icon;
                return (
                  <div
                    key={i}
                    className="flex items-start gap-3 px-4 py-3 rounded-lg border border-primary"
                  >
                    <Icon size={16} className={cn("mt-0.5 shrink-0", config.color)} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs px-1.5 py-0.5 rounded bg-tertiary text-muted">
                          {issue.type}
                        </span>
                        <span className="text-xs text-muted capitalize">
                          {issue.severity}
                        </span>
                      </div>
                      <p className="text-sm mt-1">{issue.message}</p>
                      {issue.slug && (
                        <button
                          onClick={() => {
                            fetchPage(issue.slug!);
                            setView("wiki");
                          }}
                          className="text-xs text-accent hover:underline mt-1"
                        >
                          {issue.slug}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {!report && !loading && (
        <div className="text-center py-16 text-muted">
          <AlertTriangle size={40} className="mx-auto mb-3 opacity-30" />
          <p>Click "Run Lint" to check your knowledge base for issues.</p>
        </div>
      )}
    </div>
  );
}
