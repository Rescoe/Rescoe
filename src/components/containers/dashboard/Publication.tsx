import VerseEditor from "../home/VerseEditor";
import { initialDraft } from "@/lib/poemDraft";
import { editions } from "@/lib/editions";
import { seasonChain } from "@/lib/season";
import { useState, useEffect } from "react";
import type { connectSeason, Genre } from "@/lib/seasonClient";
type Session = Awaited<ReturnType<typeof connectSeason>>;
type Props = {
  state: Awaited<ReturnType<Session["status"]>>;
  busy: boolean;
  run: (task: (client: Session) => Promise<string>) => Promise<void>;
  inspect?: (kind: Genre, name: string, supply: number) => Promise<number>;
  genre?: Genre;
  createOnly?: boolean;
};
export default function Publication({ state, busy, run, genre, createOnly, inspect }: Props) {
  const options = state.collections.filter((c) => !genre || c.kind === genre);
  const [selected, select] = useState("");
  const [checked, confirm] = useState(false);
  const [prepared, setPrepared] = useState(0);
  const [warning, warn] = useState("");
  const [checking, wait] = useState(false);
  const [draft, change] = useState({ kind: "Art" as Genre, name: "", description: "", supply: "1" });
  const patch = (delta: Partial<typeof draft>) => {
    change({ ...draft, ...delta });
    setPrepared(0);
    warn("");
  };
  const [verse,setVerse]=useState(initialDraft);
  const current = options.find((c) => c.address === selected);

  const composed = current?.kind==="Poesie" && verse.layout!=="plain";
  // Les trois contrats Estuaire ont atteint leur plafond fixe (deux éditions).
  const full =
    seasonChain() === 84532 &&
    editions.some((e) => e.address.toLowerCase() === current?.address.toLowerCase());
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const a = params.get("collection");
    const kind = params.get("kind"),
      supply = params.get("supply");
    if (
      createOnly &&
      (kind === "Art" || kind === "Generative" || kind === "Poesie") &&
      supply &&
      /^[1-9]\d{0,7}$/.test(supply)
    ) {
      change({
        kind,
        name: (params.get("name") || "").slice(0, 90),
        description: (params.get("description") || "").slice(0, 800),
        supply,
      });
    }
    if (a) select(a);
  }, [createOnly]);
  if (!state.eligible) return null;
  if (genre && !options.length)
    return (
      <p>
        Vous n’avez aucune collection active dans cette pratique.{" "}
        <a href="/u/createCollection">Créer une collection</a>
      </p>
    );
  return (
    <>
      {!genre && (
        <fieldset disabled={busy || checking || state.remaining === 0}>
          <legend>Créer une collection · quota restant {state.remaining}</legend>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              if (inspect && !prepared) {
                wait(true);
                void inspect(draft.kind, draft.name.trim(), Number(draft.supply))
                  .then(setPrepared)
                  .catch((e) => warn(e.message?.slice(0, 170) || "Lecture impossible"))
                  .finally(() => wait(false));
                return;
              }
              void run((s) =>
                s.create(
                  String(f.get("kind")) as Genre,
                  String(f.get("name")).trim(),
                  String(f.get("description")),
                  Number(f.get("supply")),
                ),
              );
            }}
          >
            <label>
              Pratique
              <select
                name="kind"
                value={draft.kind}
                onChange={(e) => patch({ kind: e.target.value as Genre })}
              >
                <option>Art</option>
                <option value="Poesie">Poésie</option>
                <option value="Generative">Art génératif</option>
              </select>
            </label>
            <label>
              Nom
              <input
                value={draft.name}
                onChange={(e) => patch({ name: e.target.value })}
                required
                name="name"
                maxLength={90}
              />
            </label>
            <label>
              Description
              <textarea
                value={draft.description}
                onChange={(e) => patch({ description: e.target.value })}
                name="description"
                maxLength={800}
              />
            </label>
            <label>
              Plafond d’éditions de la collection
              <input
                name="supply"
                type="number"
                value={draft.supply}
                onChange={(e) => patch({ supply: e.target.value })}
                min="1"
                required
              />
            </label>
            {warning && <p role="alert">{warning}</p>}
            {prepared === 2 ? (
              <p role="status">
                Préparation déjà enregistrée · étape 2 sur 2. Seule la création reste à signer.
              </p>
            ) : (
              <p>
                {prepared === 1
                  ? "Deux signatures seront proposées, préparation puis création."
                  : "Vérifiez d’abord si le nom et le plafond sont déjà enregistrés. Cette lecture est gratuite."}
              </p>
            )}
            <button>
              {checking
                ? "Vérification…"
                : inspect && !prepared
                  ? "Vérifier la collection"
                  : prepared === 2
                    ? "Finaliser la création"
                    : "Créer ma collection"}
            </button>
          </form>
        </fieldset>
      )}
      {!createOnly && (
        <fieldset disabled={busy}>
          <legend>Publier dans mes collections</legend>
          <label>
            Collection
            <select
              value={selected}
              onChange={(e) => {
                select(e.target.value);
                confirm(false);
              }}
            >
              <option value="">Choisir</option>
              {options.map((r) => (
                <option key={r.address} value={r.address}>
                  {r.name} · {r.kind}
                </option>
              ))}
            </select>
          </label>
          {full && (
            <p role="status">
              Cette collection de test a atteint son plafond de deux éditions. La vente ne libère aucune
              place.
            </p>
          )}
          {current && (
            <form
              key={current.address}
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                if (full || composed) return;
                void run(async (s) => {
                  confirm(false);
                  let data = "";
                  const file = f.get("media");
                  if (file instanceof File) {
                    if (file.size > (current.kind === "Art" ? 8192 : 1510000))
                      throw Error("Fichier trop volumineux.");
                    if (current.kind === "Art") {
                      const bytes = new Uint8Array(await file.arrayBuffer());
                      data = "data:" + file.type + ";base64," + btoa(String.fromCharCode(...bytes));
                    } else data = await file.text();
                  }
                  return s.mint(
                    current.address,
                    String(f.get("title") || ""),
                    String(f.get("text") || ""),
                    Number(f.get("copies") || 1),
                    data,
                  );
                });
              }}
            >
              {current.kind === "Art" && (
                <label>
                  Titre
                  <input required name="title" maxLength={100} />
                </label>
              )}
              {current.kind !== "Generative" && (
                <>
                  {current.kind === "Poesie" ? <VerseEditor draft={verse} change={value=>{setVerse(value);confirm(false)}}/> :
                    <label>Description<textarea name="text" required maxLength={1000} /></label>}
                  <label>
                    Éditions
                    <input type="number" min="1" name="copies" defaultValue="1" required />
                  </label>
                </>
              )}
              {current.kind !== "Poesie" && (
                <label>
                  {current.kind === "Art"
                    ? "PNG ou JPEG · 8 Kio maximum"
                    : "Paquet de l’atelier · 1 édition · plusieurs transactions de stockage, environ 57 millions de gas au premier moteur"}
                  <input
                    name="media"
                    type="file"
                    accept={current.kind === "Art" ? "image/png,image/jpeg" : ".json"}
                    required
                  />
                </label>
              )}
              <label>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => confirm(e.target.checked)}
                  required
                />{" "}
                Je dispose des droits et je confirme la publication de test sans mise en vente.
              </label>
              <button disabled={!checked || full || composed}>Publier mon œuvre</button>
            </form>
          )}
        </fieldset>
      )}
    </>
  );
}
