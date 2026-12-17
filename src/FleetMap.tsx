// @ts-nocheck
/* Mappa interattiva reale (Leaflet + OpenStreetMap) per il widget mappa di Cargo Safe&Sound.
   Riceve i dati già calcolati da App.mapData() (stessi mock usati dagli altri widget)
   e si adatta al contenitore `.map` esistente senza alterarne dimensioni o posizione. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Popup, CircleMarker, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './FleetMap.css';
import { NAV_PATHS, NAV_FERRIES, NAV_ALT } from './navRoute';
import NavMap from './NavMap';

const TICK_MS = 2000;
const STEP = 0.0015; // frazione di percorso avanzata a ogni aggiornamento simulato
const MAX_F = 0.97;
/* vista navigatore: aggiornamento fitto e velocità da autostrada, così la mappa scorre sotto il camion */
const NAV_TICK_MS = 100;
const NAV_DEG_PER_TICK = 0.00003; // circa 25 m/s (90 km/h)
const NAV_ZOOM = 16;
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 19 20 12 16.5 5 20z" fill="currentColor"/></svg>';

const TRUCK = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><rect x="2" y="4.5" width="11.5" height="11.5" rx="1.8" opacity=".45"/><path fill-rule="evenodd" d="M14.5 8h2.9a1.5 1.5 0 0 1 1.2.6l2.6 3.4a1.5 1.5 0 0 1 .3.9V15a1 1 0 0 1-1 1h-6zM16 9.6v2.6h3.4l-1.7-2.3a.7.7 0 0 0-.55-.3z"/><path fill-rule="evenodd" d="M6.5 15.4a2.6 2.6 0 1 0 0 5.2a2.6 2.6 0 1 0 0-5.2zm0 1.7a.9.9 0 1 1 0 1.8a.9.9 0 1 1 0-1.8z"/><path fill-rule="evenodd" d="M17.5 15.4a2.6 2.6 0 1 0 0 5.2a2.6 2.6 0 1 0 0-5.2zm0 1.7a.9.9 0 1 1 0 1.8a.9.9 0 1 1 0-1.8z"/><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" d="M7.75 7.25v6M5.15 8.75l5.2 3M5.15 11.75l5.2-3"/></svg>';

/* geometria del percorso: lunghezze cumulative e interpolazione */
function measure(path) {
  const cum = [0];
  for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  return cum;
}
function project(path, cum, p) {
  let best = 0, bd = Infinity;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
    const t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0;
    const d = Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]);
    if (d < bd) { bd = d; best = (cum[i] + t * (cum[i + 1] - cum[i])) / cum[cum.length - 1]; }
  }
  return best;
}
function at(path, cum, f) {
  const total = cum[cum.length - 1], target = Math.max(0, Math.min(1, f)) * total;
  for (let i = 0; i < path.length - 1; i++) {
    if (target <= cum[i + 1] || i === path.length - 2) {
      const seg = cum[i + 1] - cum[i] || 1, t = Math.max(0, Math.min(1, (target - cum[i]) / seg));
      const a = path[i], b = path[i + 1];
      return { pt: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], idx: i };
    }
  }
  return { pt: path[path.length - 1], idx: path.length - 2 };
}

/* toglie dal tratto pieno la traversata in traghetto, che viene disegnata a parte */
function roads(id, pts) {
  const f = NAV_FERRIES[id];
  return f ? [pts.slice(0, f[0] + 1)].concat(pts.length > f[1] ? [pts.slice(f[1])] : []) : pts;
}

const iconCache = {};
function icon(cls, label, truck, off) {
  const o = off || [0, 0], key = cls + '|' + label + '|' + (truck ? 1 : 0) + '|' + o.join(',');
  if (!iconCache[key]) iconCache[key] = L.divIcon({ className: 'lf-icon', iconSize: [0, 0], iconAnchor: [-o[0], -o[1]], popupAnchor: o, html: '<span class="mk ' + cls + ' lf-mk">' + (truck ? TRUCK : '') + '<span>' + label + '</span></span>' });
  return iconCache[key];
}

