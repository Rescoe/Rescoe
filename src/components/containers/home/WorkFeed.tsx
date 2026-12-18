import { PoemPrint } from "@/components/containers/home/PoemPrint";
import { editions } from "@/lib/editions";
import { isSeason } from "@/lib/season";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Haiku, Nft } from "./useRescoeData";
import styles from "./WorkFeed.module.css";

const batch = 6;
const memoryKey = "rescoe:feed-return";
export function WorkFeed({
  nfts,
  poems,
  loading,
  failed,
  retry,
  genre,
}: {
  nfts: Nft[];
  poems: Haiku[];
  loading: boolean;
  failed: boolean;
  retry: () => void;
  genre?:string;
}) {
  const works = useMemo(() => {
    const entries = [
      ...nfts.map(({ name, image, artist, content }) => ({
        url: "/oeuvresId/" + content.mintContractAddress.toLowerCase() + "/" + content.tokenId,
        title: name || "Œuvre " + content.tokenId,
        artist,
        image,
        poem: "",
      })),
      ...poems.map((p) => ({
        url: "/poemsId/" + p.mintContractAddress.toLowerCase() + "/" + p.uniqueIdAssociated,
        title: "Poème " + p.uniqueIdAssociated,
        poem: p.poemText[6] ?? p.poemText.join("\n"),
        artist: "",
        image: "",
      })),
    ];
    const unique = [...new Map(entries.map((w) => [w.url, w])).values()];
    if (!isSeason()) return unique;
    const featured = editions.map((e) => e.address.toLowerCase() + "/" + e.token);
    const sorted = featured
      .map((suffix, i) => {
        const entry = unique.find((w) => w.url.endsWith(suffix));
        if (!entry) return null;
        return {
          ...entry,
          url: "/editions#" + editions[i].slug,
          title: editions[i].title,
          artist: editions[i].kind,
        };
      })
      .filter((w): w is NonNullable<typeof w> => !!w);
    return [...sorted, ...unique.filter((w) => !featured.some((f) => w.url.endsWith(f)))];
  }, [nfts, poems]);
  const [limit, setLimit] = useState(batch);
  const [resume, setResume] = useState<{ i: number; offset: number }>();
  const more = useRef<HTMLButtonElement>(null);
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!works.length) return;
    try {
      const raw = sessionStorage.getItem(memoryKey);
      if (!raw) return;
      sessionStorage.removeItem(memoryKey);
      const { url, offset } = JSON.parse(raw);
      const i = works.findIndex((w) => w.url === url);
      if (i < 0) return;
      setLimit(Math.ceil((i + 1) / batch) * batch);
      setResume({ i, offset });
    } catch {}
  }, [works]);
  useEffect(() => {
    if (!resume) return;
    const link = section.current?.querySelectorAll<HTMLAnchorElement>("article a")[resume.i];
    if (!link) return;
    const restore = () => {
      link.focus({ preventScroll: true });
      window.scrollBy({ top: link.getBoundingClientRect().top - resume.offset, behavior: "instant" });
    };
    const frame = requestAnimationFrame(restore);
    const timer = setTimeout(restore, 250);
    const stop = () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
    const events = ["keydown", "wheel", "pointerdown", "touchstart"];
    events.forEach((event) => window.addEventListener(event, stop));
    return () => {
      stop();
      events.forEach((event) => window.removeEventListener(event, stop));
    };
  }, [resume]);
  useEffect(() => {
    const target = more.current;
    if (!target || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && document.activeElement !== target) {
          observer.disconnect();
          setLimit((n) => n + batch);
        }
      },
      { rootMargin: "150px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [limit, works]);
  const Title = genre ? "h1" : "h2";
  return (
    <section ref={section} className={styles.feed} aria-labelledby="feed-title">
      <div className="eyebrow">{genre ? "Galerie　/　RESCOE" : "RESCOE　/　Playground"}</div>
      <Title id="feed-title">
        {genre || <>Les œuvres <em>du réseau</em></>}<span style={{ color: "var(--ember)" }}>.</span>
      </Title>
      {!genre&&<p>
        Art visuel, poésie et création par le code. Découvrez les publications des adhérents de RESCOE, en
        dehors de la sélection officielle de Néo-RESCOE.
      </p>}
      <nav aria-label="Playground">
        {isSeason() && <a href="/editions">Éditions de test ↗</a>}
        {[["Art visuel","art"],["Poésie","poesie"],["Art génératif","generative"]].map(([label, slug]) =>
          <a key={slug} href={"/galerie/"+slug} aria-current={label===genre?"page":undefined}>{label}</a>)}
        {genre==="Poésie" && <a href="/atelier-poesie">Composer un poème ↗</a>}
        <a href={isSeason() ? "/u/dashboard" : "/playground"}>Publier</a>
        <a href="/u/dashboard">Mon espace</a>
        <a href="#suite">Après le fil ↓</a>
      </nav>
      <div className={styles.grid} aria-busy={loading}>
        {works.slice(0, limit).map((w, index) => (
          <article key={w.url}>
            <a
              href={w.url}
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey)
                  try {
                    sessionStorage.setItem(
                      memoryKey,
                      JSON.stringify({ url: w.url, offset: e.currentTarget.getBoundingClientRect().top }),
                    );
                  } catch {}
              }}
            >
              <div className={styles.plate}>
              {w.image &&
              /^(\/api\/ipfs\/|https:\/\/|data:image\/(png|gif|webp|jpeg);base64,)/i.test(w.image) ? (
                <img src={w.image} loading="lazy" decoding="async" referrerPolicy="no-referrer" alt="" />
              ) : (
                w.poem ? <PoemPrint text={w.poem}/> : <div className={styles.empty}>Aperçu indisponible</div>
              )}
              </div>
              <div className={styles.legend}>
                <span aria-hidden="true">{String(index+1).padStart(2,"0")}</span>
                <div><strong>{w.title}</strong>
                  {w.artist && <small>{w.artist}</small>}
                </div>
                <span aria-hidden="true">↗</span>
              </div>
            </a>
          </article>
        ))}
      </div>
      <p role="status">
        {failed
          ? "Chargement impossible."
          : loading
            ? "Chargement des œuvres…"
            : !works.length
              ? "Aucune œuvre dans les collections mises en avant."
              : limit >= works.length
                ? "Fin des œuvres chargées."
                : Math.min(works.length, limit) + " œuvres affichées"}
      </p>
      {failed && <button onClick={retry}>Réessayer</button>}
      {limit < works.length && (
        <button
          ref={more}
          onClick={() => {
            setLimit((n) => n + batch);
            requestAnimationFrame(() =>
              section.current?.querySelectorAll<HTMLAnchorElement>("article a")[limit]?.focus(),
            );
          }}
        >
          Voir davantage d’œuvres
        </button>
      )}
      <div id="suite" tabIndex={-1}>
        <a href="/galerie/poesie">Poésie</a> · <a href="/galerie/generative">Art génératif</a> ·{" "}
        <a href={isSeason() ? "/saison" : "/adhesion"}>Adhésion et insectes</a>
      </div>
    </section>
  );
}
