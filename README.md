# Kündigungsfrist nach Schweizer OR

Kleine JavaScript-Bibliothek und Webseite, die den letzten Tag eines Arbeitsverhältnisses nach Art. 335b und 335c OR berechnet. Ohne Abhängigkeiten, läuft im Browser und in Node.js.

Webseite: https://danieltribaldos.github.io/kuendigungsfrist-rechner/

## Was berechnet wird

- **Probezeit:** Kündigung mit sieben Tagen Frist, wenn der Zugang in die Probezeit fällt (Art. 335b Abs. 1 OR). Probezeit 0 bis 3 Monate, gesetzlich 1 Monat.
- **Dienstjahr:** bestimmt am Tag des Zugangs. Das zweite Dienstjahr beginnt am ersten Jahrestag des Eintritts.
- **Frist:** 1 Monat im ersten Dienstjahr, 2 Monate im zweiten bis neunten, 3 Monate ab dem zehnten, jeweils auf Monatsende (Art. 335c Abs. 1 OR). Optional eine vertragliche Frist von 1 bis 12 Monaten.

## Was nicht berechnet wird

- Sperrfristen nach Art. 336c OR (Krankheit, Unfall, Schwangerschaft, Dienstpflicht)
- Verlängerung um den Urlaub des andern Elternteils (Art. 335c Abs. 3 OR)
- Verlängerung der Probezeit nach Art. 335b Abs. 3 OR
- andere Endtermine als das Monatsende, Fristen unter einem Monat per Gesamtarbeitsvertrag
- Kündigung vor Stellenantritt

Das Ergebnis enthält dazu passende Hinweise.

## Verwendung

```js
import { berechneKuendigung } from './kuendigungsfrist.js';

const r = berechneKuendigung({
  eintritt: '2026-02-01',  // erster Arbeitstag
  zugang: '2027-02-01',    // Tag, an dem die Kündigung ankommt
  probezeitMonate: 1,      // 0 bis 3, Standard 1
  fristMonate: null,       // vertragliche Frist in Monaten oder null für das Gesetz
});

// r = {
//   phase: 'nach Probezeit',
//   dienstjahr: 2,
//   probezeitEnde: '2026-02-28',
//   frist: '2 Monate auf Monatsende',
//   ende: '2027-04-30',
//   hinweise: [ ... ]
// }
```

Ungültige Eingaben (Zugang vor Eintritt, Probezeit über drei Monate, Frist unter einem Monat, unmögliches Datum) lösen einen Fehler mit deutscher Meldung aus.

### Datumsregeln

- Monate werden kalendertreu gezählt. Fehlt der Tag im Zielmonat (31. Februar), gilt der erste Tag des Folgemonats. Eintritt am 31. Januar: Probezeit bis 28. Februar.
- Eintritt am 29. Februar: das zweite Dienstjahr beginnt am 1. März des Folgejahres.
- Alle Daten werden in UTC verarbeitet, damit Zeitzonen und Sommerzeit das Ergebnis nicht verschieben.

## Tests

```
node --test test.mjs
```

Node.js 18 oder neuer. Die Tests decken Jahrestage, das neunte und zehnte Dienstjahr, Probezeiten von 0 bis 3 Monaten, den 29. Februar, Eintritte am 31. eines Monats, den Jahreswechsel und Fehlerfälle ab.

## Rechtsgrundlage

Obligationenrecht (SR 220), Art. 335a, 335b, 335c, 336c, Stand 1. Oktober 2026: https://www.fedlex.admin.ch/eli/cc/27/317_321_377/de

Allgemeine Information, keine Rechtsberatung im Einzelfall.

## Lizenz und Autor

MIT-Lizenz, siehe `LICENSE`. Erstellt von Daniel Tribaldos, Triana Treuhand AG, Zug. Fehler und Vorschläge bitte als Issue melden.
