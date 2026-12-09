// Lógica de cálculo portada tal cual de legacy/index.html; sin DOM, para poder probarla.
export type Rewards = Record<string, Record<string, number>>;
export interface Snapshot {
  asOf?: string;
  label?: string;
  partial?: boolean;
  rewards: Rewards;
  net: Rewards;
  dur: Record<string, number>;
  prices: Record<string, number | null>;
}
export interface RawHistory extends Partial<Snapshot> {
  rewardsDelta?: Rewards;
}
export interface RcData extends Snapshot {
  asOf: string;
  leagues: [string, number, number | null][];
  withdraw: Record<string, number>;
  history?: RawHistory[];
}
export interface League { name: string; min: number; max: number | null }
export interface Opts { mode: "max" | "mine"; power: number; p: number }
export interface Calc { r: number; share: number; day: number; usd: number | null; wd: number | undefined; wdDays: number | null }
export interface Val { v: number; usd: boolean }

export const NOUSD = new Set(["RLT", "RST", "HMT"]); // monedas internas: sin precio ni retiro
export const COIN_ORDER = ["BTC", "ETH", "LTC", "DOGE", "SOL", "XRP", "BNB", "TRX", "POL", "ALGO", "USDT", "RLT", "RST", "HMT"];

export function makeModel(D: RcData) {
  const LEAGUES: League[] = D.leagues.map(([name, min, max]) => ({ name, min, max }));
  // fotos anteriores con la misma forma que D; las parciales heredan red, duración y precios actuales
  const HIST: Snapshot[] = (D.history ?? []).map((h) =>
    h.rewards
      ? (h as Snapshot)
      : {
          ...h, net: D.net, dur: D.dur, prices: D.prices,
          rewards: Object.fromEntries(Object.entries(D.rewards).map(([L, cs]) => [L, { ...cs, ...(h.rewardsDelta?.[L] ?? {}) }])),
        },
  );

  // potencia (Eh/s) de una liga: su máximo (Legend no tiene tope: usa su mínimo) o la tuya
  const powerEh = (L: string, o: Opts) => {
    if (o.mode === "mine") return o.power;
    const l = LEAGUES.find((x) => x.name === L)!;
    return (l.max ?? l.min) / 1e9;
  };
  // recompensa/bloque × tu cuota de la red × bloques/día
  function calc(L: string, c: string, o: Opts, src: Snapshot = D): Calc | null {
    const r = src.rewards[L]?.[c], n = src.net[L]?.[c];
    if (!r || !n) return null;
    const share = Math.min(1, (powerEh(L, o) * 1e9) / n);
    const day = r * share * (86400 / src.dur[c]);
    const price = src.prices[c];
    const wd = D.withdraw[c];
    return { r, share, day, usd: price ? day * price : null, wd, wdDays: wd && day > 0 ? wd / day : null };
  }
  // USD/día de cada moneda con precio si pones TODO tu poder en ella (no se pueden minar todas a la vez)
  const usdList = (L: string, o: Opts, src: Snapshot) =>
    Object.keys(src.rewards[L] ?? {}).map((c) => calc(L, c, o, src)?.usd).filter((u): u is number => u != null);
  // total = lo que ganas minando solo la mejor moneda de la liga
  function total(L: string, o: Opts, src: Snapshot = D) {
    const u = usdList(L, o, src);
    return u.length ? Math.max(...u) : null;
  }
  // media = lo que ganas repartiendo el poder a partes iguales entre todas las monedas con precio
  function mean(L: string, o: Opts, src: Snapshot = D) {
    const u = usdList(L, o, src);
    return u.length ? u.reduce((a, b) => a + b, 0) / u.length : null;
  }
  const myLeague = (lpower: number) => {
    const g = lpower * 1e9;
    return LEAGUES.find((l) => g >= l.min && (l.max == null || g < l.max)) ?? LEAGUES[0];
  };
  function value(L: string, coin: string, o: Opts, src: Snapshot = D): Val | null {
    if (coin === "TOTAL") { const t = total(L, o, src); return t == null ? null : { v: t * o.p, usd: true }; }
    const x = calc(L, coin, o, src);
    if (!x) return null;
    return x.usd != null ? { v: x.usd * o.p, usd: true } : { v: x.day * o.p, usd: false };
  }
  const coins = (() => {
    const s = new Set<string>();
    for (const L in D.rewards) for (const c in D.rewards[L]) s.add(c);
    return COIN_ORDER.filter((c) => s.has(c));
  })();
  return { D, LEAGUES, HIST, coins, powerEh, calc, total, mean, myLeague, value };
}

// ---------- formato ----------
export const usd = (v: number) =>
  "$" + (v >= 1000 ? v.toLocaleString("es-ES", { maximumFractionDigits: 0 }) : v >= 1 ? v.toFixed(2) : v >= 0.01 ? v.toFixed(3) : v.toFixed(4));
export const num = (v: number) =>
  v >= 100 ? v.toLocaleString("es-ES", { maximumFractionDigits: 0 }) : v.toLocaleString("es-ES", { maximumSignificantDigits: 3 });
export const fmt = (o: Val, coin: string) => (o.usd ? usd(o.v) : num(o.v) + " " + coin);
export function wdText(d: number | null) {
  if (d == null) return "—";
  if (d < 1) return Math.max(1, Math.round(d * 24)) + " h";
  if (d < 100) return d.toFixed(1).replace(".", ",") + " d";
  if (d < 3650) return Math.round(d).toLocaleString("es-ES") + " d";
  return "> 10 años";
}
export function deltaPct(cur: number, g: Val | null): { dir: "up" | "down" | "flat"; text: string } | null {
  if (!g || !g.v) return null;
  const d = ((cur - g.v) / g.v) * 100, a = Math.abs(d);
  if (a < 0.5) return { dir: "flat", text: "sin cambio" };
  return { dir: d > 0 ? "up" : "down", text: `${d > 0 ? "▲" : "▼"} ${a >= 1000 ? ">1000" : a.toFixed(a < 10 ? 1 : 0).replace(".", ",")} %` };
}
export const stamp = (iso: string) => new Date(iso).toLocaleString("es-ES", { dateStyle: "medium", timeStyle: "short" });
