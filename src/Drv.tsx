import React from 'react';

// Schermo di bordo del conducente: icone delle app, carosello scorrevole, griglia del menu e scheda della musica.

const G: Record<string, React.ReactNode> = {
  nav: <path d="M12 2.6 20.2 20.4a.6.6 0 0 1-.83.77L12 17.3l-7.37 3.87a.6.6 0 0 1-.83-.77z" />,
  trip: <><rect x="2" y="4.5" width="11.5" height="11.5" rx="1.8" opacity=".45" /><path fillRule="evenodd" d="M14.5 8h2.9a1.5 1.5 0 0 1 1.2.6l2.6 3.4a1.5 1.5 0 0 1 .3.9V15a1 1 0 0 1-1 1h-6zM16 9.6v2.6h3.4l-1.7-2.3a.7.7 0 0 0-.55-.3z" /><path fillRule="evenodd" d="M6.5 15.4a2.6 2.6 0 1 0 0 5.2a2.6 2.6 0 1 0 0-5.2zm0 1.7a.9.9 0 1 1 0 1.8a.9.9 0 1 1 0-1.8z" /><path fillRule="evenodd" d="M17.5 15.4a2.6 2.6 0 1 0 0 5.2a2.6 2.6 0 1 0 0-5.2zm0 1.7a.9.9 0 1 1 0 1.8a.9.9 0 1 1 0-1.8z" /></>,
  alerts: <path fillRule="evenodd" d="M10.27 3.9a2 2 0 0 1 3.46 0l8 13.7a2 2 0 0 1-1.73 3H4a2 2 0 0 1-1.73-3zM10.9 8.8h2.2l-.35 6h-1.5zM12 16.1a1.25 1.25 0 1 0 0 2.5a1.25 1.25 0 1 0 0-2.5z" />,
  sensors: <><path opacity=".45" d="M7.5 12.5V4.5a2.5 2.5 0 0 1 5 0v8a4.5 4.5 0 1 1-5 0z" /><path fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2" d="M10 8v7" /><circle cx="10" cy="16.25" r="2.5" /><path fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2" d="M15.8 7a3.6 3.6 0 0 1 0 5.6M18.7 4.6a7.2 7.2 0 0 1 0 10.4" /></>,
  ships: <><circle cx="5.5" cy="5.5" r="2.4" /><circle cx="5.5" cy="12" r="2.4" opacity=".45" /><circle cx="5.5" cy="18.5" r="2.4" opacity=".45" /><rect x="10" y="4.2" width="11.5" height="2.6" rx="1.3" /><rect x="10" y="10.7" width="11.5" height="2.6" rx="1.3" opacity=".45" /><rect x="10" y="17.2" width="7.5" height="2.6" rx="1.3" opacity=".45" /></>,
  ctr: <path d="M6.6 3.2 9 5.6a1.5 1.5 0 0 1 .1 2L7.7 9.3a12 12 0 0 0 7 7l1.7-1.4a1.5 1.5 0 0 1 2 .1l2.4 2.4a1.5 1.5 0 0 1 0 2.1l-1.3 1.3c-1 1-2.6 1.3-4 .7A20 20 0 0 1 2.5 8.5c-.6-1.4-.3-3 .7-4l1.3-1.3a1.5 1.5 0 0 1 2.1 0z" />,
  assist: <><path fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2" opacity=".45" d="M12 4.2V7M2 12v3M22 12v3" /><circle cx="12" cy="3" r="1.4" /><path fillRule="evenodd" d="M7 7h10a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3zM8.4 11.2h1.6v2.8H8.4zM14 11.2h1.6v2.8H14z" /></>,
  music: <path d="M20 3.1v12.4a3.2 3.2 0 1 1-2-2.96V8.1L9.5 9.9v7.6a3.2 3.2 0 1 1-2-2.96V5.6a1 1 0 0 1 .78-.98l10.5-2.3A1 1 0 0 1 20 3.1z" />,
  set: <path fillRule="evenodd" d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z" />,
  exit: <><rect x="3.5" y="3.5" width="10" height="17" rx="1.8" opacity=".45" /><path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" d="M9 12h11.5M17 8.3l3.7 3.7-3.7 3.7" /></>,
  menu: <>{[4, 10, 16].map((y) => [4, 10, 16].map((x) => <rect key={x + '-' + y} x={x} y={y} width="4.4" height="4.4" rx="1.2" />))}</>,
  home: <><rect x="3" y="3.5" width="10.5" height="17" rx="2.2" /><rect x="15.5" y="3.5" width="5.5" height="7.8" rx="1.8" opacity=".6" /><rect x="15.5" y="12.7" width="5.5" height="7.8" rx="1.8" opacity=".6" /></>,
  prev: <path d="M11.5 6.2v11.6L3.3 12zM20.7 6.2v11.6L12.5 12z" />,
  next: <path d="M12.5 6.2v11.6l8.2-5.8zM3.3 6.2v11.6l8.2-5.8z" />,
  play: <path d="M7 4.6v14.8a1 1 0 0 0 1.5.86l12.3-7.4a1 1 0 0 0 0-1.72L8.5 3.74A1 1 0 0 0 7 4.6z" />,
  pause: <><rect x="5.5" y="4" width="4.6" height="16" rx="1.4" /><rect x="13.9" y="4" width="4.6" height="16" rx="1.4" /></>,
};

export const Glyph = ({ id }: { id: string }) => <svg className="ic ic-b" viewBox="0 0 24 24" aria-hidden="true">{G[id]}</svg>;

export const AppIcon = ({ id, badge }: { id: string; badge?: number }) => (
  <span className={`app-ic app-${id}`}><Glyph id={id} />{badge ? <span className="tile-n" aria-hidden="true">{badge}</span> : null}</span>
);

