import { z } from "zod";
import { TURKISH_CITIES } from "@/lib/constants/cities";
import { BODY_TYPES, CARGO_TYPES, DELAY_REASONS, LIMITS, RADAR_TYPES, type BodyType } from "@/lib/domain/types";

/**
 * Tüm dış girdilerin (API gövdesi, sorgu parametresi, form) Zod şemaları.
 * İstemci ve sunucu aynı şemaları kullanır; mesajlar son kullanıcıya gösterilir.
 */

const city = z.enum(TURKISH_CITIES, { error: "Geçerli bir il seçin." });
const id = z.string().trim().min(1, "Geçersiz kimlik.").max(64);
const bodyType = z.enum(BODY_TYPES, { error: "Geçerli bir kasa tipi seçin." });

const optionalText = (max: number) =>
  z.string().trim().max(max, `En fazla ${max} karakter olabilir.`).transform((v) => v || undefined).optional();

/** Boş metin "değer yok" demektir; sayıya (0'a) dönüştürülmesi engellenir. */
const blankToUndefined = (v: unknown) => (v === "" || v === null ? undefined : v);

const isTenth = (n: number) => Math.abs(n * 10 - Math.round(n * 10)) < 1e-9;

const tonnage = (label: string) =>
  z.preprocess(
    blankToUndefined,
    z.coerce
      .number({ error: `${label} sayı olarak girilmelidir.` })
      .min(LIMITS.tonnage.min, `${label} en az 1 ton olmalıdır.`)
      .max(LIMITS.tonnage.max, `${label} en fazla 40 ton olabilir.`)
      .refine(isTenth, `${label} en fazla 1 ondalık basamak içerebilir.`),
  );

const temperature = z.preprocess(
  blankToUndefined,
  z.coerce
    .number({ error: "Sıcaklık sayı olmalıdır." })
    .int("Sıcaklık tam sayı (°C) olmalıdır.")
    .min(LIMITS.temperatureC.min, "Sıcaklık en az −25 °C olabilir.")
    .max(LIMITS.temperatureC.max, "Sıcaklık en fazla +15 °C olabilir.")
    .optional(),
);

const dateTime = z.preprocess(blankToUndefined, z.coerce.date({ error: "Geçerli bir tarih girin." }));
const futureDate = dateTime.refine((d) => d.getTime() > Date.now(), "Tarih gelecekte olmalıdır.");

// --- Kimlik (FR-01) -------------------------------------------------------

export const loginSchema = z.object({
  email: z.email("Geçerli bir e-posta girin.").trim().toLowerCase(),
  password: z.string().min(1, "Parola gerekli.").max(LIMITS.password.max),
});

export const passwordSchema = z
  .string({ error: "Parola gerekli." })
  .min(LIMITS.password.min, "Parola en az 8 karakter olmalıdır.")
  .max(LIMITS.password.max, "Parola en fazla 128 karakter olabilir.")
  .regex(/\p{L}/u, "Parola en az 1 harf içermelidir.")
  .regex(/\d/, "Parola en az 1 rakam içermelidir.");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Ad en az 2 karakter olmalıdır.").max(100),
  email: z.email("Geçerli bir e-posta girin.").trim().toLowerCase(),
  password: passwordSchema,
  // A-07: yönetici kendini kaydedemez.
  role: z.enum(["CARRIER", "SHIPPER"], { error: "Rol seçin: Yük Sahibi veya Taşıyıcı." }),
});
export type RegisterInput = z.infer<typeof registerSchema>;

// --- Araç (FR-02) ---------------------------------------------------------

const PLATE_PATTERN = /^(0[1-9]|[1-7]\d|8[01]) ?([A-Z]{1,3}) ?(\d{2,5})$/;

export const plateSchema = z
  .string({ error: "Plaka gerekli." })
  .trim()
  .transform((v) => v.toUpperCase().replace(/\s+/g, " "))
  .pipe(z.string().regex(PLATE_PATTERN, "Geçerli bir plaka girin (ör. 32 ABC 123)."))
  .transform((v) => v.replace(PLATE_PATTERN, "$1 $2 $3"));

export const vehicleSchema = z
  .object({
    plate: plateSchema,
    bodyType,
    maxTonnage: tonnage("Azami tonaj"),
    coolingMinC: temperature,
    coolingMaxC: temperature,
    documentNo: z
      .string({ error: "SRC/K1 belge numarası gerekli." })
      .trim()
      .regex(/^[A-Za-z0-9]{5,20}$/, "SRC/K1 belge numarası 5–20 harf/rakam olmalıdır."),
  })
  .superRefine((v, ctx) => {
    if (v.bodyType !== "FRIGORIFIK") return;
    for (const key of ["coolingMinC", "coolingMaxC"] as const) {
      if (v[key] === undefined) {
        ctx.addIssue({ code: "custom", path: [key], message: "Frigorifik araçta soğutma aralığı zorunludur." });
      }
    }
    if (v.coolingMinC !== undefined && v.coolingMaxC !== undefined && v.coolingMinC > v.coolingMaxC) {
      ctx.addIssue({ code: "custom", path: ["coolingMinC"], message: "En düşük sıcaklık en yüksekten büyük olamaz." });
    }
  })
  // Soğutma aralığı yalnız frigorifik araçta anlamlıdır.
  .transform((v) => ({
    ...v,
    coolingMinC: v.bodyType === "FRIGORIFIK" ? (v.coolingMinC ?? null) : null,
    coolingMaxC: v.bodyType === "FRIGORIFIK" ? (v.coolingMaxC ?? null) : null,
  }));
