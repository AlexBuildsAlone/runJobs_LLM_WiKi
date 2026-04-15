import { useEffect, useState } from "react";
import { Sun, Moon, Monitor } from "lucide-react";
import { useAppStore } from "../../stores/app-store";
import { api } from "../../lib/api";
import { cn } from "../../lib/utils";
import type { StatsData } from "../../types";

const themeOptions = [
  { value: "light" as const, icon: Sun, label: "Light" },
  { value: "dark" as const, icon: Moon, label: "Dark" },
  { value: "system" as const, icon: Monitor, label: "System" },
];

export function SettingsView() {
  const { theme, setTheme } = useAppStore();
  const [stats, setStats] = useState<StatsData | null>(null);

  useEffect(() => {
    api.getStats().then(setStats).catch(() => {});
  }, []);

  return (
    <div className="max-w-2xl mx-auto p-8 space-y-8">
      <h1 className="text-xl font-bold">Settings</h1>

      {/* Theme */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-secondary">Appearance</h2>
        <div className="flex gap-2">
          {themeOptions.map(({ value, icon: Icon, label }) => (
            <button
              key={value}
              onClick={() => setTheme(value)}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm transition-colors",
                theme === value
                  ? "border-accent bg-accent-light text-accent"
                  : "border-primary hover:bg-tertiary text-secondary",
              )}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Language */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-secondary">Language</h2>
        <select className="px-3 py-2 rounded-lg border border-primary bg-primary text-sm focus:outline-none focus:border-accent">
          <option value="en">English</option>
          <option value="zh">Chinese</option>
        </select>
      </section>

      {/* Stats */}
      {stats && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-secondary">
            Wiki Statistics
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-primary p-4">
              <div className="text-2xl font-bold">{stats.totalPages}</div>
              <div className="text-xs text-muted">Total Pages</div>
            </div>
            <div className="rounded-lg border border-primary p-4">
              <div className="text-2xl font-bold">{stats.totalLinks}</div>
              <div className="text-xs text-muted">Total Links</div>
            </div>
            <div className="rounded-lg border border-primary p-4">
              <div className="text-2xl font-bold">{stats.totalSources}</div>
              <div className="text-xs text-muted">Sources</div>
            </div>
            <div className="rounded-lg border border-primary p-4">
              <div className="text-2xl font-bold">
                {stats.lastUpdated
                  ? new Date(stats.lastUpdated).toLocaleDateString()
                  : "-"}
              </div>
              <div className="text-xs text-muted">Last Updated</div>
            </div>
          </div>

          {/* By type breakdown */}
          <div className="rounded-lg border border-primary p-4">
            <h3 className="text-xs font-semibold text-muted mb-2">
              Pages by Type
            </h3>
            <div className="space-y-1.5">
              {Object.entries(stats.byType).map(([type, count]) => (
                <div key={type} className="flex items-center justify-between text-sm">
                  <span className="capitalize text-secondary">{type}</span>
                  <span className="font-medium">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
