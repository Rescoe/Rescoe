import { PoemPrint } from "@/components/containers/home/PoemPrint";
import { useEffect, useState } from "react";
import { JsonRpcProvider, formatEther } from "ethers";
import { Default } from "@/components/layouts/Default";
import { useAuth } from "@/utils/authContext";
import { editions, price, offer, purchase, type Edition } from "@/lib/editions";
import proof from "@/data/editions-2027.json";
import { isSeason, seasonChain } from "@/lib/season";
import ui from "@/styles/editions.module.css";

export async function getServerSideProps() {
  if (!isSeason() || seasonChain() !== 84532) return { notFound: true };
  return { props: {} };
}
const explorer = "https://sepolia.basescan.org/";
export default function Editions() {
  const { address, provider, connectWallet } = useAuth();
  const [selected, setSelected] = useState<Edition>();
  const [items, setItems] = useState<Record<string, string>>({});
  const [tick, reload] = useState(0);
  const [message, tell] = useState("");
  const [hash, track] = useState("");
  const [busy, lock] = useState(false);
  useEffect(() => {
    let active = true;
    const p = new JsonRpcProvider("https://sepolia.base.org", 84532, { batchMaxCount: 1, cacheTimeout: -1 });
    const update = async () => {
      const entries = await Promise.all(
        editions.map(async (e) => {
          try {
            const o = await offer(p, e);
            return [e.slug, o.available ? "available" : o.owner];
          } catch {
            return [e.slug, "error"];
          }
        }),
      );
      if (active) setItems(Object.fromEntries(entries));
    };
    void update();
    const timer = setInterval(() => {
      if (!document.hidden) void update();
    }, 60000);
    return () => {
      active = false;
      clearInterval(timer);
      p.destroy();
    };
  }, [tick]);
  async function act(e: Edition) {
    if (busy) return;
    lock(true);
    tell("");
    track("");
    try {
      if (!address || !provider) {
        if (!("ethereum" in window)) {
          tell("Ouvrez cette page dans un navigateur avec portefeuille, puis sélectionnez Base Sepolia.");
          return;
        }
        await connectWallet();
        return;
      }
      tell("Vérification du prix et du compte…");
      await purchase(provider, address, e, (h) => {
        track(h);
        tell("En attente de confirmation…");
      });
      tell("Achat confirmé. Cette édition est dans votre portefeuille.");
    } catch (err) {
      const ex = err as { code?: string; message?: string; shortMessage?: string };
      tell(
        ex.code === "ACTION_REJECTED"
          ? "Signature refusée. Aucun achat envoyé."
          : ex.shortMessage || ex.message?.slice(0, 170) || "Vérifiez la transaction avant de réessayer.",
      );
    } finally {
      lock(false);
      reload((t) => t + 1);
    }
  }
  return (
    <Default pageName="Estuaire · Éditions">
      <section className={ui.exhibition}>
        <div className={ui.intro}>
          <div>
            <p className={ui.kicker}>Éditions 01 — Base Sepolia</p>
            <h1>
              Estuaire<span>.</span>
            </h1>
          </div>
          <p>
            Trois études sur le mouvement de l’eau. Chaque œuvre existe en un seul exemplaire sur le réseau de
            test. L’achat est ouvert sans adhésion.
          </p>
        </div>
        <div className={ui.works}>
          {editions.map((e, i) => {
            const chosen = selected?.slug === e.slug;
            const state = items[e.slug];
            const owned = address && state?.toLowerCase() === address.toLowerCase();
            return (
              <article id={e.slug} key={e.slug}>
                {i === 1 ? (
                  <PoemPrint text={proof.poem}/>
                ) : (
                  <img width="480" height="600" src={"/editions-2027/" + e.slug + ".png"} alt={e.alt} />
                )}
                <p className={ui.label}>
                  0{i + 1}　/　{e.kind}　·　1 sur 1
                </p>
                <h2>{e.title}</h2>
                <div className={ui.line}>
                  <span>
                    {state === "available"
                      ? formatEther(price).replace(".", ",") + " ETH de test"
                      : !state
                        ? "Lecture…"
                        : state === "error"
                          ? "Lecture impossible"
                          : owned
                            ? "Dans votre portefeuille"
                            : "Indisponible"}
                  </span>
                  {state === "available" && (
                    <button
                      disabled={busy}
                      aria-expanded={chosen}
                      onClick={() => {
                        setSelected(chosen ? undefined : e);
                        tell("");
                        track("");
                      }}
                    >
                      {chosen ? "Fermer" : "Acheter ↗"}
                    </button>
                  )}
                  {state === "error" && <button onClick={() => reload((t) => t + 1)}>Réessayer</button>}
                </div>
                {chosen && (
                  <div className={ui.panel}>
                    {state === "available" && (
                      <>
                        <p>Base Sepolia · 84532</p>
                        <p>0,00001 ETH de test, plus les frais réseau affichés dans votre portefeuille.</p>
                        {address && (
                          <p>
                            Compte {address.slice(0, 6)}…{address.slice(-4)}
                          </p>
                        )}
                        {!hash && (
                          <button disabled={busy} onClick={() => act(e)}>
                            {busy
                              ? "Vérification…"
                              : address
                                ? "Confirmer dans mon portefeuille"
                                : "Connecter mon portefeuille"}
                          </button>
                        )}
                      </>
                    )}
                    <p role="status">{message}</p>
                    {message.startsWith("Achat confirmé") && <a href="/u/dashboard">Voir mon achat →</a>}
                    {hash && (
                      <a target="_blank" rel="noreferrer" href={explorer + "tx/" + hash}>
                        Voir le reçu ↗
                      </a>
                    )}
                  </div>
                )}
                <a
                  className={ui.link}
                  target="_blank"
                  rel="noreferrer"
                  href={explorer + "token/" + e.address + "?a=" + e.token}
                >
                  Jeton nº {e.token} sur BaseScan ↗
                </a>
              </article>
            );
          })}
        </div>
        <aside>
          Utilisez uniquement des ETH de test. L’acquisition du jeton ne transfère aucun droit d’auteur.{" "}
          <a href="/u/dashboard">Mes œuvres détenues →</a>
        </aside>
      </section>
    </Default>
  );
}