/* segnaposti vicini: il più a rischio resta sul punto vero, gli altri si spostano nel primo posto libero */
const MK_W = 78, MK_H = 30; // ingombro di un segnaposto «🚚 24021» più 4 px di aria
const SLOTS = [[0, 0], [0, -MK_H], [0, MK_H], [MK_W, 0], [-MK_W, 0], [0, -2 * MK_H], [0, 2 * MK_H], [MK_W, -MK_H], [-MK_W, -MK_H], [MK_W, MK_H], [-MK_W, MK_H],
  [0, -3 * MK_H], [0, 3 * MK_H], [2 * MK_W, 0], [-2 * MK_W, 0], [MK_W, -2 * MK_H], [-MK_W, -2 * MK_H], [MK_W, 2 * MK_H], [-MK_W, 2 * MK_H]]; // anelli più larghi quando a zoom basso i posti vicini sono pieni
const RANK = { 'mk-high': 0, 'mk-mid': 1, 'mk-low': 2, 'mk-done': 3 };
function declutter(items) { // items: [{ id, p: [x, y] px, rank, w }] → { id: [dx, dy] }
  const placed = [], out = {};
  items.slice().sort((a, b) => a.rank - b.rank).forEach((it) => {
    const w = it.w || MK_W, slot = SLOTS.find(([dx, dy]) => placed.every((q) => Math.abs(it.p[0] + dx - q[0]) >= (w + q[2]) / 2 || Math.abs(it.p[1] + dy - q[1]) >= MK_H)) || [0, 0];
    placed.push([it.p[0] + slot[0], it.p[1] + slot[1], w]);
    out[it.id] = slot;
  });
  return out;
}

function Vehicles({ vehicles, stops = [], selId, mode, isNav }) {
  const map = useMap();
  const [, redo] = useState(0);
  useMapEvents({ zoomend: () => redo((n) => n + 1), viewreset: () => redo((n) => n + 1) });
  const z = map.getZoom();
  // le soste entrano nel calcolo per ultime: si spostano loro, mai i veicoli
  const off = isNav ? {} : declutter(vehicles.map((v) => {
    const pt = map.project(v.cur, z);
    return { id: v.id, p: [pt.x, pt.y], rank: v.id === selId ? -1 : (RANK[v.cls.split(' ')[0]] ?? 2), w: Math.max(MK_W, 34 + v.label.length * 7) }; // etichette lunghe (tempo all'arrivo) occupano più spazio
  }).concat(stops.map((st, k) => { const pt = map.project(st.ll, z); return { id: 's-' + k, p: [pt.x, pt.y], rank: 9 }; })));
  const lead = (ll, o) => <Polyline positions={[ll, map.unproject(map.project(ll, z).add(o), z)]} pathOptions={{ color: '#0B2545', weight: 1.5, opacity: 0.8 }} interactive={false} />;
  return stops.map((st, k) => {
    const o = off['s-' + k] || [0, 0];
    return <React.Fragment key={'s-' + k}>{o[0] || o[1] ? lead(st.ll, o) : null}<StopMarker st={st} mode={mode} off={o} /></React.Fragment>;
  }).concat(vehicles.map((v) => {
    const o = off[v.id] || [0, 0], moved = o[0] || o[1];
    const tip = moved ? map.unproject(map.project(v.cur, z).add(o), z) : null;
    return (
      <React.Fragment key={'v-' + v.id}>
        {moved ? <Polyline positions={[v.cur, tip]} pathOptions={{ color: '#0B2545', weight: 1.5, opacity: 0.8 }} interactive={false} /> : null}
        {moved ? <CircleMarker center={v.cur} radius={3.5} pathOptions={{ color: '#FFFFFF', weight: 1.5, fillColor: '#0B2545', fillOpacity: 1 }} interactive={false} /> : null}
        <VehicleMarker v={v} pos={v.cur} off={o} mode={mode} isNav={isNav} cls={v.cls + (v.id === selId && mode === 'map' ? ' mk-sel' : '')} />
      </React.Fragment>
    );
  }));
}
function navIcon() {
  if (!iconCache.__nav) iconCache.__nav = L.divIcon({ className: 'lf-icon', iconSize: [0, 0], html: '<span class="lf-nav-truck">' + ARROW + '</span>' });
  return iconCache.__nav;
}

