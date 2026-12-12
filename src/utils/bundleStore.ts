import { SEED_BUNDLES } from '../data/arenaSeed';
import { SessionTelemetryBundle } from '../types/session';

const BUNDLES_STORAGE_KEY = 'tntl_final_boss_bundles_v1';
const CONSENT_STORAGE_KEY = 'tntl_final_boss_consent_v1';
const IDB_NAME = 'tntl_final_boss_media_db';
const IDB_STORE = 'videos';

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveVideoBlob(videoKey: string, blob: Blob): Promise<void> {
  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(blob, videoKey);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function getVideoBlob(videoKey: string): Promise<Blob | null> {
  if (!videoKey.startsWith('idb://')) return null;
  const db = await openMediaDb();
  const result = await new Promise<Blob | null>((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(videoKey);
    req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return result;
}

export async function deleteVideoBlob(videoKey: string): Promise<void> {
  if (!videoKey.startsWith('idb://')) return;
  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(videoKey);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export function loadAllBundles(): SessionTelemetryBundle[] {
  try {
    const raw = localStorage.getItem(BUNDLES_STORAGE_KEY);
    const userBundles: SessionTelemetryBundle[] = raw ? JSON.parse(raw) : [];
    const seen = new Set(userBundles.map((b) => b.id));
    const merged = [...userBundles, ...SEED_BUNDLES.filter((s) => !seen.has(s.id))];
    return merged.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch {
    return SEED_BUNDLES;
  }
}

export function loadUserBundles(): SessionTelemetryBundle[] {
  try {
    const raw = localStorage.getItem(BUNDLES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SessionTelemetryBundle[]) : [];
  } catch {
    return [];
  }
}

export async function saveSessionBundle(
  bundle: SessionTelemetryBundle,
  videoBlob?: Blob
): Promise<void> {
  if (videoBlob && bundle.videoPath.startsWith('idb://')) {
    await saveVideoBlob(bundle.videoPath, videoBlob);
  }
  const existing = loadUserBundles().filter((b) => b.id !== bundle.id);
  localStorage.setItem(BUNDLES_STORAGE_KEY, JSON.stringify([bundle, ...existing]));
}

export async function deleteSessionBundle(bundleId: string): Promise<void> {
  const existing = loadUserBundles();
  const target = existing.find((b) => b.id === bundleId);
  if (target) {
    await deleteVideoBlob(target.videoPath);
  }
  const next = existing.filter((b) => b.id !== bundleId);
  localStorage.setItem(BUNDLES_STORAGE_KEY, JSON.stringify(next));
}

export async function wipeAllLocalSessionData(): Promise<void> {
  localStorage.removeItem(BUNDLES_STORAGE_KEY);
  localStorage.removeItem(CONSENT_STORAGE_KEY);
  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export function hasConsentForMode(mode: 'live-record' | 'beta-upload'): boolean {
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    return Boolean(parsed[mode]);
  } catch {
    return false;
  }
}

export function recordConsentForMode(mode: 'live-record' | 'beta-upload'): void {
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    parsed[mode] = true;
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore storage errors
  }
}

export function exportBundleAsJson(bundle: SessionTelemetryBundle): void {
  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${bundle.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-telemetry-bundle.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportHudOverlayCueSheet(bundle: SessionTelemetryBundle): void {
  const overlay = {
    format: 'TNTL-SmartSpectra-HUD-Overlay-v1',
    title: bundle.title,
    source: bundle.source,
    isBeta: Boolean(bundle.isBeta),
    durationSec: bundle.durationSec,
    summary: {
      finalComposure: bundle.finalComposure,
      peakPulseBpm: bundle.peakPulseBpm,
      avgBreathingRate: bundle.avgBreathingRate,
    },
    markers: bundle.spikes,
    keyframes: bundle.samples.map((s) => ({
      t: s.timeSec,
      composure: s.composure,
      bpm: s.pulseBpm,
      breath: s.breathingRate,
      expr: s.expressionScore,
    })),
  };
  const blob = new Blob([JSON.stringify(overlay, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${bundle.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-hud-overlay.json`;
  a.click();
  URL.revokeObjectURL(url);
}
