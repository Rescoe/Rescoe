import { formatEther } from "ethers";
import { Default } from "@/components/layouts/Default";
import { useAuth } from "@/utils/authContext";
import { useEffect, useState, useRef } from "react";
import { Portfolio } from "./Community";
import { seasonChain } from "@/lib/season";
import { connectSeason, type Genre } from "@/lib/seasonClient";
import Publication from "./Publication";
import styles from "../home/Season.module.css";

const pages = {
  dashboard: ["Mon espace", "/u/dashboard"],
  create: ["Nouvelle collection", "/u/createCollection"],
  Art: ["Art visuel", "/mint/mintart"],
  Poesie: ["Poésie", "/mint/poesie"],
  Generative: ["Art génératif", "/mint/art-generatif"],
  admin: ["Administration", "/u/admin"],
} as const;
type View = keyof typeof pages;
type Session = Awaited<ReturnType<typeof connectSeason>>;
type State = {
  economy?: Awaited<ReturnType<Session["economy"]>>;
  permissions: Awaited<ReturnType<Session["permissions"]>>;
  status?: Awaited<ReturnType<Session["status"]>>;
  catalogue?: Awaited<ReturnType<Session["overview"]>>;
};
const chain = seasonChain();
const registry = process.env.NEXT_PUBLIC_RESCOLLECTIONS_CONTRACT;
export default function Space({ view }: { view: View }) {
  const { provider, address, isAuthenticated, connectWallet } = useAuth();
  return (
    <Default pageName={pages[view][0]}>
      <div className="studio">
        <span className="eyebrow">Mon compte　/　{chain === 84532 ? "Base Sepolia" : "Réseau local"}</span>
        <h1>
          {pages[view][0]}
          <span>.</span>
        </h1>
        {!address || !provider || !isAuthenticated ? (
          <section className="account-entry">
            <h2>Accéder à mon compte</h2>
            <p>
              Connectez votre portefeuille pour consulter vos droits et vos collections. Cette consultation
              est gratuite.
            </p>
            <button onClick={connectWallet}>Connecter mon portefeuille</button>
            <a href="/saison">Mon adhésion ↗</a>
            <svg viewBox="0 0 310 242" fill="none" aria-hidden="true">
              {Array.from({ length: 42 }, (_,i) =>
                <ellipse key={i} cx="155" cy="121" rx={111-i*1.35} ry={41+i*.24} transform={"rotate("+i*3.7+" 155 121)"} stroke="currentColor" strokeWidth=".8" />
              )}
              <circle cx="155" cy="121" r="13" fill="var(--ember)" />
            </svg>
          </section>
        ) : (
          <Panel key={address + view} view={view} account={address} />
        )}
      </div>
    </Default>
  );
}
function Panel({ view, account }: { view: View; account: string }) {
  const { provider, logout } = useAuth();
  const [data, setData] = useState<State>();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [offset, setOffset] = useState(0);
  const [refresh, update] = useState(0);
  const running = useRef(false);
  const [changed, invalidate] = useState(false);
  const [pending, choose] = useState<bigint>();
  useEffect(() => {
    const clear = () => {
      invalidate(true);
      setData(undefined);
    };
    provider.on?.("accountsChanged", clear);
    provider.on?.("chainChanged", clear);
    provider.on?.("disconnect", clear);
    return () => {
      for (const event of ["accountsChanged", "chainChanged", "disconnect"])
        provider.removeListener?.(event, clear);
    };
  }, [provider]);
  function session() {
    if (!registry || chain === 8453) throw Error("Registre indisponible.");
    return connectSeason(provider, account, { chain, registry }, setMessage);
  }
  useEffect(() => {
    let live = true;
    setError("");
    setData(undefined);
    choose(undefined);
    async function read() {
      const s = await session();
      const [permissions, status, economy] = await Promise.all([
        s.permissions(),
        view !== "admin" ? s.status() : undefined,
        view === "dashboard" ? s.economy().catch(() => undefined) : undefined,
      ]);
      const catalogue =
        view === "admin" && (permissions.owner || permissions.admin) ? await s.overview(offset) : undefined;
      if (live) setData({ permissions, status, catalogue, economy });
    }
    if (!changed)
      void read().catch((e) => {
        if (live)
          setError(
            e.message?.startsWith("Réseau incorrect")
              ? "Sélectionnez " +
                  (chain === 84532 ? "Base Sepolia" : "le réseau local") +
                  " dans le portefeuille."
              : "Lecture impossible. Vérifiez le compte et le réseau puis réessayez.",
          );
      });
    return () => {
      live = false;
    };
  }, [provider, account, view, offset, refresh, changed]);
  async function run(task: (s: Session) => Promise<string>) {
    if (running.current || changed) return;
    running.current = true;
    setBusy(true);
    setMessage("Vérification avant signature…");
    let last = "";
    try {
      if (!registry || chain === 8453) throw Error("Réseau incorrect.");
      const s = await connectSeason(provider, account, { chain, registry }, (m) => {
        last = m;
        setMessage(m);
      });
      const hash = await task(s);
      setMessage((view === "create" ? "Collection créée · " : "Confirmée · ") + hash);
      update((n) => n + 1);
    } catch (e) {
      const err = e as { code?: string; message?: string; shortMessage?: string };
      setMessage(
        (last ? last + " · " : "") +
          (err.code === "ACTION_REJECTED"
            ? "Signature refusée."
            : err.shortMessage ||
              err.message?.slice(0, 170) ||
              "Vérifiez la transaction avant de réessayer."),
      );
    } finally {
      setBusy(false);
      running.current = false;
    }
  }
  if (changed)
    return (
      <section>
        <p role="alert">Compte ou réseau modifié. Rechargez pour vérifier vos droits.</p>
        <button onClick={() => window.location.reload()}>Recharger</button>
      </section>
    );
  const status = data?.status;
  const catalogue = data?.catalogue;
  const admin = data?.permissions.admin || data?.permissions.owner;
  return (
    <>
      <div className="studio-account">
        <code title={account}>
          {account.slice(0, 8)}…{account.slice(-6)}
        </code>
        <button disabled={busy} onClick={() => update((n) => n + 1)}>
          Actualiser
        </button>
        <button disabled={busy} onClick={logout}>
          Déconnexion
        </button>
      </div>
      <nav aria-label="Espace personnel">
        <a href="/u/dashboard" aria-current={view === "dashboard" ? "page" : undefined}>
          Profil adhérent
        </a>
        <a href="/saison">Adhésion et insectes</a>
        <a href="/u/createCollection" aria-current={view === "create" ? "page" : undefined}>
          Créer une collection
        </a>
        <a
          href="/mint/mintart"
          aria-current={["Art", "Poesie", "Generative"].includes(view) ? "page" : undefined}
        >
          Publier
        </a>
        {admin && (
          <a href="/u/admin" aria-current={view === "admin" ? "page" : undefined}>
            Administration
          </a>
        )}
      </nav>
      {["Art", "Poesie", "Generative"].includes(view) && (
        <nav aria-label="Pratique">
          {(["Art", "Poesie", "Generative"] as const).map((k) => (
            <a href={pages[k][1]} key={k} aria-current={view === k ? "page" : undefined}>
              {pages[k][0]}
            </a>
          ))}
          <a href="/playground">Atelier de code ↗</a>
        </nav>
      )}
      {message && <p role="status">{message}</p>}
      {error ? (
        <p role="alert">{error}</p>
      ) : !data ? (
        <p role="status">Lecture du registre…</p>
      ) : view === "admin" ? (
        !catalogue ? (
          <p role="alert">Accès réservé à l’administration du registre.</p>
        ) : (
          <section>
            <h2>Collections du registre · {catalogue.count}</h2>
            <p>
              {data.permissions.owner
                ? "Chaque modification nécessite une signature du propriétaire."
                : "Seul le propriétaire peut modifier la sélection."}
            </p>
            {catalogue.rows.map((r) => (
              <div className="studio-row" key={String(r.id)}>
                <div>
                  <strong>{r.name}</strong>
                  <p>
                    nº {String(r.id)} · {!r.active ? "Inactive" : r.featured ? "En avant" : "Active"}
                  </p>
                </div>
                {data.permissions.owner &&
                  r.active &&
                  (pending === r.id ? (
                    <>
                      <button disabled={busy} onClick={() => run((s) => s.feature(r.id, r.featured))}>
                        Confirmer dans le portefeuille
                      </button>
                      <button disabled={busy} onClick={() => choose(undefined)}>
                        Annuler
                      </button>
                    </>
                  ) : (
                    <button disabled={busy} onClick={() => choose(r.id)}>
                      {r.featured ? "Retirer de la sélection" : "Mettre en avant"}
                    </button>
                  ))}
              </div>
            ))}
            {offset > 0 && (
              <button disabled={busy} onClick={() => setOffset(offset - 12)}>
                Précédentes
              </button>
            )}
            {offset + 12 < catalogue.count && (
              <button disabled={busy} onClick={() => setOffset(offset + 12)}>
                Suivantes
              </button>
            )}
          </section>
        )
      ) : (
        status && (
          <>
            {view === "dashboard" ? (
              <Portfolio
                economy={
                  data.economy ? (
                    <Points busy={busy} run={run} info={data.economy} remaining={status.remaining} />
                  ) : (
                    <p>Points indisponibles. Actualisez le compte.</p>
                  )
                }
                personal
                account={account}
                eligible={status.eligible}
                remaining={status.remaining}
              />
            ) : !status.eligible ? (
              <section>
                <p>Une adhésion payée et active est nécessaire pour publier.</p>
                <a href="/saison">Voir les adhésions →</a>
              </section>
            ) : view === "create" && !status.remaining ? (
              <p>Votre quota de collections est atteint.</p>
            ) : (
              <div className={styles.main}>
                <p>Réseau de test uniquement. Chaque opération signée est publique.</p>
                <Publication
                  inspect={async (k, n, q) => (await session()).step(k, n, q)}
                  state={status}
                  busy={busy}
                  run={run}
                  createOnly={view === "create"}
                  genre={view === "create" ? undefined : view}
                />
              </div>
            )}
          </>
        )
      )}
    </>
  );
}

