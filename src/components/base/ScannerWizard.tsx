import React, { useEffect, useState } from 'react';
import { open } from '@tauri-apps/plugin-dialog';
import { FolderOpen, X } from 'lucide-react';
import { getAllGames, getCategories, previewRomsDirectory, scanRomsDirectory, setGameCategories } from '../../api';
import { ScanPreviewItem } from '../../api/scanner';
import { Category, ScanStats } from '../../types';

interface ScannerWizardProps {
  onClose: () => void;
  onComplete: () => Promise<void>;
}

export const ScannerWizard: React.FC<ScannerWizardProps> = ({ onClose, onComplete }) => {
  const [folder, setFolder] = useState('');
  const [preview, setPreview] = useState<ScanPreviewItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState('');
  const [stats, setStats] = useState<ScanStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void getCategories().then(setCategories).catch(() => undefined);
  }, []);

  const chooseFolder = async () => {
    const picked = await open({ directory: true, multiple: false });
    if (!picked || Array.isArray(picked)) return;
    setFolder(picked);
    setStats(null);
    setError(null);
    try {
      setPreview(await previewRomsDirectory(picked));
    } catch (err) {
      setError(String(err));
    }
  };

  const startScan = async () => {
    if (!folder) return;
    setLoading(true);
    setError(null);
    try {
      const result = await scanRomsDirectory(folder);
      if (categoryId) {
        const newNames = new Set(preview.filter((p) => !p.already_imported).map((p) => p.file_name));
        const games = await getAllGames();
        for (const game of games) {
          if (newNames.has(game.file_name)) await setGameCategories(game.id, [categoryId]);
        }
      }
      setStats(result);
      await onComplete();
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  const pending = preview.filter((p) => !p.already_imported).length;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-6">
      <div
        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
        className="w-full max-w-2xl border rounded-xl p-6 flex flex-col gap-4 max-h-[90vh]"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">Scanner un dossier</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="text-[var(--text-muted)] hover:text-[var(--text-primary)]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-2">
          <input
            readOnly
            value={folder}
            placeholder="Choisissez un dossier de ROMs"
            className="flex-1 px-3 py-2 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
          />
          <button
            type="button"
            onClick={() => void chooseFolder()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-xs"
          >
            <FolderOpen className="w-4 h-4" /> Parcourir
          </button>
        </div>

        {preview.length > 0 && (
          <>
            <p className="text-xs text-[var(--text-muted)]">
              {preview.length} fichiers détectés · {pending} nouveaux · {preview.length - pending} déjà importés
            </p>
            <div className="flex-1 min-h-0 overflow-y-auto border border-[var(--border-color)] rounded-md">
              {preview.map((item) => (
                <div key={item.file_name} className="flex items-center justify-between gap-3 px-3 py-2 text-xs border-b border-[var(--border-color)] last:border-0">
                  <span className="truncate text-[var(--text-primary)]">{item.title}</span>
                  <span className="text-[var(--text-muted)] shrink-0">{item.system_id}</span>
                  {item.already_imported && (
                    <span className="text-[var(--color-success)] shrink-0">Déjà importé</span>
                  )}
                </div>
              ))}
            </div>
            <label className="flex flex-col gap-1 text-xs text-[var(--text-secondary)]">
              Assigner les nouveaux jeux à une catégorie (optionnel)
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="px-3 py-2 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
              >
                <option value="">Aucune</option>
                {categories.filter((c) => c.visible && !c.parent_id).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
          </>
        )}

        {stats && (
          <p className="text-xs text-[var(--color-success)]">
            Import terminé : {stats.games_added} ajoutés, {stats.games_updated} mis à jour, {stats.games_skipped} ignorés.
          </p>
        )}
        {error && <p className="text-xs text-[var(--color-danger)]" role="alert">{error}</p>}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-md border border-[var(--border-color)] text-sm">
            Fermer
          </button>
          <button
            type="button"
            onClick={() => void startScan()}
            disabled={!folder || loading}
            style={{ backgroundColor: 'var(--accent-primary)' }}
            className="px-4 py-2 rounded-md text-sm font-semibold text-white disabled:opacity-50"
          >
            {loading ? 'Import…' : 'Importer'}
          </button>
        </div>
      </div>
    </div>
  );
};
