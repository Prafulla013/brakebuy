import { useEffect, useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { useApp } from '../store/app';
import { saveFile } from '../lib/download';
import { todayLocal } from '../lib/format';
import { askForPersistence, isPersisted, storageWorks } from '../lib/storage';

export default function Settings() {
  const name = useApp((s) => s.name) ?? '';
  const base = useApp((s) => s.baseCurrency);
  const rename = useApp((s) => s.rename);
  const exportData = useApp((s) => s.exportData);
  const importData = useApp((s) => s.importData);
  const resetAll = useApp((s) => s.resetAll);
  const [newName, setNewName] = useState(name);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    isPersisted().then(setPersisted);
  }, []);

  const keepData = async () => {
    await askForPersistence();
    setPersisted(await isPersisted());
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!window.confirm('Importing replaces everything currently saved in this browser. Continue?')) return;
    const err = importData(await file.text());
    setMessage(err ? { text: err, bad: true } : { text: 'Backup restored.', bad: false });
  };

  return (
    <div className="space-y-6">
      <div className="pt-2">
        <h1 className="text-3xl font-extrabold">Settings</h1>
        <p className="mt-1 text-ink/70">Your data lives only in this browser on this device.</p>
      </div>

      <section className="card space-y-3">
        <h2 className="text-lg font-bold">Profile</h2>
        <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); rename(newName); }}>
          <div className="min-w-[12rem] flex-1">
            <label className="label" htmlFor="s-name">Name</label>
            <input id="s-name" className="input" required value={newName} onChange={(e) => setNewName(e.target.value)} />
          </div>
          <button className="btn-ink" disabled={!newName.trim() || newName.trim() === name}>Save name</button>
        </form>
        <p className="text-sm text-ink/60">Base currency: {base}. It is fixed because every saved total is stored in it.</p>
      </section>

      <section className="card space-y-3">
        <h2 className="text-lg font-bold">Keep my data safe</h2>
        {!storageWorks() && <p className="text-sm text-alarm" role="alert">This browser is blocking storage. Nothing you enter will be kept after you close the tab.</p>}
        <p className="text-sm text-ink/70">
          Data is saved automatically on every change. Browsers can still delete site data when you clear it yourself, use private windows, or run very low on disk space. A backup file is the only way to be sure.
        </p>
        <p className="text-sm">
          Protected from automatic cleanup: <span className="font-semibold">{persisted === null ? 'checking' : persisted ? 'yes' : 'not yet'}</span>
          {persisted === false && <button className="btn-ghost ml-3 !py-1.5 text-xs" onClick={keepData}>Ask the browser to keep it</button>}
        </p>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={() => saveFile(`brakebuy-backup-${todayLocal()}.json`, exportData(), 'application/json')}>
            <Download size={16} /> Download backup
          </button>
          <button className="btn-ghost" onClick={() => fileInput.current?.click()}><Upload size={16} /> Restore from backup</button>
          <input ref={fileInput} type="file" accept="application/json,.json" className="hidden" onChange={onFile} />
        </div>
        {message && <p className={`text-sm ${message.bad ? 'text-alarm' : 'font-semibold text-saved'}`} role="status">{message.text}</p>}
      </section>

      <section className="card space-y-3">
        <h2 className="text-lg font-bold">Start over</h2>
        <div className="flex flex-wrap gap-2">
          <button className="btn-danger" onClick={() => window.confirm('Delete everything saved in this browser? This cannot be undone.') && resetAll()}>Delete all my data</button>
        </div>
      </section>
    </div>
  );
}
