export const layouts = {
  plain: "Texte seul",
  tide: "Marée",
  fold: "Pliage",
  type: "Lettrine",
  margin: "Marge",
  manuscript: "Manuscrit",
} as const;
export type Layout = keyof typeof layouts;
export type Draft = {text: string; layout: Layout};
export const initialDraft: Draft = {text:"", layout:"plain"};
const format = "rescoe-poeme-v1";
export function exportDraft({text,layout}: Draft) {
  return JSON.stringify({format, text, layout}, null, 2);
}
export function readDraft(source:string):Draft {
  const d = JSON.parse(source);
  if (d?.format !== format || typeof d.text !== "string" || d.text.length>1000 ||
      !d.text.trim() || typeof d.layout !== "string" ||
      !Object.prototype.hasOwnProperty.call(layouts,d.layout)) throw Error("Invalid draft");
  return {text:d.text,layout:d.layout};
}
