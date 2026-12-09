import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/arc/tabs/tabs";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { Select } from "@/components/arc/select/select";
import { Switch } from "@/components/arc/switch/switch";
import { Badge } from "@/components/arc/badge/badge";
import { Tooltip } from "@/components/arc/tooltip/tooltip";
import { AnimatedCounter } from "@/components/arc/animated-counter/animated-counter";
import { BarChart } from "@/components/arc/bar-chart/bar-chart";
import { LineChart } from "@/components/arc/line-chart/line-chart";
import { DonutChart } from "@/components/arc/donut-chart/donut-chart";
import { Sparkline } from "@/components/arc/sparkline/sparkline";
import { SortableDataTable, type DataColumn } from "@/components/arc/sortable-data-table/sortable-data-table";
import { CommandPalette, type CommandItem } from "@/components/arc/command-palette/command-palette";
import { BookOpen, ChartColumn, ChartLine, ChartPie, Clock, Coins, Database, Gauge, History, Info, Layers, ListOrdered, Search, SlidersHorizontal, Sparkles, Table2, TrendingUp, Trophy, Wallet, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { deltaPct, fmt, makeModel, NOUSD, num, stamp, usd, wdText, type League, type RcData, type Snapshot, type Val } from "@/lib/model";

const D = (window as unknown as { RC_DATA: RcData }).RC_DATA;
const M = makeModel(D);
const PERIOD: Record<string, string> = { "1": "día", "7": "semana", "30": "mes" };
// potencia con la unidad que toca (los topes de las ligas altas son enormes en Eh/s)
const pw = (eh: number) => (eh >= 1e6 ? `${num(eh / 1e6)} Yh/s` : eh >= 1e3 ? `${num(eh / 1e3)} Zh/s` : `${num(eh)} Eh/s`);
const pct = (x: number) => (x * 100).toFixed(3).replace(".", ",");
const short = (n: string) => n.slice(0, 3);
const COIN_COLOR: Record<string, string> = { BTC: "#f7931a", ETH: "#627eea", LTC: "#5b86c9", DOGE: "#d9b93c", SOL: "#9945ff", XRP: "#8a94a6", BNB: "#f0b90b", TRX: "#ef4444", POL: "#8247e5", ALGO: "#2dd4bf", USDT: "#26a17b" };
const dayLabel = (iso?: string) => (iso ? new Date(iso).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "");

// fotos de más antigua a más reciente; la última es la actual
const SNAPS: { src: Snapshot; key: string; label: string; axis: string }[] = [
  ...[...M.HIST].reverse().map((h, i) => ({ src: h, key: `h${i}`, label: h.label ?? stamp(h.asOf!), axis: dayLabel(h.asOf) })),
  { src: D, key: "now", label: `Ahora · ${stamp(D.asOf)}`, axis: "Ahora" },
];

const CoinIc = ({ c, cls }: { c: string; cls?: string }) =>
  c === "TOTAL" ? null : <img className={cn("size-[22px] shrink-0 rounded-full object-contain", cls)} src={`icons/coins/${c.toLowerCase()}.webp`} alt="" loading="lazy" />;
const LeagueIc = ({ n, cls }: { n: string; cls?: string }) => (
  <img className={cn("size-[26px] shrink-0 object-contain", cls)} src={`icons/leagues/${n.replace(/ /g, "-")}.png`} alt="" loading="lazy" />
);

const card = "rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_1px_0_0_rgb(255_255_255/0.03)_inset]";
const numInput = "h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-[var(--foreground)] disabled:opacity-45";
const lbl = "text-sm font-medium text-[var(--foreground)]";

function Section({ title, sub, icon, children, className }: { title: ReactNode; sub?: ReactNode; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn(card, className)}>
      <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight">{icon}{title}</h2>
      {sub && <p className="mb-4 mt-1 text-[13px] text-[var(--text-secondary)]">{sub}</p>}
      {!sub && <div className="h-4" />}
      {children}
    </section>
  );
}

function Kpi({ title, icon, value, sub, data, labels, change, tone, spark }: {
  title: string; icon?: ReactNode; value: ReactNode; sub: string; data?: number[]; labels?: string[]; change?: string; tone?: "success" | "accent"; spark?: (v: number) => string;
}) {
  return (
    <div className={cn(card, "flex flex-col gap-1 p-4")}>
      <div className="flex items-center gap-2 text-[12.5px] text-[var(--text-secondary)]">{icon}{title}</div>
      <div className="text-[26px] font-semibold leading-tight tracking-tight">{value}</div>
      <div className="text-[12.5px] text-[var(--text-muted)]">{sub}</div>
      {data && data.length > 1 && (
        <div className="mt-2 -mb-1">
          <Sparkline data={data} labels={labels} label="Evolución" change={change} tone={tone ?? "accent"} width={240} height={44} formatValue={spark ?? ((v) => usd(v))} />
        </div>
      )}
    </div>
  );
}

