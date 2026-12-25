// Merkt sich pro Gerät, bei welchem Schritt eine Routine unterbrochen wurde.
// Nur lokal (localStorage): Schrittnummer und Detailgrad, keine Inhalte.
import type { Grade, Step } from "@/lib/workflows";

const PREFIX = "clartag.run.";
/** Danach gilt eine angefangene Routine als vorbei. */
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

export type RunProgress = { idx: number; grade: Grade };
type Stored = RunProgress & { sig: string; at: number };

/** Kurzer Fingerabdruck der Schritte: Wurde die Routine geändert, passt er nicht mehr. */
function signature(steps: Step[]): string {
  let h = 5381;
  for (const ch of steps.map((s) => s.text).join("\n")) h = ((h * 33) ^ ch.codePointAt(0)!) >>> 0;
  return `${steps.length}-${h.toString(36)}`;
}

export function runKey(userId: string | undefined, memberId: string | undefined, workflowId: string) {
  return `${PREFIX}${userId ?? "-"}.${memberId ?? "-"}.${workflowId}`;
}

export function saveRun(key: string, progress: RunProgress, steps: Step[]) {
  try {
    const value: Stored = { ...progress, sig: signature(steps), at: Date.now() };
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Speicher voll oder gesperrt: Routine läuft normal weiter */
  }
}

export function clearRun(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* noop */
  }
}

/** Liefert den gemerkten Schritt oder null, wenn nichts Passendes da ist. */
export function loadRun(key: string, stepsByGrade: Record<Grade, Step[]>): RunProgress | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<Stored>;
    const steps = v.grade ? stepsByGrade[v.grade] : undefined;
    const valid =
      !!steps &&
      Number.isInteger(v.idx) &&
      v.idx! > 0 &&
      v.idx! < steps.length &&
      v.sig === signature(steps) &&
      typeof v.at === "number" &&
      Date.now() - v.at < MAX_AGE_MS;
    if (valid) return { idx: v.idx!, grade: v.grade! };
    window.localStorage.removeItem(key);
  } catch {
    /* unlesbar: wie nicht vorhanden */
  }
  return null;
}
