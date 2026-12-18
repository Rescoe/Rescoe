import { expect, test } from "vitest";
import { accountItems } from "@/lib/accountMenu";

const hrefs = (o: Parameters<typeof accountItems>[0]) => accountItems(o).map((i) => i.href);

test("un connecté non adhérent ne voit que son espace et l'adhésion", () => {
  expect(hrefs({})).toEqual(["/u/dashboard", "/adhesion"]);
});

test("un adhérent peut créer et publier les trois pratiques, sans doublon", () => {
  const list = hrefs({ isMember: true });
  expect(list).toEqual(expect.arrayContaining(["/u/createCollection", "/mint/mintart", "/mint/poesie", "/mint/art-generatif"]));
  expect(new Set(list).size).toBe(list.length);
});

test("la page d'adhésion dépend du mode saison", () => {
  expect(hrefs({ isMember: true, season: true })).toContain("/saison");
  expect(hrefs({ isMember: true })).toContain("/adhesion");
});

test("la gestion du site est réservée aux administrateurs", () => {
  expect(hrefs({ isMember: true })).not.toContain("/u/admin");
  expect(hrefs({ isAdmin: true })).toContain("/u/admin");
});

test("les formations ne concernent que les stagiaires", () => {
  expect(hrefs({ isMember: true })).not.toContain("/association/formations");
  expect(hrefs({ isMember: true, isTrainee: true })).toContain("/association/formations");
});
