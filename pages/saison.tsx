import { Default } from "@/components/layouts/Default";
import { useState, useEffect } from "react";
import { formatEther, isAddress } from "ethers";
import { useAuth } from "@/utils/authContext";
import { connectSeason, modes, type SeasonTarget } from "@/lib/seasonClient";
import styles from "@/components/containers/home/Season.module.css";

export async function getServerSideProps() {
  const chain = Number(process.env.RESCOE_TEST_CHAIN);
  const registry = process.env.RESCOE_TEST_REGISTRY;
  if (!registry || !isAddress(registry) || ![31337, 84532].includes(chain)) return { notFound: true };
  return { props: { chain, registry } };
}

type Session = Awaited<ReturnType<typeof connectSeason>>;
type Account = Awaited<ReturnType<Session["status"]>>;

export default function Season(target: SeasonTarget) {
  const { provider, address, isAuthenticated, connectWallet } = useAuth();
  const [loaded, setLoaded] = useState<{ account: string; data: Account }>();
  const state = loaded && loaded.account === address ? loaded.data : undefined;
  const [info, notify] = useState("");
  const [busy, lock] = useState(false);
  const [key, setKey] = useState(target.chain === 84532 ? "egg" : "");
  useEffect(() => {
    if (isAuthenticated && address && provider) void run();
    const reset = () => {
      setLoaded(undefined);
      notify("Compte ou réseau modifié. Rechargez la page.");
    };
    provider?.on?.("accountsChanged", reset);
    provider?.on?.("chainChanged", reset);
    return () => {
      provider?.removeListener?.("accountsChanged", reset);
      provider?.removeListener?.("chainChanged", reset);
    };
  }, [address, provider, isAuthenticated]);
  async function run(task?: (s: Session) => Promise<string>) {
    if (busy || !provider || !address || !isAuthenticated) return;
    lock(true);
    notify("Vérification du compte…");
    let tx = "";
    try {
      const client = await connectSeason(provider, address, target, notify);
      if (task) tx = await task(client);
      setLoaded({ account: address, data: await client.status() });
      notify(tx ? "Confirmée · " + tx : "Compte actualisé.");
    } catch (error) {
      const e = error as { code?: string; message?: string; shortMessage?: string };
      notify(
        (tx ? "Confirmée · " + tx + " · actualisation indisponible. " : "") +
          (e.code === "ACTION_REJECTED"
            ? "Signature refusée. Le formulaire est conservé."
            : e.shortMessage || e.message?.slice(0, 160) || "Échec. Vérifiez le statut avant de reprendre."),
      );
    } finally {
      lock(false);
    }
  }
  return (
    <Default pageName="Mon adhésion">
      <section className={styles.main}>
        <a href="/u/dashboard">← Mon espace</a>
        <h1>Mon <em>adhésion</em></h1>
        <p>
          {target.chain === 31337 ? "locale" : "Base Sepolia"} · réseau {target.chain}. Uniquement des fonds
          de test. Votre pseudonyme et vos transactions seront publics.
        </p>
        {!isAuthenticated ? (
          <button onClick={connectWallet}>Connecter mon compte</button>
        ) : (
          <>
            <p>{address}</p>
            <button disabled={busy} onClick={() => run()}>
              Actualiser mon compte
            </button>
            <p role="status">{info}</p>
            {target.chain === 84532 && /0x[a-fA-F0-9]{64}/.test(info) && (
              <a
                target="_blank"
                rel="noreferrer"
                href={"https://sepolia.basescan.org/tx/" + info.match(/0x[a-fA-F0-9]{64}/)?.[0]}
              >
                Voir la transaction de test
              </a>
            )}
            {state && (
              <>
                <fieldset disabled={busy}>
                  <legend>{state.eligible ? "Adhésion active" : "Adhérer"}</legend>
                  {state.eligible && (
                    <p>Votre cotisation est à jour. Vous pouvez publier dans vos collections.</p>
                  )}
                  {state.tokens
                    .filter((t) => t.active && t.paid)
                    .map((t) => (
                      <p key={String(t.token)}>
                        Carte nº {String(t.token)} · valable jusqu’au{" "}
                        {new Date(t.expires * 1000).toLocaleDateString("fr-FR")}
                      </p>
                    ))}
                  <p>
                    <a href="/adhesion">
                      {state.eligible ? "Ajouter une adhésion avec un nouvel insecte →" : "Adhérer et choisir mon insecte →"}
                    </a>
                  </p>
                  <details open={!state.eligible}>
                    <summary>Mode recette : adhésion avec un insecte de test</summary>
                    <label>
                      Insecte de test
                      {target.chain === 84532 ? (
                        <select
                          aria-label="Insecte de test"
                          value={key}
                          onChange={(e) => setKey(e.target.value)}
                        >
                          <option value="egg">Test egg</option>
                          <option value="wing">Test wing</option>
                        </select>
                      ) : (
                        <input value={key} onChange={(e) => setKey(e.target.value)} />
                      )}
                    </label>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        const index = Number(f.get("mode"));
                        void run((s) =>
                          s.join(
                            modes[index],
                            state.prices[index],
                            key,
                            String(f.get("pseudo")),
                            Number(f.get("role")),
                          ),
                        );
                      }}
                    >
                      <label>
                        Pseudonyme public
                        <input name="pseudo" maxLength={70} required />
                      </label>
                      <label>
                        Pratique
                        <select name="role">
                          {["Artiste", "Poète", "Contributeur", "Stagiaire"].map((r, i) => (
                            <option key={r} value={i}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Durée et évolution
                        <select name="mode">
                          {state.prices.map((price, i) => (
                            <option key={i} value={i}>
                              {["Essai", "Année", "Année avec évolution automatique"][i]} ·{" "}
                              {formatEther(price)} ETH de test
                            </option>
                          ))}
                        </select>
                      </label>
                      <p>
                        Votre insecte est créé lors du paiement de l’adhésion. Vous signez une seule
                        transaction. Les frais réseau du mint sont indiqués dans votre portefeuille avant
                        validation.
                      </p>
                      <button disabled={!key}>Payer mon adhésion de test</button>
                    </form>
                  </details>
                  {state.tokens
                    .filter((t) => !t.egg)
                    .map((t) => (
                      <section key={String(t.token)}>
                        <p>
                          Insecte n°{String(t.token)} · niveau {t.level} ·{" "}
                          {t.active && t.paid
                            ? "adhésion payée active"
                            : t.paid
                              ? "expirée"
                              : "paiement non établi"}
                        </p>
                        {!t.active && (
                          <button onClick={() => run((s) => s.renew(t.token))}>
                            Renouveler · {formatEther(state.prices[1])} ETH de test
                          </button>
                        )}
                        {t.level < 3 && (
                          <button disabled={!key} onClick={() => run((s) => s.evolve(t.token, key))}>
                            Évoluer vers la clé indiquée
                          </button>
                        )}
                      </section>
                    ))}
                </fieldset>
                <a href="/association/adherent">Voir les adhérents →</a>
              </>
            )}
          </>
        )}
      </section>
    </Default>
  );
}
