/** Display formatting (tr-TR, Europe/Istanbul). Safe for server and client. */

const TZ = "Europe/Istanbul";

const dateTimeFmt = new Intl.DateTimeFormat("tr-TR", {
  timeZone: TZ,
  day: "numeric",
  month: "short",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const dateFmt = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" });

const moneyFmt = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 2 });
const numberFmt = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

type DateInput = Date | string;
const toDate = (d: DateInput) => (typeof d === "string" ? new Date(d) : d);

export const formatDateTime = (d: DateInput) => dateTimeFmt.format(toDate(d));
export const formatDate = (d: DateInput) => dateFmt.format(toDate(d));
export const formatMoney = (n: number) => moneyFmt.format(n);
export const formatNumber = (n: number) => numberFmt.format(n);
export const formatVolume = (m3: number) => `${numberFmt.format(m3)} m³`;
export const formatWeight = (kg: number) => `${numberFmt.format(kg)} kg`;

export function formatDimensions(l: number | null, w: number | null, h: number | null): string | null {
  if (!l || !w || !h) return null;
  return `${l} × ${w} × ${h} cm`;
}

/** Today in Türkiye as YYYY-MM-DD (for <input type="date" min>). */
export function todayInTurkey(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

// ---------------------------------------------------------------------------
// "… kadar" phrases with the Turkish dative suffix: "20 Ara'ya", "16 Ara 18:00'e"
// ---------------------------------------------------------------------------

const dayMonthShortFmt = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, day: "numeric", month: "short" });
const timeFmt = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** Dative suffix for tr-TR short month names, as they are written ("Ara'ya", "Nis'e"). */
const MONTH_DATIVE: Record<string, string> = {
  Oca: "'ya",
  Şub: "'a",
  Mar: "'a",
  Nis: "'e",
  May: "'a",
  Haz: "'a",
  Tem: "'e",
  Ağu: "'ya",
  Eyl: "'e",
  Eki: "'ye",
  Kas: "'a",
  Ara: "'ya",
};

/** bir'e, iki'ye, üç'e, dört'e, beş'e, altı'ya, yedi'ye, sekiz'e, dokuz'a */
const UNIT_DATIVE = ["", "'e", "'ye", "'e", "'e", "'e", "'ya", "'ye", "'e", "'a"];
/** on'a, yirmi'ye, otuz'a, kırk'a, elli'ye */
const TEN_DATIVE = ["'a", "'a", "'ye", "'a", "'a", "'ye"];

/** Dative suffix of a number as read aloud (0 → "sıfır'a"). */
export function numberDativeSuffix(n: number): string {
  if (n === 0) return "'a";
  const unit = n % 10;
  return unit ? UNIT_DATIVE[unit] : TEN_DATIVE[Math.floor(n / 10) % 10];
}

/**
 * The "until" point of a phrase like "… kadar", with the dative suffix:
 *   formatUntil(d)               → "20 Ara'ya"
 *   formatUntil(d, { withTime }) → "16 Ara 18:00'e" (suffix follows the minutes, or the hour on the full hour)
 */
export function formatUntil(d: DateInput, options: { withTime?: boolean } = {}): string {
  const date = toDate(d);
  const parts = dayMonthShortFmt.formatToParts(date);
  const day = parts.find((p) => p.type === "day")?.value ?? "";
  const month = parts.find((p) => p.type === "month")?.value ?? "";
  if (!options.withTime) return `${day} ${month}${MONTH_DATIVE[month] ?? "'e"}`;
  const time = timeFmt.format(date);
  const [hour, minute] = time.split(":").map(Number);
  return `${day} ${month} ${time}${numberDativeSuffix(minute || hour)}`;
}

/** "16 Ara 18:00" */
export function formatShortDateTime(d: DateInput): string {
  return `${dayMonthShortFmt.format(toDate(d))} ${timeFmt.format(toDate(d))}`;
}
