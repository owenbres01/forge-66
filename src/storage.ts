import { migrateState } from "./logic";
import type { AppState, MediaLibrary } from "./types";

const STATE_KEY = "forge66-state-v1";
const DRAFT_KEY = "forge66-workout-draft";
const MOBILITY_DRAFT_KEY = "forge66-mobility-draft";

export function loadState(): AppState | null {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return migrateState(parsed);
  } catch {
    return null;
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // The backup export still works if the browser refuses the write.
  }
}

export function clearState(): void {
  localStorage.removeItem(STATE_KEY);
  localStorage.removeItem(DRAFT_KEY);
  localStorage.removeItem(MOBILITY_DRAFT_KEY);
}

export function loadDraft<T>(): T | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function saveDraft(draft: unknown): void {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

export function clearDraft(): void {
  localStorage.removeItem(DRAFT_KEY);
}

export function loadMobilityDraft<T>(): T | null {
  try {
    const raw = localStorage.getItem(MOBILITY_DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function saveMobilityDraft(draft: unknown): void {
  localStorage.setItem(MOBILITY_DRAFT_KEY, JSON.stringify(draft));
}

export function clearMobilityDraft(): void {
  localStorage.removeItem(MOBILITY_DRAFT_KEY);
}

export interface BackupFile {
  kind: "forge66-backup";
  exportedAt: string;
  state: AppState;
  media: MediaLibrary;
}

export function makeBackup(state: AppState, media: MediaLibrary): BackupFile {
  return { kind: "forge66-backup", exportedAt: new Date().toISOString(), state, media };
}

export function readBackup(value: unknown): { state: AppState; media?: MediaLibrary } | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Partial<BackupFile> & { version?: number };
  if (record.kind === "forge66-backup") {
    const state = migrateState(record.state);
    return state ? { state, media: record.media } : null;
  }
  const state = migrateState(value);
  return state ? { state } : null;
}
