export type AccountItem = { label: string; href: string };

// Un seul menu "Mon espace" : les entrées dépendent des droits, sans doublons,
// dans l'ordre naturel d'un parcours : voir son espace → créer → publier → adhésion → gestion.
export function accountItems(opts: {
  isAdmin?: boolean;
  isPoet?: boolean;
  isTrainee?: boolean;
  isMember?: boolean;
  season?: boolean;
}): AccountItem[] {
  const { isAdmin, isPoet, isTrainee, isMember, season } = opts;
  const items: AccountItem[] = [{ label: "Mon espace", href: "/u/dashboard" }];
  if (isMember || isAdmin) {
    items.push({ label: "Créer une collection", href: "/u/createCollection" });
    items.push({ label: "Publier une œuvre", href: "/mint/mintart" });
    items.push({ label: "Publier un poème", href: "/mint/poesie" });
    items.push({ label: "Publier de l’art génératif", href: "/mint/art-generatif" });
  }
  if (isTrainee) items.push({ label: "Formations", href: "/association/formations" });
  items.push({
    label: isMember ? "Mon adhésion et mes insectes" : "Adhérer",
    href: isMember && season ? "/saison" : "/adhesion",
  });
  if (isAdmin) items.push({ label: "Gestion du site", href: "/u/admin" });
  return items;
}
