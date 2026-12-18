import { expect, it } from "vitest";
import { readBounded } from "../../src/server/security/readBounded";

it("counts bytes across chunks and cancels an oversized stream", async () => {
  let cancelled = false;
  const body = new ReadableStream({
    start(c) { c.enqueue(Uint8Array.of(1,2)); c.enqueue(Uint8Array.of(3)); },
    cancel() { cancelled = true; }
  });
  await expect(readBounded(new Response(body), 2)).rejects.toThrow(RangeError);
  expect(cancelled).toBe(true);
});
it("accepts exactly the limit and rejects an excessive declared size", async () => {
  expect((await readBounded(new Response("é"), 2)).toString()).toBe("é");
  await expect(readBounded(new Response("x", {headers: {"content-length":"123"}}), 2)).rejects.toThrow(RangeError);
});