export type VehicleInput = z.infer<typeof vehicleSchema>;

// --- Yük ilanı (FR-03) ----------------------------------------------------

/** Özel şartın zorunlu kıldığı kasa tipi */
function impliedBodyType(v: { requiresColdChain: boolean; requiresAdr: boolean }): BodyType | null {
  if (v.requiresColdChain) return "FRIGORIFIK";
  return v.requiresAdr ? "ADR" : null;
}

export const loadSchema = z
  .object({
    originCity: city,
    destinationCity: city,
    cargoType: z.enum(CARGO_TYPES, { error: "Yük türü seçin." }),
    weightTons: tonnage("Yük ağırlığı"),
    loadingAt: futureDate,
    requiredBodyType: z.preprocess(blankToUndefined, bodyType.optional()),
    requiresColdChain: z.boolean().default(false),
    requiredTempC: temperature,
    requiresAdr: z.boolean().default(false),
    notes: optionalText(500),
    draft: z.boolean().default(false),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (v.originCity === v.destinationCity) issue("destinationCity", "Varış ili çıkış ilinden farklı olmalıdır.");
    // A-05: tek kasa tipi iki şartı birden sağlayamaz.
    if (v.requiresColdChain && v.requiresAdr) issue("requiresAdr", "Soğuk zincir ve ADR şartı birlikte istenemez.");
    if (v.requiresColdChain && v.requiredTempC === undefined) issue("requiredTempC", "Soğuk zincir için sıcaklık girin.");
    const implied = impliedBodyType(v);
    if (implied && v.requiredBodyType && v.requiredBodyType !== implied) {
      issue("requiredBodyType", v.requiresColdChain ? "Soğuk zincir yalnızca Frigorifik kasa ile istenebilir." : "ADR şartı yalnızca ADR kasa ile istenebilir.");
    }
  })
  .transform((v) => ({
    ...v,
    requiredBodyType: v.requiredBodyType ?? impliedBodyType(v),
    requiredTempC: v.requiresColdChain ? (v.requiredTempC ?? null) : null,
    notes: v.notes ?? null,
  }));
export type LoadInput = z.infer<typeof loadSchema>;

// --- Boş araç ilanı (FR-04) -----------------------------------------------

export const vehicleListingSchema = z
  .object({
    vehicleId: z.string({ error: "Araç seçin." }).trim().min(1, "Araç seçin.").max(64),
    originCity: city,
    destinationCity: city,
    availableFrom: futureDate,
    availableTo: dateTime,
  })
  .superRefine((v, ctx) => {
    if (v.originCity === v.destinationCity) {
      ctx.addIssue({ code: "custom", path: ["destinationCity"], message: "Varış ili çıkış ilinden farklı olmalıdır." });
    }
    if (v.availableTo < v.availableFrom) {
      ctx.addIssue({ code: "custom", path: ["availableTo"], message: "Bitiş tarihi başlangıçtan önce olamaz." });
    }
  });
export type VehicleListingInput = z.infer<typeof vehicleListingSchema>;

// --- Filtreleme (FR-05) ---------------------------------------------------

const optionalFilter = <T extends z.ZodType>(schema: T) => z.preprocess(blankToUndefined, schema.optional());
const flag = z.preprocess(blankToUndefined, z.enum(["true", "on", "1"]).optional()).transform((v) => v !== undefined);
const calendarDay = optionalFilter(z.iso.date("Tarih YYYY-AA-GG biçiminde olmalıdır."));

