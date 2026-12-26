import { tagPlus, wochentag, zuercherZeit } from "./zeitzone";

export type RecurrenceType = "once" | "daily" | "weekly" | "custom";

export type Recurrence = {
  id: string;
  workflow_id: string | null;
  workflow_key: string | null;
  recurrence_type: RecurrenceType;
  recurrence_days: number[];
  recurrence_time: string;
  recurrence_start: string;
  recurrence_end: string | null;
  created_at: string;
};

export function generateDates(
  rec: Pick<Recurrence, "recurrence_type" | "recurrence_days" | "recurrence_time" | "recurrence_start" | "recurrence_end">,
  weeks: number,
): Date[] {
  // Gerechnet wird in Schweizer Zeit, denn diese Funktion läuft auf dem Server (UTC).
  const [hh, mm] = rec.recurrence_time.split(":").map(Number);
  const jetzt = new Date();
  const dates: Date[] = [];

  if (rec.recurrence_type === "once") {
    const d = zuercherZeit(rec.recurrence_start, hh, mm);
    if (d >= jetzt) dates.push(d);
    return dates;
  }

  for (let i = 0; i < weeks * 7; i++) {
    const tag = tagPlus(rec.recurrence_start, i);
    if (rec.recurrence_end && tag > rec.recurrence_end) break;
    if (rec.recurrence_type !== "daily" && !rec.recurrence_days.includes(wochentag(tag))) continue;
    const d = zuercherZeit(tag, hh, mm);
    if (d >= jetzt) dates.push(d);
  }

  return dates;
}

function parseLocalDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function todayDateStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const DAY_LABELS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"] as const;

export function formatRecurrenceSummary(
  rec: Pick<Recurrence, "recurrence_type" | "recurrence_days" | "recurrence_time" | "recurrence_start" | "recurrence_end">,
  workflowName: string,
): string {
  const time = rec.recurrence_time.slice(0, 5);
  const start = formatDateDE(rec.recurrence_start);

  if (rec.recurrence_type === "once") {
    return `${workflowName} · ${start} · ${time}`;
  }

  let freq = "";
  if (rec.recurrence_type === "daily") {
    freq = "Täglich";
  } else {
    const days = [...rec.recurrence_days].sort().map((d) => DAY_LABELS[d]).join(", ");
    freq = days || "Keine Tage";
  }

  const end = rec.recurrence_end ? ` · bis ${formatDateDE(rec.recurrence_end)}` : "";
  return `${workflowName} · ${freq} · ${time} · ab ${start}${end}`;
}

function formatDateDE(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}
