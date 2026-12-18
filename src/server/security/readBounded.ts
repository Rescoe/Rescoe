/** Count decoded bytes even if a gateway omits Content-Length or compresses the response. */
export async function readBounded(response: Response, limit: number): Promise<Buffer> {
  const reader = response.body?.getReader();
  if (!reader) throw Error("Réponse vide");
  const parts: Buffer[] = [];
  let size = 0;
  try {
    if (Number(response.headers.get("content-length")) > limit) throw RangeError("Contenu trop volumineux");
    while (true) {
      const { done, value } = await reader.read();
      if (done) return Buffer.concat(parts, size);
      size += value.byteLength;
      if (size > limit) throw RangeError("Contenu trop volumineux");
      parts.push(Buffer.from(value));
    }
  } catch (error) {
    await reader.cancel().catch(() => undefined);
    throw error;
  } finally {
    reader.releaseLock();
  }
}
