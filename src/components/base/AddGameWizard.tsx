import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { open } from '@tauri-apps/plugin-dialog';
import { X } from 'lucide-react';
import {
  addManualGame,
  createCategory,
  getCategories,
  getGameDetails,
  setGameCategories,
  updateGameConfig,
} from '../../api';
import { Category, Emulator, System } from '../../types';
import { addGameSchema, AddGameValues } from './addGameSchema';

interface AddGameWizardProps {
  systems: System[];
  emulators: Emulator[];
  onClose: () => void;
  onComplete: () => Promise<void>;
}

export const AddGameWizard: React.FC<AddGameWizardProps> = ({
  systems,
  emulators,
  onClose,
  onComplete,
}) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } =
    useForm<AddGameValues>({
      resolver: zodResolver(addGameSchema),
      defaultValues: {
        title: '',
        launchKind: 'rom',
        filePath: '',
        systemId: systems[0]?.id || 'snes',
        categoryId: '',
        tags: '',
        imagePath: '',
        emulatorId: '',
        args: '',
      },
    });

  const launchKind = watch('launchKind');
  const filePath = watch('filePath');
  const title = watch('title');

  useEffect(() => {
    void getCategories().then(setCategories).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (filePath && !title) {
      const name = filePath.split(/[\\/]/).pop()?.replace(/\.[^.]+$/, '') || '';
      setValue('title', name.replace(/[_-]+/g, ' ').trim());
    }
  }, [filePath, title, setValue]);

  const pickFile = async (kind: 'rom' | 'exe' | 'image') => {
    const picked = await open({
      multiple: false,
      filters:
        kind === 'image'
          ? [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'] }]
          : kind === 'exe'
            ? [{ name: 'Exécutables', extensions: ['exe', 'lnk', 'bat', 'cmd'] }]
            : undefined,
    });
    if (!picked || Array.isArray(picked)) return;
    const field = kind === 'image' ? 'imagePath' : 'filePath';
    setValue(field, picked, { shouldValidate: true, shouldDirty: true });
  };

  const onSubmit = async (values: AddGameValues) => {
    setError(null);
    try {
      const isExe = values.launchKind === 'exe';
      const game = await addManualGame({
        filePath: values.filePath,
        systemId: isExe ? 'windows' : values.systemId,
        title: values.title,
        coverUrl: values.imagePath || undefined,
      });
      const [, config] = await getGameDetails(game.id);
      if (config) {
        await updateGameConfig({
          ...config,
          emulator_id_override: isExe ? 'native' : values.emulatorId || undefined,
          custom_cli_args: isExe ? values.args || undefined : undefined,
        });
      }
      const ids = values.categoryId ? [values.categoryId] : [];
      for (const raw of (values.tags || '').split(',')) {
        const name = raw.trim();
        if (!name) continue;
        const existing = categories.find((c) => c.name.toLowerCase() === name.toLowerCase());
        ids.push(existing ? existing.id : (await createCategory({ name, kind: 'custom' })).id);
      }
      if (ids.length > 0) await setGameCategories(game.id, ids);
      await onComplete();
      onClose();
    } catch (err) {
      setError(String(err));
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-6">
      <form
        onSubmit={handleSubmit(onSubmit)}
        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
        className="w-full max-w-xl border rounded-xl p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">Ajouter un jeu</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="text-[var(--text-muted)] hover:text-[var(--text-primary)]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-2">
          {(['rom', 'exe'] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() => setValue('launchKind', kind)}
              style={{
                backgroundColor: launchKind === kind ? 'var(--accent-primary)' : 'var(--bg-card)',
                borderColor: 'var(--border-color)',
              }}
              className="flex-1 py-2 rounded-md border text-sm font-semibold text-white"
            >
              {kind === 'rom' ? 'ROM' : 'EXE / PC'}
            </button>
          ))}
        </div>

        <label className="flex flex-col gap-1 text-xs text-[var(--text-secondary)]">
          Nom du jeu
          <input {...register('title')} className="px-3 py-2 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
          {errors.title && <span className="text-[var(--color-danger)]">{errors.title.message}</span>}
        </label>

        <div className="flex flex-col gap-1 text-xs text-[var(--text-secondary)]">
          Fichier {launchKind === 'exe' ? 'EXE' : 'ROM'}
          <div className="flex gap-2">
            <input {...register('filePath')} className="flex-1 px-3 py-2 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
            <button type="button" onClick={() => void pickFile(launchKind)} className="px-3 py-2 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-xs">
              Parcourir
            </button>
          </div>
          {errors.filePath && <span className="text-[var(--color-danger)]">{errors.filePath.message}</span>}
        </div>

        {launchKind === 'rom' ? (
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-xs text-[var(--text-secondary)]">
              Système
              <select {...register('systemId')} className="px-3 py-2 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                {systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs text-[var(--text-secondary)]">
              Émulateur (auto si vide)
              <select {...register('emulatorId')} className="px-3 py-2 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                <option value="">Automatique</option>
                {emulators.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </label>
          </div>
        ) : (
          <label className="flex flex-col gap-1 text-xs text-[var(--text-secondary)]">
            Arguments (optionnel)
            <input {...register('args')} placeholder="--fullscreen -windowed" className="px-3 py-2 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
          </label>
        )}

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-xs text-[var(--text-secondary)]">
            Catégorie principale
            <select {...register('categoryId')} className="px-3 py-2 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
              <option value="">Aucune</option>
              {categories.filter((c) => c.visible && !c.parent_id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-[var(--text-secondary)]">
            Tags (séparés par virgule)
            <input {...register('tags')} placeholder="Action, Coup de cœur" className="px-3 py-2 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
          </label>
        </div>

        <div className="flex flex-col gap-1 text-xs text-[var(--text-secondary)]">
          Image (optionnel)
          <div className="flex gap-2">
            <input {...register('imagePath')} className="flex-1 px-3 py-2 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
            <button type="button" onClick={() => void pickFile('image')} className="px-3 py-2 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-xs">
              Choisir
            </button>
          </div>
        </div>

        {error && <p className="text-xs text-[var(--color-danger)]" role="alert">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-md border border-[var(--border-color)] text-sm">
            Annuler
          </button>
          <button type="submit" disabled={isSubmitting} style={{ backgroundColor: 'var(--accent-primary)' }} className="px-4 py-2 rounded-md text-sm font-semibold text-white disabled:opacity-50">
            {isSubmitting ? 'Ajout…' : 'Ajouter'}
          </button>
        </div>
      </form>
    </div>
  );
};
