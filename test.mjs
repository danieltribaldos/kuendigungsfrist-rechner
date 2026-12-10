// Tests: node --test test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { berechneKuendigung, dienstjahr, parseDatum, probezeitEnde, formatIso } from './kuendigungsfrist.js';

const k = (args) => berechneKuendigung(args);

test('erstes Dienstjahr: ein Monat auf Monatsende', () => {
  const r = k({ eintritt: '2026-02-01', zugang: '2027-01-29' });
  assert.equal(r.dienstjahr, 1);
  assert.equal(r.ende, '2027-02-28');
});

test('Jahrestag erreicht: zweites Dienstjahr, zwei Monate', () => {
  const r = k({ eintritt: '2026-02-01', zugang: '2027-02-01' });
  assert.equal(r.dienstjahr, 2);
  assert.equal(r.ende, '2027-04-30');
});

test('neuntes Dienstjahr: zwei Monate', () => {
  const r = k({ eintritt: '2017-03-01', zugang: '2026-02-28' });
  assert.equal(r.dienstjahr, 9);
  assert.equal(r.ende, '2026-04-30');
});

test('zehntes Dienstjahr: drei Monate', () => {
  const r = k({ eintritt: '2017-03-01', zugang: '2026-03-01' });
  assert.equal(r.dienstjahr, 10);
  assert.equal(r.ende, '2026-06-30');
});

test('Zugang am letzten Tag des Monats reicht für das nächste Monatsende', () => {
  const r = k({ eintritt: '2026-02-01', zugang: '2026-05-31' });
  assert.equal(r.ende, '2026-06-30');
});

test('Probezeit: sieben Tage ab Zugang', () => {
  const r = k({ eintritt: '2027-01-04', zugang: '2027-01-20' });
  assert.equal(r.phase, 'probezeit');
  assert.equal(r.probezeitEnde, '2027-02-03');
  assert.equal(r.ende, '2027-01-27');
});

test('verlängerte Probezeit von drei Monaten', () => {
  const r = k({ eintritt: '2027-01-04', zugang: '2027-03-30', probezeitMonate: 3 });
  assert.equal(r.phase, 'probezeit');
  assert.equal(r.probezeitEnde, '2027-04-03');
  assert.equal(r.ende, '2027-04-06');
});

test('erster Tag nach der Probezeit: Monatsfrist', () => {
  const r = k({ eintritt: '2027-01-04', zugang: '2027-02-04' });
  assert.equal(r.phase, 'nach Probezeit');
  assert.equal(r.ende, '2027-03-31');
});

test('Eintritt am 31. Januar: Probezeit endet am 28. Februar', () => {
  assert.equal(formatIso(probezeitEnde(parseDatum('2027-01-31'), 1)), '2027-02-28');
  assert.equal(k({ eintritt: '2027-01-31', zugang: '2027-02-28' }).ende, '2027-03-07');
  assert.equal(k({ eintritt: '2027-01-31', zugang: '2027-03-01' }).ende, '2027-04-30');
});

test('Eintritt am 29. Februar: zweites Dienstjahr ab 1. März', () => {
  const e = parseDatum('2024-02-29');
  assert.equal(dienstjahr(e, parseDatum('2025-02-28')), 1);
  assert.equal(dienstjahr(e, parseDatum('2025-03-01')), 2);
  assert.equal(k({ eintritt: '2024-02-29', zugang: '2025-02-28' }).ende, '2025-03-31');
  assert.equal(k({ eintritt: '2024-02-29', zugang: '2025-03-01' }).ende, '2025-05-31');
});

test('ohne Probezeit gilt ab dem ersten Tag die Monatsfrist', () => {
  const r = k({ eintritt: '2027-01-04', zugang: '2027-01-10', probezeitMonate: 0 });
  assert.equal(r.phase, 'nach Probezeit');
  assert.equal(r.ende, '2027-02-28');
});

test('vertragliche Frist von drei Monaten im ersten Dienstjahr', () => {
  const r = k({ eintritt: '2026-02-01', zugang: '2026-06-15', fristMonate: 3 });
  assert.equal(r.ende, '2026-09-30');
  assert.ok(r.hinweise.some((h) => h.includes('Art. 335a')));
});

test('Jahreswechsel bei drei Monaten', () => {
  const r = k({ eintritt: '2010-01-01', zugang: '2026-11-15' });
  assert.equal(r.ende, '2027-02-28');
});

test('Fehler: Zugang vor Eintritt, Probezeit über drei Monate, Frist unter einem Monat', () => {
  assert.throws(() => k({ eintritt: '2027-02-01', zugang: '2027-01-15' }));
  assert.throws(() => k({ eintritt: '2027-01-01', zugang: '2027-05-01', probezeitMonate: 4 }));
  assert.throws(() => k({ eintritt: '2027-01-01', zugang: '2027-05-01', fristMonate: 0 }));
  assert.throws(() => k({ eintritt: '2027-02-30', zugang: '2027-05-01' }));
});
