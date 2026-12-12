import { z } from "zod";
import { TURKISH_CITIES } from "@/lib/constants/cities";
import { TRIP_PROGRESS_STATUSES } from "@/lib/domain/booking-status";
import { CARGO_TYPES, PRICE_TYPES, VEHICLE_BLOCK_REASONS, VEHICLE_TYPES } from "@/lib/domain/types";

/**
 * Zod schemas for every external input (API bodies, query strings, forms).
 * Error messages are Turkish because they are surfaced to end users.
 */

const city = z.enum(TURKISH_CITIES, { error: "Geçerli bir il seçin." });
const id = z.string().trim().min(1, "Geçersiz kimlik.").max(64);
/** Optional free text; blank strings become undefined. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `En fazla ${max} karakter olabilir.`)
    .transform((v) => (v ? v : undefined))
    .optional();

/** Free text that may be cleared: blank strings become null. */
const nullableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `En fazla ${max} karakter olabilir.`)
    .transform((v) => (v ? v : null));

const volumeM3 = z.coerce
  .number({ error: "Hacim sayı olmalıdır." })
  .positive("Hacim sıfırdan büyük olmalıdır.")
  .max(200, "Hacim en fazla 200 m³ olabilir.")
  .multipleOf(0.01, "Hacim en fazla 2 ondalık basamak içerebilir.");

const weightKg = z.coerce
  .number({ error: "Ağırlık sayı olmalıdır." })
  .int("Ağırlık tam sayı (kg) olmalıdır.")
  .positive("Ağırlık sıfırdan büyük olmalıdır.")
  .max(60000, "Ağırlık en fazla 60.000 kg olabilir.");

const dimensionCm = z.coerce.number().int().positive().max(2000).optional();

const money = z.coerce
  .number({ error: "Fiyat sayı olmalıdır." })
  .nonnegative("Fiyat negatif olamaz.")
  .max(10_000_000)
  .multipleOf(0.01, "Fiyat en fazla 2 ondalık basamak içerebilir.");

const dateTime = z.coerce.date({ error: "Geçerli bir tarih girin." });

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export const loginSchema = z.object({
  email: z.email("Geçerli bir e-posta girin.").trim().toLowerCase(),
  password: z.string().min(1, "Şifre gerekli.").max(128),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Ad en az 2 karakter olmalıdır.").max(100),
  email: z.email("Geçerli bir e-posta girin.").trim().toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s]{10,16}$/, "Geçerli bir telefon numarası girin.")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  password: z.string().min(8, "Şifre en az 8 karakter olmalıdır.").max(128),
  role: z.enum(["CARRIER", "SHIPPER"], { error: "Rol seçin: Taşıyıcı ya da Yük Sahibi." }),
});

// ---------------------------------------------------------------------------
// Vehicles
// ---------------------------------------------------------------------------

export const createVehicleSchema = z
  .object({
  plate: z
    .string()
    .trim()
    .toUpperCase()
    .transform((v) => v.replace(/\s+/g, " "))
    .pipe(z.string().regex(/^\d{2} ?[A-Z]{1,3} ?\d{2,5}$/, "Geçerli bir plaka girin (örn. 34 ABC 123).")),
  type: z.enum(VEHICLE_TYPES, { error: "Araç tipi seçin." }),
  totalVolumeM3: volumeM3,
  maxWeightKg: weightKg,
  lengthCm: dimensionCm,
  widthCm: dimensionCm,
  heightCm: dimensionCm,
  })
  .refine(
    (v) => {
      if (!v.lengthCm || !v.widthCm || !v.heightCm) return true;
      const boxM3 = (v.lengthCm * v.widthCm * v.heightCm) / 1_000_000;
      return v.totalVolumeM3 <= boxM3 + 0.01;
    },
    { message: "Toplam hacim, kasa ölçülerinden hesaplanan hacmi aşamaz.", path: ["totalVolumeM3"] },
  );

/** "Kullanım dışı işaretle": [startAt, endAt) */
export const createVehicleBlockSchema = z
  .object({
    startAt: dateTime,
    endAt: dateTime,
    reason: z.enum(VEHICLE_BLOCK_REASONS, { error: "Sebep seçin." }),
    note: optionalText(300),
  })
  .refine((v) => v.endAt > v.startAt, {
    message: "Bitiş tarihi başlangıçtan sonra olmalıdır.",
    path: ["endAt"],
  });

/** Only supported change: "Erken bitir" (end is pulled back to now). */
export const updateVehicleBlockSchema = z.object({
  action: z.literal("END_NOW", { error: "Geçersiz işlem." }),
});

