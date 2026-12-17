// @ts-nocheck
/* Navigatore stile auto: mappa vettoriale (MapLibre + OpenFreeMap) inclinata, che ruota nella direzione
   di marcia con il camion fermo in basso al centro. I nomi sulla mappa restano sempre dritti. */
import React, { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 19 20 12 16.5 5 20z" fill="currentColor"/></svg>';
/* da uno o più tratti [lat, lng] a GeoJSON [lng, lat] */
const EMPTY = { type: 'FeatureCollection', features: [] };
const lines = (x) => ({ type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: (x.length && Array.isArray(x[0][0]) ? x : [x]).map((l) => l.map((p) => [p[1], p[0]])) } });

export default function NavMap({ pos, heading, ahead, done, ferry, stops, rr }) {
  const box = useRef(null);
  const st = useRef({ map: null, ready: false, truck: null, zoom: 16, bearing: heading || 0 });
  const cur = useRef({});
  cur.current = { pos, ahead, rr };

  /* ricalcolo simulato: tratto evitato, segnale sul punto del problema e panoramica del nuovo percorso */
  const showRr = (anim) => {
    const s = st.current, map = s.map, { ahead: a, rr: r } = cur.current;
    map.getSource('ahead').setData(lines(a));
    map.getSource('avoid').setData(r && r.avoid ? lines(r.avoid) : EMPTY);
    if (s.haz) { s.haz.remove(); s.haz = null; }
    if (r) {
      const el = document.createElement('span');
      el.className = 'nv-haz'; el.textContent = r.label;
      s.haz = new maplibregl.Marker({ element: el }).setLngLat([r.haz[1], r.haz[0]]).addTo(map);
      el.setAttribute('aria-label', 'Problema sul percorso: ' + r.label);
    }
    if (!anim || !r || !r.via) return; // la panoramica parte quando il nuovo percorso e' pronto
    const b = new maplibregl.LngLatBounds();
    r.via.concat([r.haz]).forEach((q) => b.extend([q[1], q[0]]));
    s.over = true; clearTimeout(s.ot);
    // MapLibre toglie dallo zoom il margine della guida (45% in alto): lo compensiamo, lasciando spazio al banner
    const e = map.getPadding();
    const cam = map.cameraForBounds(b, { padding: { top: 110 - e.top, bottom: 56 - e.bottom, left: 36 - e.left, right: 36 - e.right }, offset: [(e.left - e.right) / 2, (e.top - e.bottom) / 2], bearing: 0, maxZoom: 13 });
    if (cam) map.easeTo(Object.assign(cam, { pitch: 0, padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: 1200 }));
    // dopo la panoramica torna a seguire il camion
    s.ot = setTimeout(() => {
      const q = cur.current.pos;
      map.easeTo({ center: [q[1], q[0]], bearing: s.bearing, zoom: s.zoom, pitch: 58, padding: { top: box.current.clientHeight * 0.45 }, duration: 1000 });
      s.ot = setTimeout(() => { s.over = false; }, 1000);
    }, 6000);
  };

  useEffect(() => {
    const s = st.current;
    const map = new maplibregl.Map({ container: box.current, style: 'https://tiles.openfreemap.org/styles/liberty', center: [pos[1], pos[0]], zoom: s.zoom, pitch: 58, bearing: s.bearing, interactive: false, attributionControl: { compact: true } });
    s.map = map;
    map.on('load', () => {
      const label = (map.getStyle().layers.find((l) => l.type === 'symbol') || {}).id; // il percorso sta sotto i nomi
      const round = { 'line-cap': 'round', 'line-join': 'round' };
      map.addSource('avoid', { type: 'geojson', data: EMPTY });
      map.addLayer({ id: 'avoid', type: 'line', source: 'avoid', layout: round, paint: { 'line-color': '#C2410C', 'line-width': 7, 'line-dasharray': [1, 1.4] } }, label);
      map.addSource('ahead', { type: 'geojson', data: lines(ahead) });
      map.addSource('done', { type: 'geojson', data: lines(done) });
      map.addLayer({ id: 'ahead-b', type: 'line', source: 'ahead', layout: round, paint: { 'line-color': '#FFFFFF', 'line-width': 13 } }, label);
      map.addLayer({ id: 'ahead', type: 'line', source: 'ahead', layout: round, paint: { 'line-color': '#117A8B', 'line-width': 9 } }, label);
      map.addLayer({ id: 'done', type: 'line', source: 'done', layout: round, paint: { 'line-color': '#9FB2BF', 'line-width': 9 } }, label);
      if (ferry) {
        map.addSource('ferry', { type: 'geojson', data: lines(ferry) });
        map.addLayer({ id: 'ferry', type: 'line', source: 'ferry', layout: round, paint: { 'line-color': '#0E4F68', 'line-width': 4, 'line-dasharray': [0.1, 2.5] } }, label);
      }
      stops.forEach((x) => {
        const el = document.createElement('span');
        el.className = 'nv-stop'; el.textContent = 'Sosta'; el.title = x.name || '';
        new maplibregl.Marker({ element: el }).setLngLat([x.ll[1], x.ll[0]]).addTo(map);
        el.setAttribute('aria-label', 'Sosta consigliata' + (x.name ? ': ' + x.name : '')); // addTo mette «Map marker»
      });
      const el = document.createElement('span');
      el.className = 'nv-truck'; el.innerHTML = ARROW;
      s.truck = new maplibregl.Marker({ element: el }).setLngLat([pos[1], pos[0]]).addTo(map);
      el.setAttribute('aria-label', 'Posizione del veicolo');
      s.ready = true;
      showRr(!!s.pend); // ricalcolo arrivato mentre la mappa caricava: panoramica ora
    });
    // la rotella ingrandisce attorno al camion, senza far scorrere la pagina
    const wheel = (e) => { e.preventDefault(); s.zoom = Math.max(12, Math.min(18, s.zoom - e.deltaY * 0.004)); };
    box.current.addEventListener('wheel', wheel, { passive: false });
    return () => { s.ready = false; clearTimeout(s.ot); map.remove(); };
  }, []);

  useEffect(() => {
    const s = st.current;
    if (!s.ready) return;
    s.bearing += ((((heading - s.bearing) % 360) + 540) % 360 - 180) * 0.15; // gira piano e per la via più breve
    s.map.getSource('done').setData(lines(done));
    s.truck.setLngLat([pos[1], pos[0]]);
    if (s.over) return; // durante la panoramica la mappa resta ferma
    // il margine in alto sposta il camion nella parte bassa del riquadro
    s.map.easeTo({ center: [pos[1], pos[0]], bearing: s.bearing, zoom: s.zoom, padding: { top: box.current.clientHeight * 0.45 }, duration: 120, easing: (t) => t });
  }, [pos[0], pos[1]]);

  const rrKey = rr ? rr.label + (rr.via ? '+' : '') : '';
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; } // all'apertura si disegna e basta, senza panoramica
    if (st.current.ready) showRr(true); else st.current.pend = true;
  }, [rrKey]);

  const zoomBy = (d) => () => { st.current.zoom = Math.max(12, Math.min(18, st.current.zoom + d)); };
  return (
    <React.Fragment>
      <div ref={box} style={{ width: '100%', height: '100%' }} />
      <div className="lf-navzoom"><button type="button" onClick={zoomBy(1)} aria-label="Ingrandisci la mappa">+</button><button type="button" onClick={zoomBy(-1)} aria-label="Rimpicciolisci la mappa">−</button></div>
    </React.Fragment>
  );
}