// Pagine scorrevoli: dito o trackpad (scroll-snap), trascinamento col mouse, pallini; con `auto` avanza da sola.
// `page` porta alla pagina indicata, `onPage` avvisa quando chi scorre cambia pagina.
export function Swipe({ label, auto = false, className = '', page, onPage, children }: { label: string; auto?: boolean; className?: string; page?: number; onPage?: (i: number) => void; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const drag = React.useRef<any>(null);
  const ate = React.useRef(false);
  const [i, setI] = React.useState(page || 0);
  const cur = React.useRef(page || 0), first = React.useRef(true);
  const [hold, setHold] = React.useState(false);
  const slides = React.Children.toArray(children).filter((c) => typeof c !== 'string' || c.trim()), n = slides.length;
  const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const go = (k: number) => { const el = ref.current; if (el) el.scrollTo({ left: k * el.clientWidth, behavior: still ? 'auto' : 'smooth' }); };
  React.useEffect(() => {
    const el = ref.current; if (page == null || !el) return;
    if (first.current) { first.current = false; el.scrollLeft = page * el.clientWidth; return; }
    if (page !== cur.current) go(page);
  }, [page]);
  React.useEffect(() => {
    if (!auto || hold || still || n < 2) return;
    const h = setTimeout(() => go((i + 1) % n), 6000);
    return () => clearTimeout(h);
  }, [auto, hold, i, n]);
  const down = (e: React.PointerEvent) => { if (e.pointerType === 'mouse' && e.button === 0) { e.stopPropagation(); drag.current = { id: e.pointerId, x: e.clientX, l: ref.current!.scrollLeft, moved: false }; } }; // il carosello interno non trascina anche le pagine
  const move = (e: React.PointerEvent) => {
    const d = drag.current, el = ref.current!; if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) { d.moved = true; el.classList.add('sw-drag'); try { el.setPointerCapture(d.id); } catch (x) { /* puntatore gia' rilasciato */ } }
    if (d.moved) el.scrollLeft = d.l - dx;
  };
  const up = () => {
    const d = drag.current, el = ref.current!; drag.current = null;
    if (!d || !d.moved) return;
    el.classList.remove('sw-drag'); ate.current = true; setTimeout(() => { ate.current = false; }, 0);
    go(Math.max(0, Math.min(n - 1, Math.round(el.scrollLeft / el.clientWidth))));
  };
  return (
    <div className={`sw ${className}`} role="region" aria-roledescription="carosello" aria-label={label}
      onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
      <div ref={ref} className="sw-track" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onClickCapture={(e) => { if (ate.current) { e.stopPropagation(); e.preventDefault(); } }}
        onScroll={(e) => { const el = e.currentTarget, k = Math.round(el.scrollLeft / Math.max(1, el.clientWidth)); if (k !== cur.current) { cur.current = k; setI(k); if (onPage) onPage(k); } }}>
        {slides.map((c, k) => <div key={k} className="sw-slide" role="group" aria-roledescription="pagina" aria-label={`${k + 1} di ${n}`}>{c}</div>)}
      </div>
      {n > 1 ? <div className="sw-dots">{slides.map((_, k) => <button key={k} type="button" className="sw-dot" aria-label={`Vai alla pagina ${k + 1} di ${n}`} aria-current={k === i ? 'true' : undefined} onClick={() => go(k)} />)}</div> : null}
    </div>
  );
}

export type App = { id: string; l: string; go: () => void; badge?: number; aria?: string };

// Pagine del menu: sempre 2 righe x 4 colonne, si scorrono a destra dopo la Home.
export const appPages = (apps: App[]) => {
  const pages: App[][] = [];
  for (let k = 0; k < apps.length; k += 8) pages.push(apps.slice(k, k + 8));
  return pages.map((p, k) => (
    <ul key={'ag' + k} className="ag-page" aria-label={`Menu delle app, pagina ${k + 1}`}>
      {p.map((a) => <li key={a.id}><button type="button" className="ag-app" onClick={a.go} aria-label={a.aria || a.l}><AppIcon id={a.id} badge={a.badge} /><span className="ag-l">{a.l}</span></button></li>)}
    </ul>
  ));
};

export type Track = { t: string; a: string; len: string; at: string; pct: number };

// Musica solo dimostrativa: nessun audio, i comandi cambiano brano e stato di riproduzione.
export function Music({ tr, playing, toggle, prev, next, open, big = false }: { tr: Track; playing: boolean; toggle: () => void; prev: () => void; next: () => void; open?: () => void; big?: boolean }) {
  const head = <><span className="mu-art" aria-hidden="true"><Glyph id="music" /></span><span className="mu-txt"><span className="mu-t">{tr.t}</span><span className="mu-a">{tr.a}</span></span></>;
  return (
    <div className={big ? 'mu mu-big' : 'mu'}>
      {open ? <button type="button" className="mu-head" onClick={open} aria-label={`Apri Musica: ${tr.t}, ${tr.a}`}>{head}</button> : <div className="mu-head">{head}</div>}
      <div className="mu-bar" role="img" aria-label={`Brano a ${tr.at} di ${tr.len}`}><span style={{ width: tr.pct + '%' }} /></div>
      {big ? <p className="mu-time num" aria-hidden="true"><span>{tr.at}</span><span>{tr.len}</span></p> : null}
      <div className="mu-ctl">
        <button type="button" onClick={prev} aria-label="Brano precedente"><Glyph id="prev" /></button>
        <button type="button" className="mu-play" onClick={toggle} aria-label={playing ? 'Pausa' : 'Riproduci'}><Glyph id={playing ? 'pause' : 'play'} /></button>
        <button type="button" onClick={next} aria-label="Brano successivo"><Glyph id="next" /></button>
      </div>
    </div>
  );
}