function Points({
  busy,
  run,
  info,
  remaining,
}: {
  busy: boolean;
  run: (task: (client: Session) => Promise<string>) => Promise<void>;
  info: NonNullable<State["economy"]>;
  remaining: number;
}) {
  const [amount, change] = useState(5);
  const [confirm, review] = useState(false);
  const valid = Number.isSafeInteger(amount) && amount > 0;
  const value = valid ? BigInt(amount) * info.price : 0n;
  return (
    <>
      <h3>Mes points</h3>
      <p>
        {String(info.points)} points crédités · {String(info.pending)} en attente
      </p>
      <p>
        Chaque tranche de 5 points donne droit à une collection. Le registre autorise encore {remaining}{" "}
        création(s). Une adhésion payée active reste nécessaire.
      </p>
      {info.pending > 0n && (
        <button disabled={busy} onClick={() => run((s) => s.claimPoints())}>
          Créditer les points en attente
        </button>
      )}
      <details>
        <summary>Acheter des points de test</summary>
        <label>
          Nombre de points{" "}
          <input
            type="number"
            min="1"
            step="1"
            value={amount || ""}
            onChange={(e) => {
              change(Number(e.target.value));
              review(false);
            }}
          />
        </label>
        <p>
          {valid
            ? formatEther(value) +
              " ETH de test, plus les frais réseau. Les points seront en attente jusqu’à leur crédit."
            : "Choisissez un nombre entier positif."}
        </p>
        <button
          disabled={busy || !valid}
          onClick={() => {
            if (!confirm) {
              review(true);
              return;
            }
            review(false);
            void run((s) => s.buyPoints(amount, value));
          }}
        >
          {confirm ? "Confirmer dans le portefeuille" : "Vérifier le montant"}
        </button>
      </details>
    </>
  );
}
