// @ts-nocheck
/* Navigatore stile auto: mappa vettoriale (MapLibre + OpenFreeMap) inclinata, che ruota nella direzione
   di marcia con il camion fermo in basso al centro. I nomi sulla mappa restano sempre dritti. */
import React, { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 19 20 12 16.5 5 20z" fill="currentColor"/></svg>';
/* da uno o più tratti [lat, lng] a GeoJSON [lng, lat] */
const lines = (x) => ({ type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: (x.length && Array.isArray(x[0][0]) ? x : [x]).map((l) => l.map((p) => [p[1], p[0]])) } });

export default function NavMap({ pos, heading, ahead, done, ferry, stops }) {
  const box = useRef(null);
  const st = useRef({ map: null, ready: false, truck: null, zoom: 16, bearing: heading || 0 });

  useEffect(() => {
    const s = st.current;
    const map = new maplibregl.Map({ container: box.current, style: 'https://tiles.openfreemap.org/styles/liberty', center: [pos[1], pos[0]], zoom: s.zoom, pitch: 58, bearing: s.bearing, interactive: false, attributionControl: { compact: true } });
    s.map = map;
    map.on('load', () => {
      const label = (map.getStyle().layers.find((l) => l.type === 'symbol') || {}).id; // il percorso sta sotto i nomi
      const round = { 'line-cap': 'round', 'line-join': 'round' };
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
    });
    // la rotella ingrandisce attorno al camion, senza far scorrere la pagina
    const wheel = (e) => { e.preventDefault(); s.zoom = Math.max(12, Math.min(18, s.zoom - e.deltaY * 0.004)); };
    box.current.addEventListener('wheel', wheel, { passive: false });
    return () => { s.ready = false; map.remove(); };
  }, []);

  useEffect(() => {
    const s = st.current;
    if (!s.ready) return;
    s.bearing += ((((heading - s.bearing) % 360) + 540) % 360 - 180) * 0.15; // gira piano e per la via più breve
    s.map.getSource('done').setData(lines(done));
    s.truck.setLngLat([pos[1], pos[0]]);
    // il margine in alto sposta il camion nella parte bassa del riquadro
    s.map.easeTo({ center: [pos[1], pos[0]], bearing: s.bearing, zoom: s.zoom, padding: { top: box.current.clientHeight * 0.45 }, duration: 120, easing: (t) => t });
  }, [pos[0], pos[1]]);

  const zoomBy = (d) => () => { st.current.zoom = Math.max(12, Math.min(18, st.current.zoom + d)); };
  return (
    <React.Fragment>
      <div ref={box} style={{ width: '100%', height: '100%' }} />
      <div className="lf-navzoom"><button type="button" onClick={zoomBy(1)} aria-label="Ingrandisci la mappa">+</button><button type="button" onClick={zoomBy(-1)} aria-label="Rimpicciolisci la mappa">−</button></div>
    </React.Fragment>
  );
}
