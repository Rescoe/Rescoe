import { exportDraft, readDraft, type Layout } from "@/lib/poemDraft";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { PoemPrint } from "@/components/containers/home/PoemPrint";

describe("Poème composé", () => {
  it.each([
    ["La mer a laissé\nsur la table de la nuit\nun cercle de sel","tide"],
    ["Une aile de papier\ntraverse le jour","fold"],
    ["Autre matin","type"],
    ["Le long de la route on aperçoit enfin les premières maisons","margin"],
    ["Un\nDeux\nTrois\nQuatre\nCinq\nSix","manuscript"],
  ])("conserve le texte sur la planche et en lecture intégrale (%s)", (text, layout) => {
    for (const full of [true,false]) {
      const result = renderToStaticMarkup(<PoemPrint text={text} layout={layout as Layout} full={full}/>);
      expect(result).toContain('data-layout="'+layout+'"');
      expect(result).toContain('data-full="'+full+'"');
      expect(result).toContain(text);
    }
  });
  it("ne déduit aucune illustration du vocabulaire du poète",()=>{
    const result=renderToStaticMarkup(<PoemPrint text="aile nuit sel papier"/>);
    expect(result).toContain('data-layout="plain"');
    expect(result).not.toContain("<svg");
    expect(result).not.toContain("RESCOE");
  });
  it("conserve espaces et accents dans le brouillon",()=>{
    const verse={layout:"fold" as const,text:"  Écrire\n\nà la main  "};
    expect(readDraft(exportDraft(verse))).toEqual(verse);
  });
  it.each(["constructor","__proto__","auto",null])("refuse un format de composition invalide",layout=>{
    expect(()=>readDraft(JSON.stringify({format:"rescoe-poeme-v1",layout,text:"vers"}))).toThrow();
  });
  it("affiche les balises comme texte", () => {
    const result = renderToStaticMarkup(<PoemPrint text="<b>fiction</b>"/>);
    expect(result).toContain("&lt;b&gt;fiction&lt;/b&gt;");
  });
});
