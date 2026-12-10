// Kündigungsfrist nach Schweizer Obligationenrecht (Art. 335b und 335c OR)
// Reine Funktionen ohne Abhängigkeiten, laufen im Browser und in Node.js.
// Daten als Zeichenketten im Format JJJJ-MM-TT, intern als UTC-Datum.
// Lizenz: MIT. Autor: Daniel Tribaldos.

const TAG_MS = 24 * 60 * 60 * 1000;

export function parseDatum(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(text || '').trim());
  if (!m) throw new Error('Ungültiges Datum: ' + text);
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (d.getUTCMonth() !== +m[2] - 1) throw new Error('Ungültiges Datum: ' + text);
  return d;
}

export function formatIso(d) {
  return d.toISOString().slice(0, 10);
}

export function plusTage(d, n) {
  return new Date(d.getTime() + n * TAG_MS);
}

// Gleicher Kalendertag n Monate später. Gibt es diesen Tag im Zielmonat nicht
// (z. B. 31. Februar), gilt der erste Tag des Folgemonats.
export function gleicherTagNachMonaten(d, n) {
  const jahr = d.getUTCFullYear();
  const monat = d.getUTCMonth() + n;
  const tag = d.getUTCDate();
  const ziel = new Date(Date.UTC(jahr, monat, 1));
  const letzterTag = new Date(Date.UTC(ziel.getUTCFullYear(), ziel.getUTCMonth() + 1, 0)).getUTCDate();
  if (tag > letzterTag) return new Date(Date.UTC(ziel.getUTCFullYear(), ziel.getUTCMonth() + 1, 1));
  return new Date(Date.UTC(ziel.getUTCFullYear(), ziel.getUTCMonth(), tag));
}

export function monatsende(jahr, monatIndex) {
  return new Date(Date.UTC(jahr, monatIndex + 1, 0));
}

// Dienstjahr am Stichtag: 1 im ersten Jahr ab Eintritt, 2 ab dem ersten Jahrestag usw.
export function dienstjahr(eintritt, stichtag) {
  let n = 1;
  while (gleicherTagNachMonaten(eintritt, 12 * n) <= stichtag) n++;
  return n;
}

// Letzter Tag der Probezeit: Eintritt plus Probezeitmonate, minus ein Tag.
export function probezeitEnde(eintritt, monate) {
  return plusTage(gleicherTagNachMonaten(eintritt, monate), -1);
}

export function gesetzlicheFristMonate(dj) {
  if (dj <= 1) return 1;
  if (dj <= 9) return 2;
  return 3;
}

// Hauptfunktion.
// eintritt, zugang: 'JJJJ-MM-TT'
// probezeitMonate: 0 bis 3 (Gesetz: 1, Art. 335b Abs. 1; 0 = keine Probezeit vereinbart)
// fristMonate: vertraglich vereinbarte Frist in Monaten auf Monatsende, sonst null
export function berechneKuendigung({ eintritt, zugang, probezeitMonate = 1, fristMonate = null }) {
  const e = parseDatum(eintritt);
  const z = parseDatum(zugang);
  if (z < e) {
    throw new Error('Der Zugang liegt vor dem Stellenantritt. Diesen Sonderfall berechnet das Werkzeug nicht.');
  }
  if (!Number.isInteger(probezeitMonate) || probezeitMonate < 0 || probezeitMonate > 3) {
    throw new Error('Die Probezeit darf höchstens drei Monate dauern (Art. 335b Abs. 2 OR).');
  }
  if (fristMonate !== null && (!Number.isInteger(fristMonate) || fristMonate < 1 || fristMonate > 12)) {
    throw new Error('Die vertragliche Frist muss eine ganze Zahl von 1 bis 12 Monaten sein. Kürzere Fristen sind nur per Gesamtarbeitsvertrag im ersten Dienstjahr möglich (Art. 335c Abs. 2 OR).');
  }

  const hinweise = [];
  const dj = dienstjahr(e, z);

  if (probezeitMonate > 0) {
    const pEnde = probezeitEnde(e, probezeitMonate);
    if (z <= pEnde) {
      hinweise.push('Kündigung in der Probezeit: Frist sieben Tage, kein Monatsende nötig (Art. 335b Abs. 1 OR).');
      hinweise.push('Hat sich die Probezeit wegen Krankheit, Unfall oder einer gesetzlichen Pflicht verlängert, gilt das verlängerte Ende (Art. 335b Abs. 3 OR).');
      return {
        phase: 'probezeit',
        dienstjahr: dj,
        probezeitEnde: formatIso(pEnde),
        frist: '7 Tage',
        ende: formatIso(plusTage(z, 7)),
        hinweise,
      };
    }
  }

  const gesetzlich = gesetzlicheFristMonate(dj);
  const monate = fristMonate ?? gesetzlich;
  if (fristMonate !== null && fristMonate !== gesetzlich) {
    hinweise.push('Vertragliche Frist von ' + fristMonate + ' Monaten statt gesetzlich ' + gesetzlich + '. Sie muss schriftlich vereinbart sein und für beide Seiten gleich lang (Art. 335a und 335c Abs. 2 OR).');
  }
  hinweise.push('Kündigt der Arbeitgeber, prüfen Sie die Sperrfristen bei Krankheit, Unfall, Schwangerschaft und Militärdienst (Art. 336c OR). Dieses Werkzeug berücksichtigt sie nicht.');

  const ende = monatsende(z.getUTCFullYear(), z.getUTCMonth() + monate);
  return {
    phase: 'nach Probezeit',
    dienstjahr: dj,
    probezeitEnde: probezeitMonate > 0 ? formatIso(probezeitEnde(e, probezeitMonate)) : null,
    frist: monate + (monate === 1 ? ' Monat' : ' Monate') + ' auf Monatsende',
    ende: formatIso(ende),
    hinweise,
  };
}
