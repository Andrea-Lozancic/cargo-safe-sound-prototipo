// @ts-nocheck
/* Mappa interattiva reale (Leaflet + OpenStreetMap) per il widget mappa di Cargo Safe&Sound.
   Riceve i dati già calcolati da App.mapData() (stessi mock usati dagli altri widget)
   e si adatta al contenitore `.map` esistente senza alterarne dimensioni o posizione. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Popup, CircleMarker, Tooltip, ZoomControl, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './FleetMap.css';

const TICK_MS = 2000;
const STEP = 0.0015; // frazione di percorso avanzata a ogni aggiornamento simulato
const MAX_F = 0.97;

const TRUCK = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6h12v10H2z"/><path d="M14 9h4l4 4v3h-8z"/><circle cx="6" cy="17" r="2"/><circle cx="18" cy="17" r="2"/></svg>';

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

const iconCache = {};
function icon(cls, label, truck) {
  const key = cls + '|' + label + '|' + (truck ? 1 : 0);
  if (!iconCache[key]) iconCache[key] = L.divIcon({ className: 'lf-icon', iconSize: [0, 0], html: '<span class="mk ' + cls + ' lf-mk">' + (truck ? TRUCK : '') + '<span>' + label + '</span></span>' });
  return iconCache[key];
}
function navIcon() {
  if (!iconCache.__nav) iconCache.__nav = L.divIcon({ className: 'lf-icon', iconSize: [0, 0], html: '<span class="lf-nav-truck">' + TRUCK + '</span>' });
  return iconCache.__nav;
}

function FitAndResize({ bounds, navCenter }) {
  const map = useMap();
  useEffect(() => {
    if (navCenter) map.setView(navCenter, 12, { animate: false });
    else if (bounds.length) map.fitBounds(bounds, { padding: [24, 24], maxZoom: 9 });
    const el = map.getContainer();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => map.invalidateSize()) : null;
    if (ro) ro.observe(el);
    return () => { if (ro) ro.disconnect(); };
  }, []);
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

function VehicleMarker({ v, pos, mode, cls, isNav }) {
  const map = useMap();
  const handlers = useMemo(() => ({
    click: () => {
      map.flyTo(v.cur, Math.max(map.getZoom(), isNav ? 13 : 8), { duration: 0.8 });
      if (mode === 'map' && v.pick) v.pick();
    }
  }), [v, mode, isNav]);
  const i = v.info;
  return (
    <Marker position={pos} icon={isNav ? navIcon() : icon(cls, v.label, true)} eventHandlers={handlers} title={v.aria} keyboard={true} zIndexOffset={isNav || cls.indexOf('mk-sel') >= 0 ? 1000 : 0}>
      <Popup className="lf-popup" autoPan={false}>
        <div className="lf-pop">
          <p className="mono strong" style={{ fontSize: '15px' }}>{i.id}</p>
          <p className="small">{i.origin}{' \u2192 '}{i.dest}</p>
          <p className="xs muted">{'Veicolo '}<span className="mono">{i.vehicle}</span>{' \u00b7 Autista '}{i.driver}</p>
          <div className="actions" style={{ gap: '6px' }}><span className={`pill ${i.statusCls}`}>{i.status}</span><span className={`pill ${i.riskCls}`}>{i.riskLabel}</span></div>
          <p className="small">{i.etaLabel}{' '}<span className="num strong">{i.eta}</span>{' '}<span className="xs muted">{i.delayTxt}</span></p>
          {v.moving ? <p className="xs muted">{'Posizione simulata in tempo reale'}</p> : null}
          {mode === 'dash' && v.pick ? <button type="button" className="btn btn-primary btn-sm" onClick={v.pick}>{'Apri dettaglio'}</button> : null}
        </div>
      </Popup>
    </Marker>
  );
}

function StopMarker({ st, mode }) {
  const map = useMap();
  const handlers = useMemo(() => ({
    click: () => {
      map.flyTo(st.ll, Math.max(map.getZoom(), 8), { duration: 0.8 });
      if (mode === 'map' && st.pick) st.pick();
    }
  }), [st, mode]);
  return (
    <Marker position={st.ll} icon={icon('mk-stop', 'Sosta', false)} eventHandlers={handlers} title={st.aria}>
      <Tooltip direction="top" offset={[0, -12]}>{st.name}</Tooltip>
    </Marker>
  );
}

export default function FleetMap({ data, mode = 'map', selId = null, variant = 'fleet', showStops = false }) {
  const geo = (data && data.geo) || [];
  const [tick, setTick] = useState(0);
  const posRef = useRef({});

  useEffect(() => {
    const h = setInterval(() => setTick((t) => t + 1), TICK_MS);
    return () => clearInterval(h);
  }, []);

  const base = useMemo(() => geo.map((g) => {
    const cum = measure(g.path);
    const start = g.delivered ? 1 : g.waiting ? 0 : project(g.path, cum, g.pos);
    return Object.assign({}, g, { cum, start });
  }), [data]);

  const vehicles = base.map((g) => {
    const f = g.moving ? Math.min(MAX_F, g.start + tick * STEP) : g.start;
    const p = at(g.path, g.cum, f);
    const done = g.delivered ? g.path : f <= 0 ? [g.path[0], g.path[0]] : g.path.slice(0, p.idx + 1).concat([p.pt]);
    posRef.current[g.id] = p.pt;
    return Object.assign({}, g, { cur: p.pt, done });
  });

  const bounds = useMemo(() => {
    const b = [];
    base.forEach((g) => g.path.forEach((p) => b.push(p)));
    return b;
  }, [base]);

  const stops = showStops ? ((data && data.stops) || []).filter((s) => s.ll) : [];
  const isNav = variant === 'nav';
  const navCenter = isNav && vehicles[0] ? vehicles[0].cur : null;

  return (
    <div className="lf-map" role="region" aria-label={data ? data.aria : 'Mappa'}>
      <MapContainer center={navCenter || [42.6, 12.5]} zoom={isNav ? 12 : 5} minZoom={4} maxZoom={17} preferCanvas={true} zoomControl={!isNav} scrollWheelZoom={mode === 'map' || isNav} style={{ width: '100%', height: '100%' }}>
        {isNav ? <ZoomControl position="topright" /> : null}
        {/* OSM richiede un Referer valido (tile usage policy): lo forziamo anche se la pagina usa no-referrer */}
        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" referrerPolicy="strict-origin-when-cross-origin" attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors' maxZoom={19} />
        <FitAndResize bounds={bounds} navCenter={navCenter} />
        <Recenter selId={selId} posRef={posRef} />
        {vehicles.map((v) => (
          <React.Fragment key={'r-' + v.id}>
            <Polyline positions={v.path} pathOptions={{ color: '#FFFFFF', weight: isNav ? 10 : variant === 'route' ? 7 : 6, opacity: 0.95 }} interactive={false} />
            <Polyline positions={v.path} pathOptions={{ color: isNav ? '#F2A33A' : '#4B5D70', weight: isNav ? 5 : 2, dashArray: isNav ? undefined : '4 5', opacity: 0.9 }} interactive={false} />
            <Polyline positions={v.done} pathOptions={{ color: isNav || variant === 'route' ? '#117A8B' : v.color, weight: isNav ? 6 : v.id === selId ? 5.5 : variant === 'route' ? 4.5 : 4, opacity: 1 }} interactive={false} />
          </React.Fragment>
        ))}
        {variant === 'route' ? vehicles.map((v) => [v.path[0], v.path[v.path.length - 1]].map((p, k) => (
          <CircleMarker key={'c-' + v.id + k} center={p} radius={5} pathOptions={{ color: '#0B2545', weight: 2, fillColor: '#FFFFFF', fillOpacity: 1 }}>
            <Tooltip direction={k ? 'right' : 'left'} permanent={true} className="lf-city">{k ? v.info.destCity : v.info.originCity}</Tooltip>
          </CircleMarker>
        ))) : null}
        {stops.map((st, k) => <StopMarker key={'s-' + k} st={st} mode={mode} />)}
        {vehicles.map((v) => <VehicleMarker key={'v-' + v.id} v={v} pos={v.cur} mode={mode} isNav={isNav} cls={v.cls + (v.id === selId && mode === 'map' ? ' mk-sel' : '')} />)}
      </MapContainer>
    </div>
  );
}