function FitAndResize({ bounds, navCenter }) {
  const map = useMap();
  useEffect(() => {
    if (navCenter) map.setView(navCenter, NAV_ZOOM, { animate: false });
    else if (bounds.length) map.fitBounds(bounds, { padding: [24, 24], maxZoom: 9 });
    const el = map.getContainer();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => map.invalidateSize()) : null;
    if (ro) ro.observe(el);
    return () => { if (ro) ro.disconnect(); };
  }, []);
  return null;
}

// dashboard: la rotella scorre la pagina; Ctrl/⌘ + rotella (o pizzico sul trackpad) arriva a Leaflet e fa lo zoom
function WheelScrollsPage() {
  const map = useMap();
  useEffect(() => {
    const el = map.getContainer();
    const pass = (e) => { if (!e.ctrlKey && !e.metaKey) e.stopPropagation(); };
    el.addEventListener('wheel', pass, true);
    return () => el.removeEventListener('wheel', pass, true);
  }, [map]);
  return null;
}

function Recenter({ selId, posRef }) {
  const map = useMap();
  useEffect(() => {
    const p = selId && posRef.current[selId];
    if (p) map.flyTo(p, Math.max(map.getZoom(), 8), { duration: 0.8 });
  }, [selId]);
  return null;
}

function VehicleMarker({ v, pos, off, mode, cls, isNav }) {
  const map = useMap();
  const ref = useRef(null);
  useEffect(() => {
    const el = isNav && ref.current && ref.current.getElement();
    const a = el && el.querySelector('.lf-nav-truck');
    if (a) a.style.setProperty('--rot', (v.heading || 0) + 'deg');
  }, [v.heading, isNav]);
  const handlers = useMemo(() => ({
    click: () => {
      if (!isNav) map.flyTo(v.cur, Math.max(map.getZoom(), 8), { duration: 0.8 });
      if (mode === 'map' && v.pick) v.pick();
    }
  }), [v, mode, isNav]);
  const i = v.info;
  return (
    <Marker ref={ref} position={pos} icon={isNav ? navIcon() : icon(cls, v.label, true, off)} eventHandlers={handlers} title={v.aria} keyboard={true} zIndexOffset={isNav || cls.indexOf('mk-sel') >= 0 ? 3000 : 2000}>
      <Popup className="lf-popup" autoPan={false}>
        <div className="lf-pop">
          <p className="mono strong" style={{ fontSize: '15px' }}>{i.id}</p>
          <p className="small">{i.origin}{' \u2192 '}{i.dest}</p>
          <p className="xs muted">{'Veicolo '}<span className="mono">{i.vehicle}</span>{i.drvName || i.driver ? ' \u00b7 Conducente ' + (i.drvName || i.driver) : null}</p>
          <div className="actions" style={{ gap: '6px' }}><span className={`pill ${i.statusCls}`}>{i.status}</span>{i.riskLabel ? <span className={`pill ${i.riskCls}`}>{i.riskLabel}</span> : null}</div>
          <p className="small">{i.etaLabel}{' '}<span className="num strong">{i.eta}</span>{' '}<span className="xs muted">{i.status === 'Consegnato' ? null : i.delayTxt}</span></p>
          {v.moving ? <p className="xs muted">{'Posizione simulata in tempo reale'}</p> : null}
          {mode === 'dash' && v.pick ? <button type="button" className="btn btn-primary btn-sm" onClick={v.pick}>{'Apri dettaglio'}</button> : null}
        </div>
      </Popup>
    </Marker>
  );
}

