/** NFR-05: harici servisler 5 sn içinde yanıt vermezse istek iptal edilir. */
export const EXTERNAL_TIMEOUT_MS = 5_000;

/** Zaman aşımı, ağ hatası ve 2xx dışı yanıtların hepsinde hata fırlatır. */
export async function fetchExternalJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(EXTERNAL_TIMEOUT_MS),
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Harici servis HTTP ${response.status} döndürdü`);
  return response.json();
}