// ---------------------------------------------------------------------------
// Carrier profile
// ---------------------------------------------------------------------------

/** Full replacement of the editable public profile fields; blank clears a field. */
export const updateCarrierProfileSchema = z.object({
  name: z.string().trim().min(2, "Ad en az 2 karakter olmalıdır.").max(100),
  companyName: nullableText(100),
  city: z.union([city, z.literal("")]).transform((v) => (v ? v : null)),
  bio: nullableText(500),
});

// ---------------------------------------------------------------------------
// Listings
// ---------------------------------------------------------------------------

export const createListingSchema = z
  .object({
    vehicleId: id,
    originCity: city,
    destinationCity: city,
    stops: z.array(city).max(5, "En fazla 5 ara durak eklenebilir.").default([]),
    departureAt: dateTime,
    arrivalAt: dateTime,
    emptyVolumeM3: volumeM3,
    emptyWeightKg: weightKg,
    priceType: z.enum(PRICE_TYPES, { error: "Fiyat tipi seçin." }),
    price: money,
    acceptedCargoTypes: z.array(z.enum(CARGO_TYPES)).default([]),
    notes: optionalText(500),
  })
  .refine((v) => v.originCity !== v.destinationCity, {
    message: "Çıkış ve varış şehri aynı olamaz.",
    path: ["destinationCity"],
  })
  .refine((v) => v.arrivalAt >= v.departureAt, {
    message: "Varış tarihi kalkış tarihinden önce olamaz.",
    path: ["arrivalAt"],
  })
  .refine((v) => !v.stops.includes(v.originCity) && !v.stops.includes(v.destinationCity), {
    message: "Ara duraklar çıkış ya da varış şehri olamaz.",
    path: ["stops"],
  });

export const updateListingSchema = z
  .object({
    status: z.enum(["CANCELLED", "COMPLETED"]).optional(),
    price: money.optional(),
    notes: optionalText(500),
  })
  .refine((v) => v.status !== undefined || v.price !== undefined || v.notes !== undefined, {
    message: "Güncellenecek bir alan gönderin.",
  });

/** Lenient: invalid filters are dropped instead of failing the search page. */
export const listingSearchSchema = z.object({
  from: city.optional().catch(undefined),
  to: city.optional().catch(undefined),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .catch(undefined),
  minVolume: z.coerce.number().positive().max(200).optional().catch(undefined),
  minWeight: z.coerce.number().int().positive().max(60000).optional().catch(undefined),
  cargoType: z.enum(CARGO_TYPES).optional().catch(undefined),
});
export type ListingSearchInput = z.infer<typeof listingSearchSchema>;

// ---------------------------------------------------------------------------
// Bookings
// ---------------------------------------------------------------------------

export const createBookingSchema = z.object({
  listingId: id,
  volumeM3,
  weightKg,
  cargoType: z.enum(CARGO_TYPES, { error: "Yük tipi seçin." }),
  isFragile: z.boolean().default(false),
  lengthCm: dimensionCm,
  widthCm: dimensionCm,
  heightCm: dimensionCm,
  description: optionalText(1000),
  offeredPrice: money.optional(),
});

export const rejectBookingSchema = z.object({
  reason: optionalText(300),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(TRIP_PROGRESS_STATUSES, { error: "Geçersiz durum." }),
});

export const bookingListQuerySchema = z.object({
  listingId: id.optional().catch(undefined),
  status: z
    .enum(["PENDING", "APPROVED", "REJECTED", "CANCELLED", "LOADED", "IN_TRANSIT", "DELIVERED"])
    .optional()
    .catch(undefined),
});

// ---------------------------------------------------------------------------
// Reviews / admin
// ---------------------------------------------------------------------------

export const createReviewSchema = z.object({
  bookingId: id,
  rating: z.coerce.number().int().min(1, "Puan 1-5 arası olmalıdır.").max(5, "Puan 1-5 arası olmalıdır."),
  comment: optionalText(500),
});

export const adminUpdateUserSchema = z.object({
  isActive: z.boolean(),
});

export type CreateVehicleInput = z.infer<typeof createVehicleSchema>;
export type CreateVehicleBlockInput = z.infer<typeof createVehicleBlockSchema>;
export type UpdateCarrierProfileInput = z.infer<typeof updateCarrierProfileSchema>;
export type CreateListingInput = z.infer<typeof createListingSchema>;
export type UpdateListingInput = z.infer<typeof updateListingSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
