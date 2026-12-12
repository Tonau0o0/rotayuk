/** Görüntüleme biçimleri (tr-TR, Europe/Istanbul). Sunucu ve istemcide güvenli. */
const TZ = "Europe/Istanbul";

const dateTimeFmt = new Intl.DateTimeFormat("tr-TR", {
  timeZone: TZ, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
});
const dateFmt = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, hour: "2-digit", minute: "2-digit", second: "2-digit" });
const numberFmt = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

type DateInput = Date | string;
const toDate = (d: DateInput) => (typeof d === "string" ? new Date(d) : d);

export const formatDateTime = (d: DateInput) => dateTimeFmt.format(toDate(d));
export const formatDate = (d: DateInput) => dateFmt.format(toDate(d));
export const formatTime = (d: DateInput) => timeFmt.format(toDate(d));
export const formatNumber = (n: number) => numberFmt.format(n);
export const formatTons = (t: number) => `${numberFmt.format(t)} ton`;
export const formatKm = (km: number) => `${numberFmt.format(km)} km`;

export function formatMinutes(total: number): string {
  const rounded = Math.round(total);
  const hours = Math.floor(rounded / 60);
  const minutes = rounded % 60;
  if (hours === 0) return `${minutes} dk`;
  return minutes === 0 ? `${hours} sa` : `${hours} sa ${minutes} dk`;
}

/** Bir anı `<input type="datetime-local">` değeri olarak (Türkiye saati, YYYY-AA-GGTSS:DD) verir. */
export function toLocalInput(d: DateInput): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: TZ, dateStyle: "short", timeStyle: "short" }).format(toDate(d)).replace(" ", "T");
}

/** Türkiye 2016'dan beri kalıcı olarak UTC+3'tür; yerel girdiyi ISO'ya çevirir. */
export const localInputToIso = (value: string): string => (value ? `${value}:00+03:00` : "");
