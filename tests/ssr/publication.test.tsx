import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Publication from "@/components/containers/dashboard/Publication";
import type { Genre } from "@/lib/seasonClient";
function render(eligible: boolean, remaining: number, genre?: Genre, createOnly = false) {
  const collections: { kind: Genre; name: string; address: string }[] = [
    { kind: "Poesie", name: "Les mots", address: "1" },
    { kind: "Art", name: "Le dessin", address: "2" },
    { kind: "Generative", name: "Le code", address: "3" },
  ];
  return renderToStaticMarkup(
    <Publication
      state={{ eligible, remaining, collections, tokens: [], prices: [] }}
      busy={false}
      genre={genre}
      createOnly={createOnly}
      run={async () => {
        throw Error("no transaction");
      }}
    />,
  );
}
describe("Espace membre", () => {
  it("masque les deux formulaires sans adhésion payée active", () => {
    expect(render(false, 2)).toBe("");
  });
  it("bloque la création seule lorsque le quota est épuisé", () => {
    const html = render(true, 0);
    expect(html).toMatch(/<fieldset disabled/);
    expect(html).toContain("Publier dans mes collections");
  });
  it("sépare la création de la publication", () => {
    const html = render(true, 1, undefined, true);
    expect(html).toContain("Créer ma collection");
    expect(html).not.toContain("Publier dans mes collections");
  });
  it.each([
    ["Art", "Le dessin"],
    ["Poesie", "Les mots"],
    ["Generative", "Le code"],
  ] as const)("filtre les collections %s", (genre, title) => {
    const html = render(true, 0, genre);
    expect(html).toContain(title);
    expect(html.match(/<option /g)).toHaveLength(2);
    expect(html).not.toContain("Créer ma collection");
  });
});
