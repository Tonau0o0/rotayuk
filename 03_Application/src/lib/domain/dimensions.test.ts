import { describe, expect, it } from "vitest";
import { assertCargoFitsInBox, boxVolumeM3, cargoFitsInBox } from "./dimensions";

const box = { lengthCm: 720, widthCm: 240, heightCm: 235 };

describe("boxVolumeM3", () => {
  it("cm -> m³", () => expect(boxVolumeM3({ lengthCm: 1000, widthCm: 300, heightCm: 300 })).toBe(90));
  it("eksik ölçü -> null", () => expect(boxVolumeM3({ lengthCm: 100, widthCm: 100 })).toBeNull());
});

describe("cargoFitsInBox", () => {
  it("sığan yük", () => expect(cargoFitsInBox({ lengthCm: 200, widthCm: 100, heightCm: 150 }, box)).toBe(true));
  it("sınır değer (tam kasa ölçüsü) sığar", () => expect(cargoFitsInBox(box, box)).toBe(true));
  it("1 cm uzun yük sığmaz", () =>
    expect(cargoFitsInBox({ lengthCm: 721, widthCm: 100, heightCm: 100 }, box)).toBe(false));
  it("yüksek yük sığmaz", () =>
    expect(cargoFitsInBox({ lengthCm: 100, widthCm: 100, heightCm: 236 }, box)).toBe(false));
  it("zeminde döndürülünce sığan yük", () =>
    expect(cargoFitsInBox({ lengthCm: 230, widthCm: 700, heightCm: 100 }, box)).toBe(true));
  it("ölçü bilinmiyorsa kontrol atlanır", () => {
    expect(cargoFitsInBox({}, box)).toBe(true);
    expect(cargoFitsInBox({ lengthCm: 5000, widthCm: 1, heightCm: 1 }, {})).toBe(true);
  });
  it("assert hata kodu", () =>
    expect(() => assertCargoFitsInBox({ lengthCm: 800, widthCm: 300, heightCm: 100 }, box)).toThrowError(
      expect.objectContaining({ code: "CARGO_DIMENSIONS_EXCEED" }),
    ));
});