const Money = ({ o, coin }: { o: Val; coin: string }) =>
  o.usd ? <AnimatedCounter value={o.v} prefix="$" decimals={o.v >= 1000 ? 0 : 2} locale="es-ES" /> : <span>{fmt(o, coin)}</span>;

interface RowP { name: ReactNode; v: Val; max: number; g: Val | null; coin: string; tip: ReactNode; cls?: string; bar?: string; hint?: string; tags?: ReactNode }
function Row({ name, v, max, g, coin, tip, cls, bar = "bg-[var(--foreground)]/35", hint, tags }: RowP) {
  const d = deltaPct(v.v, g);
  return (
    <Tooltip content={tip}>
      <div className={cn("grid min-h-9 grid-cols-[132px_1fr_82px] items-center gap-2 rounded-md text-[13px] hover:bg-white/5 sm:grid-cols-[168px_1fr_118px] sm:gap-3 sm:text-sm", cls)}>
        <div className="flex items-center gap-2 whitespace-nowrap">{name}{tags}</div>
        <div className="relative h-5">
          {g && <div className="absolute inset-y-0 left-0 min-w-0.5 rounded-r border border-l-0 border-dashed border-[var(--foreground)]/60 transition-[width] duration-300" style={{ width: `${(g.v / max) * 100}%` }} />}
          <div className={cn("relative h-full min-w-0.5 rounded-r transition-[width] duration-300", bar)} style={{ width: `${(v.v / max) * 100}%` }} />
        </div>
        <div className="text-right font-semibold text-[var(--foreground)]">
          {fmt(v, coin)}
          {d ? <span className={cn("block text-xs font-normal", d.dir === "up" ? "text-[var(--success)]" : d.dir === "down" ? "text-[var(--danger)]" : "text-[var(--text-muted)]")}>{d.text}</span>
            : hint ? <span className="block text-xs font-normal text-[var(--text-muted)]">{hint}</span> : null}
        </div>
      </div>
    </Tooltip>
  );
}

const FIXED_COLS = <T extends Record<string, unknown>>(c: DataColumn<T>[]) => c;

