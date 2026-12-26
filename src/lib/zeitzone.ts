// Zeitrechnung in Schweizer Ortszeit, unabhängig von der Zeitzone des Servers.
// Vercel läuft in UTC: `new Date().setHours(7)` ergäbe dort 07:00 UTC und damit
// 08:00 (Winter) oder 09:00 (Sommer) in der Schweiz.
const ZONE = "Europe/Zurich";

const TEILE = new Intl.DateTimeFormat("en-GB", {
  timeZone: ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function teile(d: Date) {
  const t: Record<string, string> = {};
  for (const p of TEILE.formatToParts(d)) t[p.type] = p.value;
  return t;
}

/** Abstand der Schweizer Zeit zu UTC in Millisekunden. */
function versatz(d: Date): number {
  const t = teile(d);
  return (
    Date.UTC(+t.year, +t.month - 1, +t.day, +t.hour, +t.minute, +t.second) -
    Math.floor(d.getTime() / 1000) * 1000
  );
}

/** Schweizer Kalendertag eines Zeitpunkts als JJJJ-MM-TT. */
export function zuercherTag(d: Date): string {
  const t = teile(d);
  return `${t.year}-${t.month}-${t.day}`;
}

/** Schweizer Ortszeit im iCal-Format JJJJMMTTThhmmss. */
export function zuercherIcal(d: Date): string {
  const t = teile(d);
  return `${t.year}${t.month}${t.day}T${t.hour}${t.minute}${t.second}`;
}

/** Zeitpunkt für «tag um hh:mm Uhr» in der Schweiz. */
export function zuercherZeit(tag: string, hh: number, mm: number): Date {
  const [y, m, d] = tag.split("-").map(Number);
  const wand = Date.UTC(y, m - 1, d, hh, mm);
  const ungefaehr = wand - versatz(new Date(wand));
  return new Date(wand - versatz(new Date(ungefaehr)));
}

export function tagPlus(tag: string, tage: number): string {
  const d = new Date(`${tag}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + tage);
  return d.toISOString().slice(0, 10);
}

/** Wochentag, 0 = Montag bis 6 = Sonntag. */
export function wochentag(tag: string): number {
  return (new Date(`${tag}T00:00:00Z`).getUTCDay() + 6) % 7;
}
