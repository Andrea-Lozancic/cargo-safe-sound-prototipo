# Cargo Safe&Sound — prototipo interattivo (React)

Versione React del prototipo realizzato in Claude Design. Logica, schermate, 5 profili demo e dati dimostrativi sono gli stessi.

Revisione: termini allineati alle consegne (viaggio, conducente, committente, centrale operativa, alert), personas Nelo Popescu (conducente) e Maria Rossi (responsabile della sicurezza), alert di previsione sul carico AL-3305 con azioni proposte, conferma del conducente sullo schermo di bordo, registro del viaggio, Assistente e supporto h24.

## File

| File | Contenuto |
|---|---|
| `src/App.tsx` | Tutto il prototipo: stato, logica e interfaccia (un unico componente React) |
| `src/styles.css` | Stili e font (Manrope, Inter, JetBrains Mono da Google Fonts) |
| `src/assets.ts` | Immagini incorporate: mappa d'Italia, 7 mappe da navigatore, foto del login |
| `src/main.tsx`, `index.html`, `vite.config.ts`, `package.json` | Solo per l'avvio in locale |

## Portarlo in Figma Make

1. In Figma crea un nuovo file **Make** e apri l'**editor del codice**.
2. Sostituisci il contenuto di `App.tsx` con quello di `src/App.tsx`.
3. Crea accanto ad `App.tsx` due file, `styles.css` e `assets.ts`, e incolla dentro il contenuto dei file omonimi.
   `assets.ts` è grande (circa 650 KB) perché contiene le immagini: l'incolla può richiedere qualche secondo.
4. Apri l'anteprima. Se gli stili non vengono applicati, incolla il contenuto di `styles.css` nel foglio di stile globale del progetto Make (es. `styles/globals.css`) e togli la riga `import './styles.css';` da `App.tsx`.

Accesso demo: `demo@cargosafesound.it` (o l'email di uno dei profili) con password `Demo2026!`, oppure i pulsanti "Account di prova".

## Avvio in locale

```bash
npm install
npm run dev
```