export default function App() {
  const [power, setPower] = useState(22.201);
  const [lpower, setLpower] = useState(5.0002);
  const [p, setP] = useState(30);
  const [mode, setMode] = useState<"max" | "mine">("max");
  const [tab, setTab] = useState("coin");
  const [coin, setCoin] = useState("TOTAL");
  const [showLow, setShowLow] = useState(false);
  const [cmp, setCmp] = useState(M.HIST.length ? 0 : -1);
  const mine = M.myLeague(lpower);
  const [league, setLeague] = useState(mine.name);
  const [pal, setPal] = useState(false);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPal((v) => !v); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  const o = { mode, power, p };
  const R = cmp >= 0 ? M.HIST[cmp] : null;
  const per = PERIOD[p];
  const refLabel = R ? (R.label ?? stamp(R.asOf!)) : "";
  const mineIdx = M.LEAGUES.indexOf(mine);

  const histIc = <History className="size-4 text-[var(--text-secondary)]" />;
  const cmpOptions = [{ value: "-1", label: "Sin comparar", icon: histIc }, ...M.HIST.map((h, i) => ({ value: String(i), label: h.label ?? stamp(h.asOf!), icon: histIc }))];
  const cmpNote = R && (
    <p className="mb-3 text-[12.5px] text-[var(--text-secondary)]">
      <span className="mr-1.5 inline-block h-2.5 w-[22px] border border-dashed border-[var(--foreground)]/60 align-[-1px]" />
      Foto anterior: {refLabel}.{R.partial ? " Reconstruida: solo cambian las recompensas por bloque; red, duraciones y precios son los actuales." : ""}
    </p>
  );

  const A = useMemo(() => {
    const rows = M.LEAGUES.map((l) => ({ l, o: M.value(l.name, coin, o), g: R ? M.value(l.name, coin, o, R) : null }))
      .filter((r): r is { l: League; o: Val; g: Val | null } => !!r.o && (showLow || M.LEAGUES.indexOf(r.l) >= mineIdx))
      .sort((a, b) => a.o.v - b.o.v);
    const max = Math.max(...rows.map((r) => Math.max(r.o.v, r.g?.v ?? 0))) || 1;
    const reachable = rows.filter((r) => M.LEAGUES.indexOf(r.l) >= mineIdx);
    const best = reachable[reachable.length - 1] ?? rows[rows.length - 1];
    const mineRow = rows.find((r) => r.l.name === mine.name);
    const series = (L: string) => SNAPS.map((s) => M.value(L, coin, o, s.src)?.v ?? 0);
    const mineSeries = series(mine.name), bestSeries = series(best.l.name);
    return { rows, max, best, mineRow, mineSeries, bestSeries, ratio: bestSeries.map((b, i) => (mineSeries[i] ? b / mineSeries[i] : 0)) };
  }, [coin, mode, power, p, lpower, showLow, cmp]); // eslint-disable-line react-hooks/exhaustive-deps

  const B = useMemo(() => {
    const coins = Object.keys(D.rewards[league]).map((c) => ({ c, x: M.calc(league, c, o)! })).filter((r) => r.x);
    const priced = coins.filter((r) => r.x.usd != null).sort((a, b) => a.x.usd! - b.x.usd!);
    const internal = coins.filter((r) => r.x.usd == null);
    const gOf = (c: string): Val | null => { const x = R && M.calc(league, c, o, R); return x && x.usd != null ? { v: x.usd * p, usd: true } : null; };
    const max = Math.max(...priced.map((r) => Math.max(r.x.usd! * p, gOf(r.c)?.v ?? 0))) || 1;
    const withdrawable = priced.filter((r) => r.x.wdDays != null).sort((a, b) => a.x.wdDays! - b.x.wdDays!)[0];
    const coinSeries = (c: string) => SNAPS.map((s) => (M.calc(league, c, o, s.src)?.usd ?? 0) * p);
    const meanSeries = SNAPS.map((s) => (M.mean(league, o, s.src) ?? 0) * p);
    const totSeries = SNAPS.map((s) => (M.total(league, o, s.src) ?? 0) * p);
    return { priced, internal, gOf, max, best: priced[priced.length - 1], withdrawable, coinSeries, tot: M.total(league, o) ?? 0, mean: M.mean(league, o) ?? 0, meanSeries, totSeries };
  }, [league, mode, power, p, cmp]); // eslint-disable-line react-hooks/exhaustive-deps

  const { best, mineRow, rows } = A;
  const miss = M.LEAGUES.slice(showLow ? 0 : mineIdx).filter((l) => !M.value(l.name, coin, o)).length;
  const x = best && mineRow ? best.o.v / mineRow.o.v : 1;
  const fmtV = (v: number) => (A.best?.o.usd ? usd(v) : num(v));
  const trend = (a: number[]) => { const d = deltaPct(a[a.length - 1], { v: a[0], usd: true }); return d ? d.text : undefined; };
  const lineData = (vals: number[]) => SNAPS.map((s, i) => ({ key: s.key, label: s.label, axisLabel: s.axis, values: { v: vals[i] } }));

  // composición de la liga elegida por moneda (en USD)
  const donutFor = (L: string) => Object.keys(D.rewards[L]).map((c) => ({ c, u: M.calc(L, c, o)?.usd })).filter((r) => r.u != null)
    .map((r) => ({ key: r.c, label: r.c, value: r.u! * p, color: COIN_COLOR[r.c] }));

  type LRow = { liga: string; dia: number; semana: number; mes: number };
  const coinCols = FIXED_COLS<LRow>([
    { key: "liga", label: "Liga", sortable: true, render: (v) => <span className="inline-flex items-center gap-2"><LeagueIc n={String(v)} cls="size-[18px]" />{String(v)}</span> },
    ...(["dia", "semana", "mes"] as const).map((k, i) => ({ key: k, label: ["Por día", "Por semana", "Por mes (30 d)"][i], sortable: true, numeric: true, render: (v: unknown) => fmt({ v: Number(v), usd: !!A.best?.o.usd }, coin) })),
  ]);
  const coinRows: LRow[] = rows.map((r) => { const d = r.o.v / p; return { liga: r.l.name, dia: d, semana: d * 7, mes: d * 30 }; });

  type CRow = { moneda: string; bloque: number; cuota: number; dia: number; semana: number; mes: number; usdmes: number; retmin: number; dias: number };
  const leagueRows: CRow[] = [...B.priced, ...B.internal].map(({ c, x: q }) => ({ moneda: c, bloque: q.r, cuota: q.share, dia: q.day, semana: q.day * 7, mes: q.day * 30, usdmes: q.usd != null ? q.usd * 30 : -1, retmin: q.wd ?? -1, dias: q.wdDays ?? -1 }));
  const leagueCols = FIXED_COLS<CRow>([
    { key: "moneda", label: "Moneda", sortable: true, render: (v) => <span className="inline-flex items-center gap-2"><CoinIc c={String(v)} cls="size-[18px]" />{String(v)}</span> },
    { key: "bloque", label: "Por bloque", sortable: true, numeric: true, render: (v) => num(Number(v)) },
    { key: "cuota", label: "Tu cuota de red", sortable: true, numeric: true, render: (v) => `${pct(Number(v))} %` },
    { key: "dia", label: "Por día", sortable: true, numeric: true, render: (v) => num(Number(v)) },
    { key: "semana", label: "Por semana", sortable: true, numeric: true, render: (v) => num(Number(v)) },
    { key: "mes", label: "Por mes", sortable: true, numeric: true, render: (v) => num(Number(v)) },
    { key: "usdmes", label: "USD / mes", sortable: true, numeric: true, render: (v) => (Number(v) < 0 ? "—" : usd(Number(v))) },
    { key: "retmin", label: "Retiro mín.", sortable: true, numeric: true, render: (v) => (Number(v) < 0 ? "—" : num(Number(v))) },
    { key: "dias", label: "Hasta el retiro", sortable: true, numeric: true, render: (v) => wdText(Number(v) < 0 ? null : Number(v)) },
  ]);

  const paletteItems: CommandItem[] = [
    { id: "view:coin", label: "Comparar ligas", description: "¿Qué liga me conviene?", group: "Vistas", icon: <Trophy className="size-[18px]" /> },
    { id: "view:league", label: "Ver una liga", description: "¿Qué moneda rinde más en ella?", group: "Vistas", icon: <Layers className="size-[18px]" /> },
    ...["TOTAL", ...M.coins].map((c) => ({ id: `coin:${c}`, label: c === "TOTAL" ? "Mejor moneda (USD)" : c, description: "Compararla en todas las ligas", group: "Monedas", keywords: [c], icon: c === "TOTAL" ? <Coins className="size-[18px]" /> : <CoinIc c={c} cls="size-[18px]" /> })),
    ...M.LEAGUES.map((l) => ({ id: `league:${l.name}`, label: l.name, description: "Ver todas sus monedas", group: "Ligas", icon: <LeagueIc n={l.name} cls="size-[18px]" /> })),
  ];

  // veredicto en una frase: total de todas las monedas en tu liga y en la mejor que puedes alcanzar
  const V = (() => {
    const t = M.LEAGUES.map((l, i) => ({ l, i, v: M.value(l.name, "TOTAL", o)?.v })).filter((r): r is { l: League; i: number; v: number } => r.v != null && r.i >= mineIdx);
    const mineT = t.find((r) => r.l.name === mine.name);
    const bestT = t.reduce((a, b) => (b.v > a.v ? b : a), t[0]);
    return { mineT, bestT };
  })();
  const ic = "size-[18px] text-[var(--text-secondary)]";
  const tabLbl = (icon: ReactNode, text: string) => <span className="inline-flex items-center gap-2">{icon}{text}</span>;

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-16 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b border-[var(--border)] pb-6 pt-9">
        <div>
          <h1 className="text-[clamp(26px,4vw,38px)] font-semibold leading-tight tracking-tight">RollerCoin <span className="text-[var(--text-muted)]">·</span> Optimizador de ligas</h1>
          <p className="mt-2 max-w-[60ch] text-[var(--text-secondary)]">Descubre qué liga y qué moneda te pagan más con tu poder de minado, y cuánto tardas en llegar al retiro mínimo.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => setPal(true)} className="flex h-9 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--foreground)]">
            <Search className="size-4" /> Buscar moneda o liga <kbd className="rounded border border-[var(--border)] px-1.5 text-xs text-[var(--text-muted)]">Ctrl K</kbd>
          </button>
          <Tooltip content="Foto diaria de la calculadora de minaryganar.com: no se actualiza en tiempo real.">
            <span><Badge tone="success" dot pill icon={<Database className="size-3" />}>Datos del {stamp(D.asOf)}</Badge></span>
          </Tooltip>
        </div>
      </header>

      {V.mineT && (
        <section className={cn(card, "mt-6 flex flex-col gap-3 border-[var(--accent)]/40 sm:flex-row sm:items-center sm:gap-6")}>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-subtle)] text-[var(--accent)]"><Sparkles className="size-5" /></div>
          <div className="min-w-0 text-[15px] leading-relaxed">
            <p>
              Con un poder de liga de <b>{num(lpower)} Eh/s</b> estás en <span className="inline-flex items-center gap-1.5 align-middle font-semibold"><LeagueIc n={mine.name} cls="size-5" />{mine.name}</span> y ganarías unos <b className="text-[var(--accent)]">{usd(V.mineT.v)}</b> por {per}
              <span className="text-[var(--text-secondary)]"> si minas solo la moneda que más paga{mode === "max" ? " (potencia máxima de la liga)" : ""}; repartiendo tu poder a partes iguales entre todas, unos {usd((M.mean(mine.name, o) ?? 0) * p)}.</span>
            </p>
            <p className="text-[var(--text-secondary)]">
              {V.bestT.l.name === mine.name
                ? "Ya estás en la liga que más paga de las que puedes alcanzar."
                : <>La que más paga de las alcanzables es <span className="inline-flex items-center gap-1.5 align-middle font-semibold text-[var(--foreground)]"><LeagueIc n={V.bestT.l.name} cls="size-5" />{V.bestT.l.name}</span>: ×{(V.bestT.v / V.mineT.v).toFixed(V.bestT.v / V.mineT.v >= 10 ? 0 : 1).replace(".", ",")} más, pero exige ≥ {pw(V.bestT.l.min / 1e9)} de poder de liga.</>}
            </p>
          </div>
        </section>
      )}

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Section icon={<span className="flex size-6 items-center justify-center rounded-full bg-[var(--foreground)] text-xs font-bold text-[var(--background)]">1</span>} title="Tus datos" sub="Cámbialos por los tuyos: todo se recalcula al momento.">
          <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5"><span className={cn(lbl, "flex items-center gap-2")}><Gauge className={ic} />Poder de liga (Eh/s)</span>
              <input className={numInput} type="number" min={0} step="any" inputMode="decimal" value={lpower} onChange={(e) => setLpower(Math.max(0, +e.target.value || 0))} />
              <span className="text-xs text-[var(--text-muted)]">Mineros + juegos. Decide en qué liga estás.</span>
            </label>
            <label className="flex flex-col gap-1.5"><span className={cn(lbl, "flex items-center gap-2")}><Zap className={ic} />Poder de minado total (Eh/s)</span>
              <input className={numInput} type="number" min={0} step="any" inputMode="decimal" value={power} disabled={mode === "max"} onChange={(e) => setPower(Math.max(0, +e.target.value || 0))} />
              <span className="text-xs text-[var(--text-muted)]">{mode === "max" ? "Solo se usa con “La mía”." : "Con él se calcula tu cuota de la red."}</span>
            </label>
          </div>
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-[var(--surface-muted)] px-3 py-2.5">
            <LeagueIc n={mine.name} cls="size-10 [image-rendering:pixelated]" />
            <div className="leading-tight"><div className="text-xs text-[var(--text-muted)]">Tu liga</div><div className="font-semibold">{mine.name}</div>
              <div className="text-xs text-[var(--text-muted)]">{pw(mine.min / 1e9)} – {mine.max == null ? "∞" : pw(mine.max / 1e9)}</div></div>
          </div>
        </Section>

        <Section icon={<span className="flex size-6 items-center justify-center rounded-full bg-[var(--foreground)] text-xs font-bold text-[var(--background)]">2</span>} title="Cómo calcular" sub="Elige con qué potencia y en qué periodo quieres ver las ganancias.">
          <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
            <div className="flex flex-col items-start gap-1.5">
              <div className={cn(lbl, "flex items-center gap-2")}><SlidersHorizontal className={ic} />Potencia</div>
              <SegmentedControl label="Potencia" value={mode} onValueChange={(v) => setMode(v as "max" | "mine")} options={[{ value: "max", label: "Máx. de cada liga" }, { value: "mine", label: "La mía" }]} />
              <span className="text-xs text-[var(--text-muted)]">{mode === "max" ? "Cada liga con su potencia máxima: lo que ganarías al llenarla." : "Tu potencia total en todas las ligas."}</span>
            </div>
            <div className="flex flex-col items-start gap-1.5">
              <div className={cn(lbl, "flex items-center gap-2")}><Clock className={ic} />Periodo</div>
              <SegmentedControl label="Periodo" value={String(p)} onValueChange={(v) => setP(+v)} options={[{ value: "1", label: "Día" }, { value: "7", label: "Semana" }, { value: "30", label: "Mes" }]} />
              <span className="text-xs text-[var(--text-muted)]">Todas las cifras se muestran por {per}.</span>
            </div>
          </div>
          <div className="mt-4">
            <Select label="Comparar con una foto anterior" value={String(cmp)} onValueChange={(v) => setCmp(+v)} options={cmpOptions} />
          </div>
        </Section>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="mt-8">
        <TabsList>
          <TabsTrigger value="coin">{tabLbl(<Trophy className="size-4" />, "Comparar ligas")}</TabsTrigger>
          <TabsTrigger value="league">{tabLbl(<Layers className="size-4" />, "Ver una liga")}</TabsTrigger>
        </TabsList>

        <TabsContent value="coin" className="pt-5">
          <p className="mb-4 flex items-center gap-2 text-[var(--text-secondary)]"><Info className="size-4 shrink-0" />¿Qué liga me conviene? Elige una moneda y mira cuánto pagaría en cada liga.</p>
          <div className="mb-5">
            <div className={cn(lbl, "mb-2 flex items-center gap-2")}><Coins className={ic} />Moneda a comparar</div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Moneda">
              {["TOTAL", ...M.coins].map((c) => (
                <button key={c} aria-pressed={c === coin} onClick={() => setCoin(c)}
                  className={cn("flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors", NOUSD.has(c) && "border-dashed",
                    c === coin ? "border-[var(--foreground)] bg-[var(--foreground)] font-semibold text-[var(--background)]" : "border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--foreground)]")}>
                  {c === "TOTAL" ? <Coins className="size-[18px]" /> : <CoinIc c={c} cls="size-[18px]" />}{c === "TOTAL" ? "Mejor moneda (USD)" : c}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {mineRow
              ? <Kpi title={`Tu liga · ${mine.name}`} icon={<LeagueIc n={mine.name} cls="size-5" />} value={<Money o={mineRow.o} coin={coin} />} sub={`por ${per}`} data={A.mineSeries} labels={SNAPS.map((s) => s.axis)} change={trend(A.mineSeries)} />
              : <Kpi title={`Tu liga · ${mine.name}`} icon={<LeagueIc n={mine.name} cls="size-5" />} value="—" sub="Tu liga no reparte esta moneda" />}
            <Kpi title={`Mejor liga · ${best.l.name}`} icon={<LeagueIc n={best.l.name} cls="size-5" />} value={<Money o={best.o} coin={coin} />} sub={`por ${per}`} data={A.bestSeries} labels={SNAPS.map((s) => s.axis)} change={trend(A.bestSeries)} />
            <Kpi title="Mejor liga frente a la tuya" icon={<TrendingUp className="size-5 text-[var(--text-secondary)]" />} value={<span className="text-[var(--success)]">×{x >= 10 ? x.toFixed(0) : x.toFixed(1).replace(".", ",")}</span>}
              sub={best.l.name === mine.name ? "Ya estás en la mejor" : mode === "max" ? "Cada liga con su potencia máxima" : "Con la misma potencia en ella"}
              data={A.ratio} labels={SNAPS.map((s) => s.axis)} spark={(v) => "×" + v.toFixed(1).replace(".", ",")} />
          </div>

          <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Section icon={<ChartColumn className={ic} />} title={`Ganancia por ${per} en cada liga`}
              sub={`${coin === "TOTAL" ? "Mejor moneda de cada liga" : coin}. Cada barra es una liga, de menos a más. Pasa el cursor para ver su detalle.`}>
              <BarChart
                data={rows.map((r) => ({ key: r.l.name, label: r.l.name + (r.l.name === mine.name ? " (tu liga)" : ""), axisLabel: short(r.l.name) + (r.l.name.split(" ")[1] ? " " + r.l.name.split(" ")[1] : ""), value: r.o.v }))}
                label={`Ganancia por ${per}`} period={`${rows.length} ligas, de menos a más`} averageLabel="Media de las ligas" valueLabel="Ganancia" categoryLabel="Liga"
                height={340} formatValue={fmtV} unit={A.best?.o.usd ? "" : ` ${coin}`} />
            </Section>
            <Section icon={<ChartPie className={ic} />} title={`De dónde sale en ${mine.name}`} sub={`Lo que ganarías por ${per} poniendo todo tu poder en cada moneda (no se pueden sumar).`}>
              <div className="mx-auto w-full max-w-[340px]">
                <DonutChart data={donutFor(mine.name)} label="Ganancia por moneda en tu liga" totalLabel={`Total por ${per}`} formatValue={(v) => usd(v)} size={190} thickness={22} legendAction="select" groupBelow={0} maxSegments={12} />
              </div>
            </Section>
          </div>

          <Section className="mb-5" icon={<ListOrdered className={ic} />} title="Ranking con comparación" sub={`Una fila por liga. ${R ? "El contorno discontinuo marca el valor de la foto anterior elegida arriba." : "Elige una foto anterior en el paso 2 para ver cuánto ha cambiado."}`}>
            {cmpNote}
            <div className="grid gap-1.5">
              {rows.map((r) => {
                const isMine = r.l.name === mine.name, below = M.LEAGUES.indexOf(r.l) < mineIdx, far = r.l.min > lpower * 1e9;
                const reach = far ? `Requiere ≥ ${pw(r.l.min / 1e9)} de liga` : below ? "Liga inferior a la tuya: no se puede volver a ella" : "Tu liga";
                const cx = coin === "TOTAL" ? null : M.calc(r.l.name, coin, o);
                const tip = (
                  <div className="text-[13px] leading-snug"><b>{r.l.name}</b><div>{fmt(r.o, coin)} por {per}</div>
                    {cx && <div>Bloque: {num(cx.r)} {coin}<br />Tu cuota de red: {pct(cx.share)} %</div>}
                    {r.g && <div>Antes: {fmt(r.g, coin)}</div>}
                    <div>Potencia usada: {num(M.powerEh(r.l.name, o))} Eh/s<br />{reach}</div></div>
                );
                return (
                  <Row key={r.l.name} v={r.o} g={r.g} max={A.max} coin={coin} tip={tip}
                    cls={isMine ? "text-[var(--accent)] font-semibold" : far || below ? "text-[var(--text-muted)]" : "text-[var(--text-secondary)]"}
                    bar={isMine ? "bg-[var(--accent)]" : far || below ? "bg-[var(--foreground)]/15" : "bg-[var(--foreground)]/45"}
                    name={<><LeagueIc n={r.l.name} /><span>{r.l.name}</span></>}
                    tags={isMine ? <Badge tone="info" size="sm" pill>tú</Badge> : r === best ? <Badge tone="success" size="sm" pill>máx</Badge> : undefined} />
                );
              })}
            </div>
            <p className="mt-4 max-w-[80ch] text-[13px] text-[var(--text-secondary)]">
              {miss ? `${miss} ligas no reparten ${coin} y no aparecen. ` : ""}
              Las barras atenuadas son ligas que ahora no puedes usar: las superiores piden más poder de liga y a las inferiores no se vuelve.
              {coin === "TOTAL" ? " “Mejor moneda” es lo que ganas poniendo todo tu poder en la moneda que más paga de cada liga. Repartir el poder entre varias da la media, no la suma." : " Tu cuota está limitada al 100 % de la red."}
            </p>
            <div className="mt-3"><Switch label="Mostrar también ligas inferiores" checked={showLow} onCheckedChange={setShowLow} /></div>
          </Section>

          <Section className="mb-5" icon={<ChartLine className={ic} />} title="Cómo ha cambiado" sub={`${coin === "TOTAL" ? "Mejor moneda" : coin} en ${mine.name} entre las fotos guardadas. Se añade una cada día.`}>
            <LineChart data={lineData(A.mineSeries)} series={[{ key: "v", label: mine.name }]} label={`${mine.name} por ${per}`} height={210} legend={false} categoryLabel="Foto"
              formatValue={(v) => fmtV(v)} formatTick={(v) => (A.best?.o.usd ? "$" + Math.round(v).toLocaleString("es-ES") : num(v))} />
          </Section>

          <Section icon={<Table2 className={ic} />} title="Tabla de datos" sub="Pulsa una cabecera para ordenar.">
            <div className="max-h-[460px] overflow-auto rounded-lg"><SortableDataTable rows={coinRows} columns={coinCols} rowKey="liga" caption="Ganancia por liga" defaultSort={{ key: "mes", direction: "desc" }} itemName={{ one: "liga", other: "ligas" }} /></div>
          </Section>
        </TabsContent>

        <TabsContent value="league" className="pt-5">
          <p className="mb-4 flex items-center gap-2 text-[var(--text-secondary)]"><Info className="size-4 shrink-0" />¿Qué moneda rinde más en una liga y cuánto tardo en poder retirar? Elige la liga.</p>
          <div className="mb-5 max-w-[320px]">
            <Select label="Liga" value={league} onValueChange={setLeague} options={M.LEAGUES.map((l) => ({ value: l.name, label: l.name, icon: <LeagueIc n={l.name} cls="size-5" /> }))} />
          </div>
          <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            <Kpi title="Moneda que más paga" icon={<CoinIc c={B.best.c} cls="size-5" />} value={B.best.c} sub={`${usd(B.best.x.usd! * p)} por ${per}`} data={B.coinSeries(B.best.c)} labels={SNAPS.map((s) => s.axis)} change={trend(B.coinSeries(B.best.c))} />
            {B.withdrawable
              ? <Kpi title="Retiro más rápido" icon={<Wallet className="size-5 text-[var(--text-secondary)]" />} value={<span className="inline-flex items-center gap-2"><CoinIc c={B.withdrawable.c} cls="size-6" />{B.withdrawable.c}</span>} sub={`${wdText(B.withdrawable.x.wdDays)} hasta el mínimo de retiro`} data={B.coinSeries(B.withdrawable.c)} labels={SNAPS.map((s) => s.axis)} change={trend(B.coinSeries(B.withdrawable.c))} />
              : <Kpi title="Retiro más rápido" icon={<Wallet className="size-5 text-[var(--text-secondary)]" />} value="—" sub="Ninguna moneda retirable" />}
            <Kpi title={`Repartiendo entre todas · ${league}`} icon={<LeagueIc n={league} cls="size-5" />} value={<AnimatedCounter value={B.mean * p} prefix="$" decimals={B.mean * p >= 1000 ? 0 : 2} locale="es-ES" />}
              sub={`por ${per}, con tu poder a partes iguales entre las monedas`} data={B.meanSeries} labels={SNAPS.map((s) => s.axis)} change={trend(B.meanSeries)} />
          </div>

          <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Section icon={<ChartColumn className={ic} />} title={`Qué moneda paga más por ${per}`}
              sub={`Con ${num(M.powerEh(league, o))} Eh/s${mode === "max" ? " (máximo de la liga)" : ""}${league === mine.name ? ", tu liga" : ""}. Cada barra es una moneda, de menos a más, en USD.`}>
              <BarChart data={B.priced.map((r) => ({ key: r.c, label: r.c, axisLabel: r.c, value: r.x.usd! * p }))}
                label={`Ganancia por ${per}`} period={`${B.priced.length} monedas con precio`} averageLabel="Media de las monedas" valueLabel="Ganancia" categoryLabel="Moneda"
                height={340} formatValue={(v) => usd(v)} />
            </Section>
            <Section icon={<ChartPie className={ic} />} title="Reparto por moneda" sub={`Lo que ganarías por ${per} con todo tu poder en cada moneda.`}>
              <div className="mx-auto w-full max-w-[340px]">
                <DonutChart data={donutFor(league)} label="Ganancia por moneda" totalLabel={`Total por ${per}`} formatValue={(v) => usd(v)} size={190} thickness={22} legendAction="select" groupBelow={0} maxSegments={12} />
              </div>
            </Section>
          </div>

          <Section className="mb-5" icon={<Wallet className={ic} />} title="Ranking y tiempo hasta el retiro" sub={`Una fila por moneda. Debajo de cada importe verás ${R ? "el cambio frente a la foto elegida" : "cuánto tardas en llegar al retiro mínimo"}.`}>
            {cmpNote}
            <div className="grid gap-1.5">
              {[...B.priced].map((r) => {
                const v: Val = { v: r.x.usd! * p, usd: true }, g = B.gOf(r.c);
                const tip = (
                  <div className="text-[13px] leading-snug"><b>{r.c}</b><div>{num(r.x.day * p)} {r.c} · {usd(v.v)} por {per}</div>
                    {g && <div>Antes: {usd(g.v)}</div>}
                    <div>Bloque: {num(r.x.r)} {r.c}<br />Tu cuota de red: {pct(r.x.share)} %<br />Retiro mín.: {r.x.wd ? `${num(r.x.wd)} ${r.c} en ${wdText(r.x.wdDays)}` : "no retirable"}</div></div>
                );
                return <Row key={r.c} v={v} g={g} max={B.max} coin="USD" tip={tip}
                  hint={r.x.wd ? `retiro en ${wdText(r.x.wdDays)}` : "no retirable"}
                  name={<><CoinIc c={r.c} /><span>{r.c}</span></>}
                  tags={r === B.best ? <Badge tone="success" size="sm" pill>máx</Badge> : undefined} />;
              })}
            </div>
            {B.internal.length > 0 && <p className="mt-4 text-[13px] text-[var(--text-secondary)]">{B.internal.map((r) => r.c).join(", ")}: moneda{B.internal.length > 1 ? "s" : ""} interna{B.internal.length > 1 ? "s" : ""} del juego, sin precio de mercado ni retiro; van solo en la tabla.</p>}
          </Section>

          <Section className="mb-5" icon={<ChartLine className={ic} />} title="Cómo ha cambiado" sub={`Mejor moneda en ${league} entre las fotos guardadas.`}>
            <LineChart data={lineData(B.totSeries)} series={[{ key: "v", label: league }]} label={`${league} por ${per}`} height={210} legend={false} categoryLabel="Foto"
              formatValue={(v) => usd(v)} formatTick={(v) => "$" + Math.round(v).toLocaleString("es-ES")} />
          </Section>

          <Section icon={<Table2 className={ic} />} title="Tabla de datos" sub="Pulsa una cabecera para ordenar.">
            <div className="max-h-[460px] overflow-auto rounded-lg"><SortableDataTable rows={leagueRows} columns={leagueCols} rowKey="moneda" caption="Monedas de la liga" defaultSort={{ key: "usdmes", direction: "desc" }} itemName={{ one: "moneda", other: "monedas" }} /></div>
          </Section>
        </TabsContent>
      </Tabs>

      {pal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-[12vh]" onMouseDown={(e) => { if (e.target === e.currentTarget) setPal(false); }} onKeyDown={(e) => { if (e.key === "Escape") setPal(false); }}>
          <div className="w-full max-w-[560px]">
            <CommandPalette autoFocus label="Buscar moneda o liga" placeholder="Busca una moneda o una liga…" items={paletteItems} onClose={() => setPal(false)}
              onSelect={(it) => {
                const [kind, id] = it.id.split(":");
                if (kind === "coin") { setTab("coin"); setCoin(id); } else if (kind === "league") { setTab("league"); setLeague(id); } else setTab(id);
                setPal(false);
              }} />
          </div>
        </div>
      )}

      <Section className="mt-8" icon={<BookOpen className={ic} />} title="Cómo funciona" sub="Las palabras clave de la página, explicadas.">
        <dl className="grid grid-cols-1 gap-x-8 gap-y-4 text-[13.5px] md:grid-cols-2">
          {[
            ["Poder de liga", "Lo que suman tus mineros y tus juegos. Decide en qué liga estás y qué liga puedes alcanzar."],
            ["Potencia máx. de cada liga / la mía", "“Máx.” calcula cada liga como si la tuvieras llena (su tope de Eh/s; Legend usa su mínimo). “La mía” usa tu potencia total en todas."],
            ["Mejor moneda / repartir", "No puedes minar todas las monedas con todo tu poder a la vez. “Mejor moneda” = todo tu poder en la que más paga. Repartirlo a partes iguales entre N monedas da la media de ellas (≈ lo que ves en la tarjeta “Repartiendo”)."],
            ["Tu cuota de red", "La parte que tu potencia representa del total de la red en esa liga y moneda (máximo 100 %). Más cuota, más recompensa."],
            ["Retiro mínimo", "Cantidad que necesitas acumular de una moneda para poder retirarla. “Hasta el retiro” es el tiempo estimado en llegar."],
            ["Foto anterior (contorno discontinuo)", "Compara con una captura guardada antes. Las “reconstruidas” solo conocen las recompensas por bloque; red, duraciones y precios son los actuales."],
            ["Datos diarios", "No es tiempo real: una tarea guarda una foto al día de minaryganar.com. Tu poder lo escribes tú arriba; no se lee de tu cuenta."],
          ].map(([t, d]) => (
            <div key={t}><dt className="font-medium text-[var(--foreground)]">{t}</dt><dd className="mt-0.5 text-[var(--text-secondary)]">{d}</dd></div>
          ))}
        </dl>
      </Section>

      <footer className="flex items-start gap-2 pt-8 text-[12.5px] text-[var(--text-muted)]">
        <Info className="mt-0.5 size-4 shrink-0" />
        <span>Fuente: calculadora pública de minaryganar.com (recompensas por bloque, potencia de red, duración de bloque y precios de Binance). Es una foto del momento: las recompensas, la red y los precios cambian. Estimación, no promesa de ganancias.</span>
      </footer>
    </div>
  );
}
