import React from 'react';
import { Gamepad2, Plus, ScanSearch, Settings } from 'lucide-react';

interface BaseSimpleHeaderProps {
  gamepadConnected: boolean;
  gamepadName: string | null;
  onOpenAddGame?: () => void;
  onOpenScanner?: () => void;
  onOpenSettings: () => void;
}

export const BaseSimpleHeader: React.FC<BaseSimpleHeaderProps> = ({
  gamepadConnected,
  gamepadName,
  onOpenAddGame,
  onOpenScanner,
  onOpenSettings,
}) => (
  <header
    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
    className="h-14 shrink-0 border-b flex items-center justify-between px-6 gap-4"
  >
    <div className="flex items-center gap-3 min-w-0">
      <span
        style={{ backgroundColor: 'var(--accent-primary)' }}
        className="w-2.5 h-2.5 rounded-sm shrink-0"
      />
      <span className="font-bold tracking-[0.18em] text-sm uppercase shrink-0">Kaïro OS</span>
      {gamepadConnected && (
        <span
          title={gamepadName || 'Manette connectée'}
          className="text-[var(--text-muted)] flex items-center gap-1 text-xs truncate"
        >
          <Gamepad2 className="w-4 h-4" />
        </span>
      )}
    </div>
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onOpenAddGame}
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <Plus className="w-4 h-4" /> Ajouter
      </button>
      <button
        type="button"
        onClick={onOpenScanner}
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ScanSearch className="w-4 h-4" /> Scanner
      </button>
      <button
        type="button"
        onClick={onOpenSettings}
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
        className="p-1.5 rounded-md border text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        aria-label="Paramètres"
      >
        <Settings className="w-4 h-4" />
      </button>
    </div>
  </header>
);