export const listingFilterSchema = z
  .object({
    from: optionalFilter(city),
    to: optionalFilter(city),
    bodyType: optionalFilter(bodyType),
    coldChain: flag,
    adr: flag,
    minTon: optionalFilter(tonnage("En az tonaj")),
    maxTon: optionalFilter(tonnage("En çok tonaj")),
    dateFrom: calendarDay,
    dateTo: calendarDay,
    minRating: optionalFilter(
      z.coerce
        .number({ error: "Puan sayı olmalıdır." })
        .min(LIMITS.rating.min, "Minimum puan 1–5 arasında olmalıdır.")
        .max(LIMITS.rating.max, "Minimum puan 1–5 arasında olmalıdır."),
    ),
    page: optionalFilter(z.coerce.number().int().min(1).max(10_000)).transform((v) => v ?? 1),
  })
  .superRefine((v, ctx) => {
    if (v.minTon !== undefined && v.maxTon !== undefined && v.minTon > v.maxTon) {
      ctx.addIssue({ code: "custom", path: ["minTon"], message: "En az tonaj, en çok tonajdan büyük olamaz." });
    }
    if (v.dateFrom && v.dateTo && v.dateFrom > v.dateTo) {
      ctx.addIssue({ code: "custom", path: ["dateFrom"], message: "Başlangıç tarihi bitişten sonra olamaz." });
    }
  });
export type ListingFilter = z.infer<typeof listingFilterSchema>;

// --- Teklif / talep (FR-06) -----------------------------------------------

export const offerSchema = z.discriminatedUnion("direction", [
  z.object({ direction: z.literal("CARRIER_OFFER"), loadId: id, vehicleId: id }),
  z.object({ direction: z.literal("SHIPPER_REQUEST"), loadId: id, vehicleListingId: id }),
], { error: "Geçersiz teklif türü." });
export type OfferInput = z.infer<typeof offerSchema>;

export const offerActionSchema = z.enum(["accept", "reject", "withdraw"], { error: "Geçersiz teklif işlemi." });

// --- Sevkiyat (FR-09, FR-10, FR-11, FR-12) --------------------------------

export const deliverSchema = z.object({
  code: z.string({ error: "Teslim kodu gerekli." }).trim().regex(/^\d{6}$/, "Teslim kodu 6 rakamdan oluşmalıdır."),
});

export const cancelSchema = z.object({ reason: optionalText(300) });

export const locationSchema = z.object({
  lat: z.number({ error: "Enlem sayı olmalıdır." }).min(-90, "Enlem −90..90 arasında olmalıdır.").max(90, "Enlem −90..90 arasında olmalıdır."),
  lng: z.number({ error: "Boylam sayı olmalıdır." }).min(-180, "Boylam −180..180 arasında olmalıdır.").max(180, "Boylam −180..180 arasında olmalıdır."),
});

export const reviewSchema = z.object({
  rating: z
    .number({ error: "Puan seçin." })
    .int("Puan tam sayı olmalıdır.")
    .min(LIMITS.rating.min, "Puan 1–5 arasında olmalıdır.")
    .max(LIMITS.rating.max, "Puan 1–5 arasında olmalıdır."),
  comment: optionalText(LIMITS.commentLength),
});
export type ReviewInput = z.infer<typeof reviewSchema>;

export const delaySchema = z.object({
  reason: z.enum(DELAY_REASONS, { error: "Geçerli bir gecikme nedeni seçin." }),
  minutes: z
    .number({ error: "Gecikme süresi sayı olmalıdır." })
    .int("Gecikme süresi tam sayı (dk) olmalıdır.")
    .min(LIMITS.delayMinutes.min, "Gecikme süresi 15–1440 dk arasında olmalıdır.")
    .max(LIMITS.delayMinutes.max, "Gecikme süresi 15–1440 dk arasında olmalıdır."),
});
export type DelayInput = z.infer<typeof delaySchema>;

// --- Rota ve radar (FR-07, FR-08) -----------------------------------------

const place = z.union([city, locationSchema], { error: "Geçerli bir il veya koordinat girin." });
const BREAK_RANGE_MESSAGE = "Mola aralığı geçersiz: geçerli aralık 1,0–4,5 saat.";

export const breakIntervalSchema = z
  .number({ error: BREAK_RANGE_MESSAGE })
  .min(LIMITS.breakIntervalH.min, BREAK_RANGE_MESSAGE)
  .max(LIMITS.breakIntervalH.max, BREAK_RANGE_MESSAGE)
  .refine(isTenth, "Mola aralığı en fazla 1 ondalık basamak içerebilir.");

export const routeSchema = z
  .object({ origin: place, destination: place, breakIntervalH: breakIntervalSchema })
  .refine((v) => JSON.stringify(v.origin) !== JSON.stringify(v.destination), {
    path: ["destination"],
    message: "Varış noktası başlangıçtan farklı olmalıdır.",
  });
export type RouteInput = z.infer<typeof routeSchema>;

export const radarReportSchema = locationSchema.extend({
  type: z.enum(RADAR_TYPES, { error: "Bildirim türü seçin." }),
  description: optionalText(200),
});
export type RadarReportInput = z.infer<typeof radarReportSchema>;

// --- Yönetim --------------------------------------------------------------

const decision = z.enum(["VERIFIED", "REJECTED"], { error: "Karar VERIFIED veya REJECTED olmalıdır." });
export const verificationSchema = z.object({ status: decision });
export const adminUpdateUserSchema = z.object({ isActive: z.boolean() });
