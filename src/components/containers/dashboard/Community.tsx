import { PoemPrint } from "@/components/containers/home/PoemPrint";
import proof from "@/data/editions-2027.json";
import { useEffect, useState } from "react";
import { useAuth } from "@/utils/authContext";
import { editions } from "@/lib/editions";
import { Default } from "@/components/layouts/Default";
import { useRouter } from "next/router";
import { isAddress, formatEther } from "ethers";

type Community = {
  members: { name: string; bio: string; address: string; role: number }[];
  works: { address: string; token: number; owner: string }[];
  collections: { name: string; address: string; kind: string; creator: string }[];
  partial: boolean;
};
const roles = ["Artiste", "Poète", "Contributeur", "Stagiaire"];
const short = (a: string) => a.slice(0, 6) + "…" + a.slice(-4);
const routes: Record<string, string> = { Art: "mintart", Generative: "art-generatif", Poesie: "poesie" };
function useCommunity() {
  const [data, set] = useState<Community>();
  const [error, fail] = useState(false);
  const [tick, reload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fail(false);
    fetch("/api/data/community", { cache: "no-store", signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(set)
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    const refresh = () => reload((t) => t + 1);
    window.addEventListener("focus", refresh);
    return () => {
      controller.abort();
      window.removeEventListener("focus", refresh);
    };
  }, [tick]);
  return {
    data,
    notice: error ? (
      <p role="alert">
        Registre indisponible. <button onClick={() => reload((t) => t + 1)}>Réessayer</button>
      </p>
    ) : !data ? (
      <p role="status">Lecture du registre…</p>
    ) : data.partial ? (
      <p>Résultats partiels. Certaines éditions ne sont pas affichées.</p>
    ) : null,
  };
}
export function Directory() {
  const { data, notice } = useCommunity();
  const { address } = useAuth();
  const [query, search] = useState("");
  const [role, filter] = useState(-1);
  const members = data?.members.filter(
    (m) =>
      (role < 0 || m.role === role) &&
      (m.name + " " + m.address).toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <div className="studio">
      <p className="eyebrow">Association　/　Annuaire</p>
      <h1>
        Les adhérents<span>.</span>
      </h1>
      <div className="filters">
        <input
          aria-label="Rechercher un membre"
          placeholder="Nom ou adresse du portefeuille"
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select aria-label="Pratique" value={role} onChange={(e) => filter(Number(e.target.value))}>
          <option value={-1}>Toutes les pratiques</option>
          {roles.map((r, i) => (
            <option key={r} value={i}>
              {r}
            </option>
          ))}
        </select>
      </div>
      {notice}
      {members?.map((m) => (
        <a className="person" href={"/u/" + m.address} key={m.address}>
          <b>{(m.name || m.address).slice(0, 1).toUpperCase()}</b>
          <span>
            <strong>
              {m.name || short(m.address)}
              {address?.toLowerCase() === m.address ? " · Vous" : ""}
            </strong>
            <small>
              {roles[m.role]}　·　{short(m.address)}
            </small>
          </span>
          <span>↗</span>
        </a>
      ))}
      {members?.length === 0 && <p>Aucun membre actif pour cette recherche.</p>}
      <nav>
        <a href="/saison">Mon adhésion</a>
        <a href="/association/adherent?cartes=1">Cartes et statistiques</a>
      </nav>
    </div>
  );
}
export function PublicProfile() {
  const a = useRouter().query.address;
  return (
    <Default pageName="Profil">
      <div className="studio">
        <a href="/association/adherent">← Les adhérents</a>
        {typeof a === "string" && (isAddress(a) ? <Portfolio account={a} /> : <p>Adresse invalide.</p>)}
      </div>
    </Default>
  );
}
export function Portfolio({
  account,
  personal = false,
  economy,
  remaining = 0,
  eligible = false,
}: {
  account: string;
  personal?: boolean;
  economy?: React.ReactNode;
  remaining?: number;
  eligible?: boolean;
}) {
  const { data, notice } = useCommunity();
  const { provider } = useAuth();
  const [tab, open] = useState(0);
  const [balance, setBalance] = useState("");
  useEffect(() => {
    if (personal && tab === 2 && provider)
      void provider
        .request({ method: "eth_getBalance", params: [account, "latest"] })
        .then((b: string) => setBalance(formatEther(BigInt(b)) + " ETH de test"))
        .catch(() => setBalance("Solde indisponible"));
  }, [account, provider, personal, tab]);
  const addr = account.toLowerCase(),
    me = data?.members.find((m) => m.address === addr);
  const collections = data?.collections.filter((c) => c.creator === addr);
  const held = data?.works.filter((w) => w.owner === addr);
  return (
    <>
      <div className="profile-id">
        <b>{(me?.name || addr.slice(2)).slice(0, 1).toUpperCase()}</b>
        <div>
          <h2>{me?.name || short(addr)}</h2>
          <p>
            {me && roles[me.role] + "　·　"}
            {short(addr)}
          </p>
        </div>
        {personal && <a href="/saison">{eligible ? "Adhésion active" : "Mon adhésion"} →</a>}
      </div>
      {me?.bio && <p>{me.bio}</p>}
      {personal && (
        <p>
          <a href={"/u/" + addr}>Voir mon profil public ↗</a>
        </p>
      )}
      <nav aria-label="Profil">
        {["Œuvres détenues", "Collections créées", ...(personal ? ["Économie"] : [])].map((label, i) => (
          <button type="button" key={label} aria-pressed={tab === i} onClick={() => open(i)}>
            {label}
            {i < 2 && data ? " · " + (i === 0 ? held?.length : collections?.length) : ""}
          </button>
        ))}
      </nav>
      {notice}
      {tab === 0 && (
        <>
          {held?.length === 0 && (
            <p>
              Aucune œuvre détenue dans les collections du réseau.{" "}
              <a href="/editions">Parcourir les éditions →</a>
            </p>
          )}
          <div className="owned">
            {held?.map((w) => {
              const c = data?.collections.find((c) => c.address === w.address);
              const e = editions.find(
                (e) => e.address.toLowerCase() === w.address.toLowerCase() && e.token === w.token,
              );
              return (
                <a
                  key={w.address + w.token}
                  href={
                    e
                      ? "/editions#" + e.slug
                      : (c?.kind === "Poesie" ? "/poemsId/" : "/oeuvresId/") + w.address + "/" + w.token
                  }
                >
                  {e && e.slug !== "sel" ? (
                    <img src={"/editions-2027/" + e.slug + ".png"} alt={e.alt} />
                  ) : (
                    e?.slug === "sel" ? <PoemPrint text={proof.poem}/> : <div className="collection-cover">{c?.name}</div>
                  )}
                  <strong>
                    {e?.title || c?.name} · nº {w.token}
                  </strong>
                  <small>{e?.kind || c?.kind}</small>
                </a>
              );
            })}
          </div>
        </>
      )}
      {tab === 1 && (
        <>
          {personal && eligible && (
            <p>
              {remaining} collection(s) encore disponibles　
              {remaining > 0 && <a href="/u/createCollection">Créer une collection →</a>}
            </p>
          )}
          {collections?.length === 0 && <p>Aucune collection créée.</p>}
          {collections?.map((c) => (
            <div className="studio-row" key={c.address}>
              <strong>{c.name}</strong>
              <span>{c.kind}</span>
              {personal && eligible && (
                <a href={"/mint/" + routes[c.kind] + "?collection=" + c.address}>Publier →</a>
              )}
            </div>
          ))}
        </>
      )}
      {personal && tab === 2 && (
        <section>
          <h2>Mon portefeuille</h2>
          <p>{balance || "Lecture du solde…"}</p>
          {economy}
          <a href={"https://sepolia.basescan.org/address/" + addr} target="_blank" rel="noreferrer">
            Historique sur Base Sepolia ↗
          </a>
        </section>
      )}
    </>
  );
}
