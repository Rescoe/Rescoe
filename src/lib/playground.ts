const bytes = (text: string) => new TextEncoder().encode(text);
async function digest(data: Uint8Array) {
  const hash = await crypto.subtle.digest("SHA-256", new Uint8Array(data));
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("");
}
export async function verifyPackage(text: string) {
  if (text.length > 1510000 || bytes(text).length > 1510000) throw Error("Paquet trop grand.");
  const envelope = JSON.parse(text);
  const { work, sha256 } = envelope;
  if (Object.keys(envelope).length !== 2 || !work || Object.keys(work).length !== 15 || work.version !== "rescoe.playground/1" || work.consent !== true || work.editions !== 1 ||
      work.runtimeVersion !== 1 || work.engineEncoding !== "gzip+base64" ||
      work.dependency !== "p5.js 1.11.13 — Processing Foundation et contributeurs — LGPL-2.1" ||
      !["title","code","credits","license","preview","seed","params","engine","runtime"].every(k => typeof work[k] === "string" && work[k].trim()) ||
      !/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(work.preview) ||
      bytes(work.seed).length > 64 || bytes(work.params).length > 2048 || work.code.length > 100000 ||
      await digest(bytes(JSON.stringify(work))) !== sha256) throw Error("Format, droits ou empreinte invalides.");
  const params = JSON.parse(work.params);
  if (!params || typeof params !== "object" || Array.isArray(params)) throw Error("Paramètres invalides.");
  const decode = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  if (await digest(decode(work.engine)) !== "9fa5811c521d0d72a0cac1053ad228e21116e529bf744e9397303b7128efb87e" ||
      await digest(decode(work.runtime)) !== "5ca9df49dcbe2e743220d2c5a0cbb9dcd64e6454f81b8dc0e6b91b47f8122c70")
    throw Error("Version de moteur inconnue.");
  return {work, sha256};
}
