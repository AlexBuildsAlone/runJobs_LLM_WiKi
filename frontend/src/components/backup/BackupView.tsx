import { useState } from "react";
import { Download, Upload, FileDown } from "lucide-react";
import { api } from "../../lib/api";
import { cn } from "../../lib/utils";

export function BackupView() {
  const [restoring, setRestoring] = useState(false);
  const [restoreResult, setRestoreResult] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [exportingObsidian, setExportingObsidian] = useState(false);

  const handleDownloadBackup = async () => {
    setDownloading(true);
    try {
      await api.downloadBackup();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Download failed");
    } finally {
      setDownloading(false);
    }
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoring(true);
    setRestoreResult(null);
    try {
      const result = await api.uploadRestore(file);
      setRestoreResult(result.message || "Restore completed successfully.");
    } catch (err) {
      setRestoreResult(
        `Error: ${err instanceof Error ? err.message : "Restore failed"}`,
      );
    } finally {
      setRestoring(false);
      e.target.value = "";
    }
  };

  const handleExportObsidian = async () => {
    setExportingObsidian(true);
    try {
      await api.exportObsidian();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Export failed");
    } finally {
      setExportingObsidian(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-8 space-y-6">
      <h1 className="text-xl font-bold">Backup & Restore</h1>

      <div className="grid gap-4 md:grid-cols-3">
        {/* Full Backup */}
        <div className="rounded-lg border border-primary p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Download size={18} className="text-accent" />
            <h2 className="font-semibold">Full Backup</h2>
          </div>
          <p className="text-sm text-secondary">
            Download a complete backup of all wiki pages, metadata, and
            configuration.
          </p>
          <button
            onClick={handleDownloadBackup}
            disabled={downloading}
            className={cn(
              "w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors",
              downloading
                ? "bg-tertiary text-muted"
                : "bg-accent text-white hover:bg-[var(--accent-hover)]",
            )}
          >
            <Download size={14} />
            {downloading ? "Downloading..." : "Download Backup"}
          </button>
        </div>

        {/* Restore */}
        <div className="rounded-lg border border-primary p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Upload size={18} className="text-accent" />
            <h2 className="font-semibold">Import Restore</h2>
          </div>
          <p className="text-sm text-secondary">
            Upload a backup file to restore the wiki to a previous state.
          </p>
          <label
            className={cn(
              "w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm cursor-pointer transition-colors",
              restoring
                ? "bg-tertiary text-muted"
                : "bg-accent text-white hover:bg-[var(--accent-hover)]",
            )}
          >
            <Upload size={14} />
            {restoring ? "Restoring..." : "Choose Backup File"}
            <input
              type="file"
              accept=".zip"
              onChange={handleRestore}
              disabled={restoring}
              className="hidden"
            />
          </label>
          {restoreResult && (
            <p className="text-xs text-secondary">{restoreResult}</p>
          )}
        </div>

        {/* Obsidian Export */}
        <div className="rounded-lg border border-primary p-5 space-y-3">
          <div className="flex items-center gap-2">
            <FileDown size={18} className="text-accent" />
            <h2 className="font-semibold">Obsidian Export</h2>
          </div>
          <p className="text-sm text-secondary">
            Export all pages as Obsidian-compatible markdown files with
            wikilinks.
          </p>
          <button
            onClick={handleExportObsidian}
            disabled={exportingObsidian}
            className={cn(
              "w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors",
              exportingObsidian
                ? "bg-tertiary text-muted"
                : "bg-accent text-white hover:bg-[var(--accent-hover)]",
            )}
          >
            <FileDown size={14} />
            {exportingObsidian ? "Exporting..." : "Export for Obsidian"}
          </button>
        </div>
      </div>
    </div>
  );
}
