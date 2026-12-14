import { useRef, useState } from "react";
import { Download, Upload, Trash2, Sun, Moon, Laptop, FileSpreadsheet, FileText } from "lucide-react";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog.jsx";
import { exportWorkbook, exportCSV, monthExportFilename, downloadJSON } from "../../lib/export.js";
import { serializeBackup, parseBackup } from "../../lib/storage.js";
import { monthDates, MONTH_NAMES, todayISO } from "../../lib/dates.js";
import "./More.css";

export function More({ days, data, restoreBackup, clearAll, theme, flash }) {
  const [clearOpen, setClearOpen] = useState(false);
  const [restoreFile, setRestoreFile] = useState(null);
  const fileInputRef = useRef(null);

  const now = new Date();
  const thisMonthDates = monthDates(now.getFullYear(), now.getMonth()).filter((d) => d <= todayISO());

  const handleExportXlsx = () => {
    const ok = exportWorkbook(days, thisMonthDates, monthExportFilename(now.getFullYear(), now.getMonth()));
    flash(ok ? "Excel file downloaded" : "No data to export yet");
  };

  const handleExportCsv = () => {
    const ok = exportCSV(days, thisMonthDates, `PocketTracker_${MONTH_NAMES[now.getMonth()]}_${now.getFullYear()}.csv`);
    flash(ok ? "CSV downloaded" : "No data to export yet");
  };

  const handleBackup = () => {
    const text = serializeBackup(data);
    downloadJSON(text, `PocketTracker_Backup_${todayISO()}.json`);
    flash("Backup downloaded");
  };

  const onFilePicked = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoreFile(file);
    e.target.value = "";
  };

  const confirmRestore = async () => {
    if (!restoreFile) return;
    try {
      const text = await restoreFile.text();
      const parsed = parseBackup(text);
      restoreBackup(parsed);
      flash("Backup restored");
    } catch (err) {
      flash(err.message || "Couldn't restore this file");
    }
    setRestoreFile(null);
  };

  return (
    <div className="more-page">
      <section className="pt-card more-section">
        <div className="more-section-title">Export</div>
        <div className="more-row-list">
          <button className="more-row" onClick={handleExportXlsx}>
            <FileSpreadsheet size={18} className="more-row-icon" />
            <span>
              <span className="more-row-label">Export this month (.xlsx)</span>
              <span className="more-row-sub">Summary, expenses, and category sheets</span>
            </span>
          </button>
          <button className="more-row" onClick={handleExportCsv}>
            <FileText size={18} className="more-row-icon" />
            <span>
              <span className="more-row-label">Export this month (.csv)</span>
              <span className="more-row-sub">Plain expense list</span>
            </span>
          </button>
        </div>
      </section>

      <section className="pt-card more-section">
        <div className="more-section-title">Backup &amp; restore</div>
        <div className="more-row-list">
          <button className="more-row" onClick={handleBackup}>
            <Download size={18} className="more-row-icon" />
            <span>
              <span className="more-row-label">Export backup (.json)</span>
              <span className="more-row-sub">All your data, for safekeeping</span>
            </span>
          </button>
          <button className="more-row" onClick={() => fileInputRef.current?.click()}>
            <Upload size={18} className="more-row-icon" />
            <span>
              <span className="more-row-label">Import backup</span>
              <span className="more-row-sub">Replaces the data currently on this device</span>
            </span>
          </button>
          <input ref={fileInputRef} type="file" accept="application/json" hidden onChange={onFilePicked} />
        </div>
      </section>

      <section className="pt-card more-section">
        <div className="more-section-title">Appearance</div>
        <div className="theme-toggle-group" role="radiogroup" aria-label="Theme">
          {[
            { id: "light", label: "Light", icon: Sun },
            { id: "dark", label: "Dark", icon: Moon },
            { id: "system", label: "System", icon: Laptop },
          ].map((t) => {
            const Icon = t.icon;
            const active = theme.preference === t.id;
            return (
              <button
                key={t.id}
                role="radio"
                aria-checked={active}
                className={`theme-toggle-btn ${active ? "theme-toggle-btn--active" : ""}`}
                onClick={() => theme.setThemePreference(t.id)}
              >
                <Icon size={16} /> {t.label}
              </button>
            );
          })}
        </div>
      </section>

      <section className="pt-card more-section more-section--danger">
        <div className="more-section-title">Data safety</div>
        <button className="more-row more-row--danger" onClick={() => setClearOpen(true)}>
          <Trash2 size={18} className="more-row-icon" />
          <span>
            <span className="more-row-label">Clear all data</span>
            <span className="more-row-sub">Permanently delete every record from this device</span>
          </span>
        </button>
      </section>

      <p className="more-footnote">All data stays on this device. No account, no cloud sync, no ads.</p>

      <ConfirmDialog
        open={clearOpen}
        title="Delete everything?"
        message="This will permanently delete all pocket-money and expense records from this device."
        confirmLabel="Delete Everything"
        onCancel={() => setClearOpen(false)}
        onConfirm={() => { clearAll(); setClearOpen(false); flash("All data cleared"); }}
      />

      <ConfirmDialog
        open={!!restoreFile}
        title="Replace current data?"
        message="Importing this backup will overwrite all data currently stored on this device."
        confirmLabel="Import & Replace"
        danger
        onCancel={() => setRestoreFile(null)}
        onConfirm={confirmRestore}
      />
    </div>
  );
}
