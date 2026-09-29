import React, { useCallback } from 'react';
import {
  Wifi,
  Monitor,
  Cpu,
  Volume2,
  Gamepad2,
  Mouse,
  BarChart2,
  Network,
} from 'lucide-react';
import { AppSettings, MoonlightSettings } from '../../../types';

interface StreamingSectionProps {
  settings: AppSettings;
  updateSetting: (key: keyof AppSettings, val: any) => void;
}

// ─── Helper : curseur slider stylisé ──────────────────────────────────────────
interface SliderRowProps {
  label: string;
  sub?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}
const SliderRow: React.FC<SliderRowProps> = ({ label, sub, value, min, max, step = 1, unit = '', onChange }) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between">
      <div>
        <div className="text-xs font-black text-slate-800">{label}</div>
        {sub && <div className="text-[11px] text-slate-400">{sub}</div>}
      </div>
      <span className="text-xs font-mono font-bold text-purple-700 min-w-[56px] text-right">
        {value}{unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-purple-600"
    />
    <div className="flex justify-between text-[10px] text-slate-400 font-mono">
      <span>{min}{unit}</span>
      <span>{max}{unit}</span>
    </div>
  </div>
);

// ─── Helper : toggle simple ───────────────────────────────────────────────────
interface ToggleRowProps {
  label: string;
  sub?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  danger?: boolean;
}
const ToggleRow: React.FC<ToggleRowProps> = ({ label, sub, checked, onChange, danger }) => (
  <label
    className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer transition-colors ${
      danger
        ? 'border-rose-100 hover:bg-rose-50/20'
        : 'border-purple-100 hover:bg-purple-50/20'
    }`}
  >
    <div>
      <div className={`text-xs font-black ${danger ? 'text-rose-900' : 'text-slate-800'}`}>{label}</div>
      {sub && <div className="text-[11px] text-slate-400">{sub}</div>}
    </div>
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className={`w-4 h-4 rounded ${danger ? 'text-rose-500 focus:ring-rose-400' : 'text-purple-600 focus:ring-purple-400'}`}
    />
  </label>
);

// ─── Helper : select row ──────────────────────────────────────────────────────
interface SelectRowProps<T extends string> {
  label: string;
  sub?: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}
function SelectRow<T extends string>({ label, sub, value, options, onChange }: SelectRowProps<T>) {
  return (
    <div className="space-y-1">
      <div className="text-xs font-black text-slate-800">{label}</div>
      {sub && <div className="text-[11px] text-slate-400 mb-1">{sub}</div>}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="w-full text-xs p-2.5 rounded-xl border border-purple-100 bg-purple-50/20 font-semibold text-slate-700 cursor-pointer"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

// ─── Composant principal ──────────────────────────────────────────────────────
export const StreamingSection: React.FC<StreamingSectionProps> = ({ settings, updateSetting }) => {
  const s: MoonlightSettings = settings.streaming ?? {};

  const update = useCallback(
    <K extends keyof MoonlightSettings>(key: K, val: MoonlightSettings[K]) => {
      updateSetting('streaming', { ...s, [key]: val });
    },
    [s, updateSetting]
  );

  return (
    <div className="space-y-6">

      {/* ── 1. Hôte & Connexion ─────────────────────────────────────────────── */}
      <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Network className="w-4 h-4 text-purple-600" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">
            Hôte &amp; Connexion (Sunshine / GeForce Experience)
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-black text-slate-800">Adresse IP / Hostname de l'hôte</label>
            <p className="text-[11px] text-slate-400">PC qui exécute Sunshine ou GeForce Experience</p>
            <input
              type="text"
              placeholder="192.168.1.10 ou mon-pc.local"
              value={s.stream_host ?? ''}
              onChange={(e) => update('stream_host', e.target.value || undefined)}
              className="w-full text-xs font-mono p-2.5 rounded-xl border border-purple-100 bg-purple-50/20"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-black text-slate-800">Port TCP</label>
            <p className="text-[11px] text-slate-400">Défaut : 47984 (Moonlight standard)</p>
            <input
              type="number"
              min={1}
              max={65535}
              placeholder="47984"
              value={s.stream_port ?? ''}
              onChange={(e) => update('stream_port', e.target.value ? Number(e.target.value) : undefined)}
              className="w-full text-xs font-mono p-2.5 rounded-xl border border-purple-100 bg-purple-50/20"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <ToggleRow
            label="Reconnexion automatique"
            sub="Se reconnecte automatiquement en cas de perte de signal"
            checked={s.auto_reconnect ?? true}
            onChange={(v) => update('auto_reconnect', v)}
          />
          <ToggleRow
            label="Mode faible latence"
            sub="Réduit la latence au prix d'un bitrate légèrement moins stable"
            checked={s.low_latency_mode ?? false}
            onChange={(v) => update('low_latency_mode', v)}
          />
        </div>

        <div className="space-y-1.5">
          <SliderRow
            label="Seuil de perte de paquets"
            sub="Reconnexion forcée si la perte dépasse ce pourcentage"
            value={s.packet_loss_threshold ?? 5}
            min={0}
            max={20}
            step={1}
            unit="%"
            onChange={(v) => update('packet_loss_threshold', v)}
          />
        </div>
      </div>

      {/* ── 2. Vidéo ────────────────────────────────────────────────────────── */}
      <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Monitor className="w-4 h-4 text-purple-600" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">
            Vidéo — Résolution, Framerate &amp; Qualité
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SelectRow<MoonlightSettings['resolution'] & string>
            label="Résolution"
            sub="Résolution du flux vidéo reçu"
            value={s.resolution ?? '1080p'}
            options={[
              { value: '720p',   label: '720p  (1280×720) — Économique' },
              { value: '1080p',  label: '1080p (1920×1080) — Standard' },
              { value: '1440p',  label: '1440p (2560×1440) — QHD' },
              { value: '4k',     label: '4K    (3840×2160) — Ultra' },
              { value: 'custom', label: 'Personnalisée…' },
            ]}
            onChange={(v) => update('resolution', v)}
          />

          <SelectRow<string>
            label="Framerate (FPS)"
            sub="Images par seconde du flux"
            value={String(s.fps ?? 60)}
            options={[
              { value: '30',  label: '30 FPS — Économique bande passante' },
              { value: '60',  label: '60 FPS — Standard' },
              { value: '90',  label: '90 FPS — Haute fluidité' },
              { value: '120', label: '120 FPS — Ultra fluide' },
            ]}
            onChange={(v) => update('fps', Number(v) as 30 | 60 | 90 | 120)}
          />
        </div>

        {s.resolution === 'custom' && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-black text-slate-800">Largeur (px)</label>
              <input
                type="number"
                min={320}
                max={7680}
                placeholder="1920"
                value={s.custom_width ?? ''}
                onChange={(e) => update('custom_width', e.target.value ? Number(e.target.value) : undefined)}
                className="w-full text-xs font-mono p-2.5 rounded-xl border border-purple-100 bg-purple-50/20"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-black text-slate-800">Hauteur (px)</label>
              <input
                type="number"
                min={240}
                max={4320}
                placeholder="1080"
                value={s.custom_height ?? ''}
                onChange={(e) => update('custom_height', e.target.value ? Number(e.target.value) : undefined)}
                className="w-full text-xs font-mono p-2.5 rounded-xl border border-purple-100 bg-purple-50/20"
              />
            </div>
          </div>
        )}

        <SliderRow
          label="Bitrate"
          sub="Qualité de l'image — plus c'est élevé, plus c'est net (mais exige plus de bande passante)"
          value={s.bitrate_mbps ?? 20}
          min={1}
          max={150}
          step={1}
          unit=" Mbps"
          onChange={(v) => update('bitrate_mbps', v)}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SelectRow<NonNullable<MoonlightSettings['video_codec']>>
            label="Codec vidéo"
            sub="Format de compression du flux"
            value={s.video_codec ?? 'h264'}
            options={[
              { value: 'h264', label: 'H.264 — Compatible universellement' },
              { value: 'hevc', label: 'HEVC (H.265) — Meilleure qualité / compression' },
              { value: 'av1',  label: 'AV1 — Très efficace (GPU récent requis)' },
            ]}
            onChange={(v) => update('video_codec', v)}
          />

          <SelectRow<NonNullable<MoonlightSettings['display_mode']>>
            label="Mode d'affichage"
            sub="Comment le flux est rendu à l'écran"
            value={s.display_mode ?? 'fullscreen'}
            options={[
              { value: 'fullscreen', label: 'Plein écran' },
              { value: 'borderless', label: 'Fenêtré sans bordure' },
              { value: 'windowed',   label: 'Fenêtré' },
            ]}
            onChange={(v) => update('display_mode', v)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <ToggleRow
            label="Décodage matériel (GPU)"
            sub="Utilise le GPU pour décoder la vidéo — réduit la charge CPU"
            checked={s.hardware_decode ?? true}
            onChange={(v) => update('hardware_decode', v)}
          />
          <ToggleRow
            label="V-Sync"
            sub="Synchronise l'affichage avec le taux de rafraîchissement"
            checked={s.vsync ?? false}
            onChange={(v) => update('vsync', v)}
          />
          <ToggleRow
            label="HDR"
            sub="High Dynamic Range (requiert écran + hôte compatibles)"
            checked={s.hdr_enabled ?? false}
            onChange={(v) => update('hdr_enabled', v)}
          />
        </div>
      </div>

      {/* ── 3. Encodeur GPU (Hôte) ──────────────────────────────────────────── */}
      <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-purple-600" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">
            Encodeur GPU — Côté Hôte
          </h3>
        </div>
        <p className="text-[11px] text-slate-400">
          Défini ici à titre de référence. La sélection effective se fait dans Sunshine ou GeForce Experience sur le PC hôte.
        </p>

        <SelectRow<NonNullable<MoonlightSettings['gpu_encoder']>>
          label="Encodeur préféré (hôte)"
          sub="Technologie d'encodage matériel utilisée sur le serveur de streaming"
          value={s.gpu_encoder ?? 'auto'}
          options={[
            { value: 'auto',       label: 'Auto — Laisse Sunshine / GeForce choisir' },
            { value: 'nvenc',      label: 'NVIDIA NVENC (RTX / GTX)' },
            { value: 'amd_amf',    label: 'AMD AMF (Radeon RX)' },
            { value: 'intel_qsv',  label: 'Intel QuickSync Video (Arc / iGPU)' },
            { value: 'software',   label: 'Logiciel (CPU) — Compatibilité max, latence ↑' },
          ]}
          onChange={(v) => update('gpu_encoder', v)}
        />
      </div>

      {/* ── 4. Audio ────────────────────────────────────────────────────────── */}
      <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-purple-600" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">Audio</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SelectRow<NonNullable<MoonlightSettings['audio_channels']>>
            label="Canaux audio"
            sub="Configuration du flux audio reçu"
            value={s.audio_channels ?? 'stereo'}
            options={[
              { value: 'stereo', label: 'Stéréo (2.0)' },
              { value: '5.1',    label: 'Surround 5.1' },
              { value: '7.1',    label: 'Surround 7.1' },
            ]}
            onChange={(v) => update('audio_channels', v)}
          />
        </div>

        <ToggleRow
          label="Audio local sur l'hôte"
          sub="Jouer l'audio aussi sur le PC hôte (en plus de ici)"
          checked={s.local_audio_playback ?? false}
          onChange={(v) => update('local_audio_playback', v)}
        />
      </div>

      {/* ── 5. Contrôles (Manette & Souris) ─────────────────────────────────── */}
      <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Gamepad2 className="w-4 h-4 text-purple-600" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">
            Contrôles — Manette &amp; Souris
          </h3>
        </div>

        <SelectRow<NonNullable<MoonlightSettings['gamepad_mode']>>
          label="Mode manette"
          sub="Comment la saisie gamepad est transmise à l'hôte"
          value={s.gamepad_mode ?? 'xinput'}
          options={[
            { value: 'xinput',     label: 'XInput — Standard Xbox (recommandé)' },
            { value: 'local_only', label: "Locale uniquement — Pas de transmission à l'hôte" },
            { value: 'disabled',   label: 'Désactivé' },
          ]}
          onChange={(v) => update('gamepad_mode', v)}
        />

        <div className="flex items-center gap-2 mt-1">
          <Mouse className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-black text-slate-800">Souris</span>
        </div>
        <ToggleRow
          label="Capture du curseur"
          sub="Envoie les mouvements souris à l'hôte (désactiver pour laisser libre la souris locale)"
          checked={s.capture_mouse ?? true}
          onChange={(v) => update('capture_mouse', v)}
        />
      </div>

      {/* ── 6. Performance & Diagnostic ─────────────────────────────────────── */}
      <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <BarChart2 className="w-4 h-4 text-purple-600" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">
            Performances &amp; Diagnostics
          </h3>
        </div>

        <ToggleRow
          label="Overlay de statistiques (Perf Overlay)"
          sub="Affiche le bitrate, la latence et le framerate en superposition"
          checked={s.perf_overlay ?? false}
          onChange={(v) => update('perf_overlay', v)}
        />
      </div>

      {/* ── Info footer ──────────────────────────────────────────────────────── */}
      <div className="flex items-start gap-2 px-4 py-3 rounded-2xl border border-sky-100 bg-sky-50/40 text-[11px] text-sky-700">
        <Wifi className="w-4 h-4 shrink-0 mt-0.5 text-sky-500" />
        <div>
          <strong className="font-black">Streaming via Moonlight</strong> — Ces paramètres configurent le client
          Moonlight embarqué. L'hôte doit exécuter{' '}
          <strong>Sunshine</strong> (open source) ou{' '}
          <strong>GeForce Experience</strong> (NVIDIA).
          <br />
          Bande passante recommandée : ≥ 25 Mbps pour 1080p/60fps, ≥ 50 Mbps pour 4K.
        </div>
      </div>

    </div>
  );
};