function StopMarker({ st, mode, off }) {
  const map = useMap();
  const handlers = useMemo(() => ({
    click: () => {
      map.flyTo(st.ll, Math.max(map.getZoom(), 8), { duration: 0.8 });
      if (mode === 'map' && st.pick) st.pick();
    }
  }), [st, mode]);
  return (
    <Marker position={st.ll} icon={icon('mk-stop', 'Sosta', false, off)} eventHandlers={handlers} title={st.aria}>
      <Tooltip direction="top" offset={[0, -12]}>{st.name}</Tooltip>
    </Marker>
  );
}

export default function FleetMap({ data, mode = 'map', selId = null, variant = 'fleet', showStops = false, onLeft = null, pageScroll = false, paused = false, reroute = null }) {
  const geo = (data && data.geo) || [];
  const [tick, setTick] = useState(0);
  const posRef = useRef({});

  const isNav = variant === 'nav';
  useEffect(() => {
    if (paused) return; // camion fermo: la posizione resta dov'e' e riparte da li'
    const h = setInterval(() => setTick((t) => t + 1), isNav ? NAV_TICK_MS : TICK_MS);
    return () => clearInterval(h);
  }, [isNav, paused]);

  // ricalcolo simulato (solo navigatore): il tratto tra i due punti della A1 diventa la deviazione
  const alt = isNav && reroute && reroute.alt;
  const base = useMemo(() => geo.map((g0) => {
    const P = NAV_PATHS[g0.id], A = alt && P && NAV_ALT[g0.id];
    const g = P ? Object.assign({}, g0, { path: A ? P.slice(0, A.at).concat(A.via, P.slice(A.to + 1)) : P }) : g0; // il percorso segue le strade reali in tutte le mappe
    const cum = measure(g.path);
    const start = g.delivered ? 1 : g.waiting ? 0 : project(g.path, cum, g.pos);
    return Object.assign({}, g, { cum, start });
  }), [data, isNav, alt]);

  // se il camion ha gia' passato il bivio, la simulazione lo rimette 3 km prima dell'uscita
  useEffect(() => {
    const g = base[0], A = g && alt && NAV_ALT[g.id];
    if (!A) return;
    const d = g.start * g.cum[g.cum.length - 1];
    if (d + tick * NAV_DEG_PER_TICK > g.cum[A.at]) setTick(Math.max(0, Math.floor((g.cum[A.at] - 0.03 - d) / NAV_DEG_PER_TICK)));
  }, [alt]);

  const vehicles = base.map((g) => {
    const f = g.moving ? Math.min(MAX_F, g.start + tick * (isNav ? NAV_DEG_PER_TICK / g.cum[g.cum.length - 1] : STEP)) : g.start;
    const p = at(g.path, g.cum, f);
    const done = g.delivered ? g.path : f <= 0 ? [g.path[0], g.path[0]] : g.path.slice(0, p.idx + 1).concat([p.pt]);
    posRef.current[g.id] = p.pt;
    const a = g.path[p.idx], b = g.path[p.idx + 1] || a;
    // direzione di marcia in gradi da nord (la longitudine è accorciata dal coseno della latitudine)
    const heading = Math.atan2((b[1] - a[1]) * Math.cos(a[0] * Math.PI / 180), b[0] - a[0]) * 180 / Math.PI;
    return Object.assign({}, g, { cur: p.pt, done, heading, left: 1 - f });
  });

  // comunica quanta parte del percorso manca, a scatti di un decimillesimo, per aggiornare minuti e km
  const left = vehicles[0] ? Math.round(vehicles[0].left * 1e4) / 1e4 : null;
  useEffect(() => { if (onLeft && left != null) onLeft(left); }, [left]);

  const bounds = useMemo(() => {
    const b = [];
    base.forEach((g) => g.path.forEach((p) => b.push(p)));
    return b;
  }, [base]);

  // le soste si agganciano al percorso del loro viaggio, così non restano fuori strada
  const stops = (showStops ? ((data && data.stops) || []).filter((s) => s.ll) : []).map((st) => {
    const g = base.find((x) => x.id === st.ship);
    return g ? Object.assign({}, st, { ll: at(g.path, g.cum, project(g.path, g.cum, st.ll)).pt }) : st;
  });
  const navCenter = isNav && vehicles[0] ? vehicles[0].cur : null;
  // il navigatore usa una mappa vettoriale a parte; qui restano la simulazione del movimento e i dati
  if (isNav && vehicles[0]) {
    const v = vehicles[0], f = NAV_FERRIES[v.id], A = reroute && NAV_ALT[v.id];
    const rr = A ? { label: reroute.label, haz: A.haz, via: alt ? A.via : null, avoid: alt ? NAV_PATHS[v.id].slice(A.at, A.to + 1) : null } : null;
    return (
      <div className="lf-map" role="region" aria-label={data ? data.aria : 'Mappa'}>
        <NavMap pos={v.cur} heading={v.heading} ahead={roads(v.id, v.path)} done={roads(v.id, v.done)} ferry={f ? v.path.slice(f[0], f[1] + 1) : null} stops={stops} rr={rr} />
      </div>
    );
  }

  return (
    <div className="lf-map" role="region" aria-label={data ? data.aria : 'Mappa'}>
      <MapContainer center={navCenter || [42.6, 12.5]} zoom={isNav ? 12 : 5} minZoom={4} maxZoom={17} preferCanvas={true} zoomControl={!isNav} dragging={!isNav} scrollWheelZoom={isNav ? 'center' : true} doubleClickZoom={isNav ? 'center' : true} touchZoom={isNav ? 'center' : true} style={{ width: '100%', height: '100%' }}>
        {/* OSM richiede un Referer valido (tile usage policy): lo forziamo anche se la pagina usa no-referrer */}
        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" referrerPolicy="strict-origin-when-cross-origin" attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors' maxZoom={19} />
        <FitAndResize bounds={bounds} navCenter={navCenter} />
        <Recenter selId={selId} posRef={posRef} />
        {mode === 'dash' || pageScroll ? <WheelScrollsPage /> : null}
        {vehicles.map((v) => (
          <React.Fragment key={'r-' + v.id}>
            <Polyline positions={roads(v.id, v.path)} pathOptions={{ color: '#FFFFFF', weight: isNav ? 10 : variant === 'route' ? 7 : 6, opacity: 0.95 }} interactive={false} />
            <Polyline positions={roads(v.id, v.path)} pathOptions={{ color: isNav ? '#117A8B' : '#4B5D70', weight: isNav ? 7 : 2, dashArray: isNav ? undefined : '4 5', opacity: isNav ? 1 : 0.9 }} interactive={false} />
            <Polyline positions={roads(v.id, v.done)} pathOptions={{ color: isNav ? '#9FB2BF' : variant === 'route' ? '#117A8B' : v.color, weight: isNav ? 7 : v.id === selId ? 5.5 : variant === 'route' ? 4.5 : 4, opacity: 1 }} interactive={false} />
          </React.Fragment>
        ))}
        {vehicles.filter((v) => NAV_FERRIES[v.id]).map((v) => (
          <Polyline key={'f-' + v.id} positions={v.path.slice(NAV_FERRIES[v.id][0], NAV_FERRIES[v.id][1] + 1)} pathOptions={{ color: '#0E4F68', weight: 3.5, dashArray: '1 9', lineCap: 'round', opacity: 1 }}>
            <Tooltip permanent={true} direction="center" className="lf-ferry">Traghetto</Tooltip>
          </Polyline>
        ))}
        {variant === 'route' ? vehicles.map((v) => [v.path[0], v.path[v.path.length - 1]].map((p, k) => (
          <CircleMarker key={'c-' + v.id + k} center={p} radius={5} pathOptions={{ color: '#0B2545', weight: 2, fillColor: '#FFFFFF', fillOpacity: 1 }}>
            <Tooltip direction={k ? 'right' : 'left'} permanent={true} className="lf-city">{k ? v.info.destCity : v.info.originCity}</Tooltip>
          </CircleMarker>
        ))) : null}
        <Vehicles vehicles={vehicles} stops={stops} selId={selId} mode={mode} isNav={isNav} />
      </MapContainer>
    </div>
  );
}
