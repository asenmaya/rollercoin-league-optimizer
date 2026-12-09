// Actualiza data.js con una foto nueva y guarda la anterior en `history`.
//   node scripts/update-data.mjs snapshot.json
// Foto: { asOf, rewards, netEh (Eh/s por liga y moneda), dur, prices }
import { readFileSync, writeFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const DATA = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'data.js');
const MAX_HISTORY = 60;

function load() {
  const w = {};
  runInNewContext(readFileSync(DATA, 'utf8'), { window: w });
  return w.RC_DATA;
}

function validate(s) {
  const ok = s && typeof s.asOf === 'string' && s.rewards && s.netEh && s.dur && s.prices
    && Object.keys(s.rewards).length >= 20 && Object.keys(s.netEh).length >= 20 && Object.keys(s.dur).length >= 10;
  if (!ok) throw new Error('foto incompleta: faltan ligas, red, duraciones o precios');
}

export function apply(snap) {
  validate(snap);
  const D = load();
  if (Date.parse(snap.asOf) <= Date.parse(D.asOf)) return `sin cambios (la foto es de ${snap.asOf}, ya tengo ${D.asOf})`;
  const old = { asOf: D.asOf, rewards: D.rewards, net: D.net, dur: D.dur, prices: D.prices };
  // las entradas parciales se fijan con los datos de antes para que no cambien de significado
  const frozen = (D.history || []).map(h => h.rewardsDelta ? {
    asOf: h.asOf, label: h.label, partial: true,
    rewards: Object.fromEntries(Object.entries(old.rewards).map(([L, cs]) => [L, { ...cs, ...(h.rewardsDelta[L] || {}) }])),
    net: old.net, dur: old.dur, prices: old.prices,
  } : h);
  D.history = [old, ...frozen].slice(0, MAX_HISTORY);   // la más reciente primero
  D.asOf = snap.asOf; D.rewards = snap.rewards; D.dur = snap.dur; D.prices = snap.prices;
  D.net = Object.fromEntries(Object.entries(snap.netEh).map(([L, cs]) =>
    [L, Object.fromEntries(Object.entries(cs).map(([c, eh]) => [c, Math.round(eh * 1e9)]))]));
  writeFileSync(DATA, `// Generado por scripts/update-data.mjs. Fuente: API pública de minaryganar.com.\nwindow.RC_DATA = ${JSON.stringify(D)};\n`);
  return `ok: datos de ${snap.asOf}; historial con ${D.history.length} fotos`;
}

const file = process.argv[2];
if (!file) { console.error('uso: node scripts/update-data.mjs snapshot.json'); process.exit(2); }
console.log(apply(JSON.parse(readFileSync(file, 'utf8'))));
