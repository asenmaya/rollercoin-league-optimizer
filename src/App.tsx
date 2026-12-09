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
import { cn } from "@/lib/utils";
import { deltaPct, fmt, makeModel, NOUSD, num, stamp, usd, wdText, type League, type RcData, type Snapshot, type Val } from "@/lib/model";

const D = (window as unknown as { RC_DATA: RcData }).RC_DATA;
const M = makeModel(D);
const PERIOD: Record<string, string> = { "1": "día", "7": "semana", "30": "mes" };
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
          <Sparkline data={data} labels={labels} label={title} change={change} tone={tone ?? "accent"} width={240} height={44} formatValue={spark ?? ((v) => usd(v))} />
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

  const cmpOptions = [{ value: "-1", label: "Sin comparar" }, ...M.HIST.map((h, i) => ({ value: String(i), label: h.label ?? stamp(h.asOf!) }))];
  const cmpNote = R && (
    <p className="mb-3 text-[12.5px] text-[var(--text-secondary)]">
      <span className="mr-1.5 inline-block h-2.5 w-[22px] border border-dashed border-[var(--foreground)]/60 align-[-1px]" />
      Barra fantasma: {refLabel}.{R.partial ? " Reconstruida: solo cambian las recompensas por bloque; red, duraciones y precios son los actuales." : ""}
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
    const totSeries = SNAPS.map((s) => (M.total(league, o, s.src) ?? 0) * p);
    return { priced, internal, gOf, max, best: priced[priced.length - 1], withdrawable, coinSeries, tot: M.total(league, o) ?? 0, totSeries };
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
    { id: "view:coin", label: "Una moneda, todas las ligas", group: "Vistas" },
    { id: "view:league", label: "Una liga, todas las monedas", group: "Vistas" },
    ...["TOTAL", ...M.coins].map((c) => ({ id: `coin:${c}`, label: c === "TOTAL" ? "Total USD" : c, description: "Comparar en todas las ligas", group: "Monedas", keywords: [c], icon: <CoinIc c={c} cls="size-[18px]" /> })),
    ...M.LEAGUES.map((l) => ({ id: `league:${l.name}`, label: l.name, description: "Ver todas sus monedas", group: "Ligas", icon: <LeagueIc n={l.name} cls="size-[18px]" /> })),
  ];

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-16 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-6 pt-9">
        <div>
          <h1 className="text-[clamp(26px,4vw,38px)] font-semibold leading-tight tracking-tight">RollerCoin <span className="text-[var(--text-muted)]">·</span> Optimizador de ligas</h1>
          <p className="mt-2 max-w-[62ch] text-[var(--text-secondary)]">Qué moneda paga más en cada liga con tu poder de minado, y cuánto tardas en llegar al retiro mínimo.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => setPal(true)} className="flex h-9 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--foreground)]">
            Buscar moneda o liga <kbd className="rounded border border-[var(--border)] px-1.5 text-xs text-[var(--text-muted)]">Ctrl K</kbd>
          </button>
          <Badge tone="success" dot pill>Datos del {stamp(D.asOf)}</Badge>
        </div>
      </header>

      <section className={cn(card, "mt-6 grid grid-cols-1 items-start gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3")}>
        <label className="flex flex-col gap-1.5"><span className={lbl}>Poder de minado total (Eh/s)</span>
          <input className={numInput} type="number" min={0} step="any" inputMode="decimal" value={power} disabled={mode === "max"} onChange={(e) => setPower(Math.max(0, +e.target.value || 0))} />
        </label>
        <label className="flex flex-col gap-1.5"><span className={lbl}>Poder de liga: mineros + juegos (Eh/s)</span>
          <input className={numInput} type="number" min={0} step="any" inputMode="decimal" value={lpower} onChange={(e) => setLpower(Math.max(0, +e.target.value || 0))} />
        </label>
        <div className="flex flex-col gap-1.5">
          <div className={lbl}>Tu liga</div>
          <div className="flex h-10 items-center gap-3"><LeagueIc n={mine.name} cls="size-10 [image-rendering:pixelated]" />
            <div className="font-semibold leading-tight">{mine.name}<small className="block text-xs font-normal text-[var(--text-muted)]">{(mine.min / 1e9).toLocaleString("es-ES")} – {mine.max == null ? "∞" : (mine.max / 1e9).toLocaleString("es-ES")} Eh/s</small></div></div>
        </div>
        <div className="flex flex-col items-start gap-1.5">
          <div className={lbl}>Potencia con la que se calcula</div>
          <SegmentedControl label="Potencia" value={mode} onValueChange={(v) => setMode(v as "max" | "mine")} options={[{ value: "max", label: "Máx. de cada liga" }, { value: "mine", label: "La mía" }]} />
        </div>
        <div className="flex flex-col items-start gap-1.5">
          <div className={lbl}>Periodo</div>
          <SegmentedControl label="Periodo" value={String(p)} onValueChange={(v) => setP(+v)} options={[{ value: "1", label: "Día" }, { value: "7", label: "Semana" }, { value: "30", label: "Mes" }]} />
        </div>
        <Select label="Historial (barras fantasma)" value={String(cmp)} onValueChange={(v) => setCmp(+v)} options={cmpOptions} />
      </section>

      <Tabs value={tab} onValueChange={setTab} className="mt-6">
        <TabsList>
          <TabsTrigger value="coin">Una moneda, todas las ligas</TabsTrigger>
          <TabsTrigger value="league">Una liga, todas las monedas</TabsTrigger>
        </TabsList>

        <TabsContent value="coin" className="pt-5">
          <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Moneda">
            {["TOTAL", ...M.coins].map((c) => (
              <button key={c} aria-pressed={c === coin} onClick={() => setCoin(c)}
                className={cn("flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors", NOUSD.has(c) && "border-dashed",
                  c === coin ? "border-[var(--foreground)] bg-[var(--foreground)] font-semibold text-[var(--background)]" : "border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--foreground)]")}>
                <CoinIc c={c} cls="size-[18px]" />{c === "TOTAL" ? "Total USD" : c}
              </button>
            ))}
          </div>

          <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {mineRow
              ? <Kpi title={`Tu liga · ${mine.name}`} icon={<LeagueIc n={mine.name} cls="size-5" />} value={<Money o={mineRow.o} coin={coin} />} sub={`por ${per}`} data={A.mineSeries} labels={SNAPS.map((s) => s.axis)} change={trend(A.mineSeries)} />
              : <Kpi title={`Tu liga · ${mine.name}`} value="—" sub="no paga esta moneda" />}
            <Kpi title={`Mejor liga · ${best.l.name}`} icon={<LeagueIc n={best.l.name} cls="size-5" />} value={<Money o={best.o} coin={coin} />} sub={`por ${per}`} data={A.bestSeries} labels={SNAPS.map((s) => s.axis)} change={trend(A.bestSeries)} />
            <Kpi title="Mejor liga vs la tuya" value={<span className="text-[var(--success)]">×{x >= 10 ? x.toFixed(0) : x.toFixed(1).replace(".", ",")}</span>}
              sub={best.l.name === mine.name ? "ya estás en la mejor" : mode === "max" ? "cada liga al máximo de su potencia" : "si tuvieras la misma potencia en ella"} />
          </div>

          <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Section icon={<CoinIc c={coin} />} title={`${coin === "TOTAL" ? "Todas las monedas" : coin}: ganancia por ${per} en cada liga`}
              sub={`${mode === "max" ? "Potencia máxima de cada liga (Legend: su mínimo). " : `Con ${power.toLocaleString("es-ES")} Eh/s en todas. `}Pasa el cursor por las barras para ver cada liga.`}>
              <BarChart
                data={rows.map((r) => ({ key: r.l.name, label: r.l.name + (r.l.name === mine.name ? " (tu liga)" : ""), axisLabel: short(r.l.name) + (r.l.name.split(" ")[1] ? " " + r.l.name.split(" ")[1] : ""), value: r.o.v }))}
                label={`Ganancia por ${per}`} period={`${rows.length} ligas, de menos a más`} averageLabel="Media de las ligas" valueLabel="Ganancia" categoryLabel="Liga"
                height={290} formatValue={fmtV} unit={A.best?.o.usd ? "" : ` ${coin}`} />
            </Section>
            <Section title={`Tu liga por moneda (${mine.name})`} sub={`Reparto de ${usd(M.total(mine.name, o)! * p)} por ${per}.`}>
              <div className="mx-auto w-full max-w-[340px]">
                <DonutChart data={donutFor(mine.name)} label="Ganancia por moneda en tu liga" totalLabel={`Total por ${per}`} formatValue={(v) => usd(v)} size={190} thickness={22} legendAction="select" groupBelow={0} maxSegments={12} />
              </div>
            </Section>
          </div>

          <Section className="mb-5" title="Cómo ha cambiado" sub={`Evolución de ${coin === "TOTAL" ? "la suma de monedas" : coin} en tu liga (${mine.name}) entre fotos guardadas. Cada día se añade una.`}>
            <LineChart data={lineData(A.mineSeries)} series={[{ key: "v", label: mine.name }]} label={`${mine.name} por ${per}`} height={210} legend={false} categoryLabel="Foto"
              formatValue={(v) => fmtV(v)} formatTick={(v) => (A.best?.o.usd ? "$" + Math.round(v).toLocaleString("es-ES") : num(v))} />
          </Section>

          <Section title="Ranking detallado" sub={`${mode === "max" ? "Potencia máxima de cada liga. " : ""}Ordenadas de menos a más. ${best.o.usd ? "En USD." : "En unidades de moneda (sin precio)."}`}>
            {cmpNote}
            <div className="grid gap-1.5">
              {rows.map((r) => {
                const isMine = r.l.name === mine.name, below = M.LEAGUES.indexOf(r.l) < mineIdx, far = r.l.min > lpower * 1e9;
                const reach = far ? `Requiere ≥ ${(r.l.min / 1e9).toLocaleString("es-ES")} Eh/s de liga` : below ? "Liga inferior a la tuya: no se puede volver a ella" : "Tu liga";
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
                    tags={isMine ? <Badge tone="warning" size="sm" pill>tú</Badge> : r === best ? <Badge tone="success" size="sm" pill>máx</Badge> : undefined} />
                );
              })}
            </div>
            <p className="mt-4 max-w-[80ch] text-[13px] text-[var(--text-secondary)]">
              {miss ? `${miss} ligas no reparten ${coin} y no aparecen. ` : ""}
              Atenuadas: ligas que no son la tuya (las superiores piden más potencia de liga; a las inferiores no se vuelve). «Mejor liga» solo cuenta la tuya y las superiores.{" "}
              {coin === "TOTAL" ? "El total suma todas las monedas con precio y asume tu potencia completa en cada una, como la calculadora de referencia: compruébalo en tu cuenta." : "Tu cuota está limitada al 100 % de la red."}
            </p>
            <div className="mt-3"><Switch label="Mostrar también ligas inferiores" checked={showLow} onCheckedChange={setShowLow} /></div>
          </Section>

          <Section className="mt-5" title="Tabla" sub="Pulsa una cabecera para ordenar.">
            <div className="max-h-[460px] overflow-auto rounded-lg"><SortableDataTable rows={coinRows} columns={coinCols} rowKey="liga" caption="Ganancia por liga" defaultSort={{ key: "mes", direction: "desc" }} itemName={{ one: "liga", other: "ligas" }} /></div>
          </Section>
        </TabsContent>

        <TabsContent value="league" className="pt-5">
          <div className="mb-5 max-w-[300px]">
            <Select label="Liga" value={league} onValueChange={setLeague} options={M.LEAGUES.map((l) => ({ value: l.name, label: l.name }))} />
          </div>
          <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            <Kpi title="Moneda que más paga" icon={<CoinIc c={B.best.c} cls="size-5" />} value={B.best.c} sub={`${usd(B.best.x.usd! * p)} por ${per}`} data={B.coinSeries(B.best.c)} labels={SNAPS.map((s) => s.axis)} change={trend(B.coinSeries(B.best.c))} />
            {B.withdrawable
              ? <Kpi title="Retiro más rápido" icon={<CoinIc c={B.withdrawable.c} cls="size-5" />} value={B.withdrawable.c} sub={`${wdText(B.withdrawable.x.wdDays)} hasta el mínimo`} data={B.coinSeries(B.withdrawable.c)} labels={SNAPS.map((s) => s.axis)} change={trend(B.coinSeries(B.withdrawable.c))} />
              : <Kpi title="Retiro más rápido" value="—" sub="ninguna moneda retirable" />}
            <Kpi title={`Suma de todas · ${league}`} icon={<LeagueIc n={league} cls="size-5" />} value={<AnimatedCounter value={B.tot * p} prefix="$" decimals={B.tot * p >= 1000 ? 0 : 2} locale="es-ES" />}
              sub={`por ${per}, potencia completa en cada una`} data={B.totSeries} labels={SNAPS.map((s) => s.axis)} change={trend(B.totSeries)} />
          </div>

          <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Section title={`${league}: qué moneda paga más por ${per}`}
              sub={`Con ${num(M.powerEh(league, o))} Eh/s${mode === "max" ? " (máximo de la liga)" : ""}${league === mine.name ? ", tu liga" : ""}. Ordenadas de menos a más, en USD.`}>
              <BarChart data={B.priced.map((r) => ({ key: r.c, label: r.c, axisLabel: r.c, value: r.x.usd! * p }))}
                label={`Ganancia por ${per}`} period={`${B.priced.length} monedas con precio`} averageLabel="Media de las monedas" valueLabel="Ganancia" categoryLabel="Moneda"
                height={290} formatValue={(v) => usd(v)} />
            </Section>
            <Section title="Reparto por moneda" sub={`Qué parte del total sale de cada moneda.`}>
              <div className="mx-auto w-full max-w-[340px]">
                <DonutChart data={donutFor(league)} label="Ganancia por moneda" totalLabel={`Total por ${per}`} formatValue={(v) => usd(v)} size={190} thickness={22} legendAction="select" groupBelow={0} maxSegments={12} />
              </div>
            </Section>
          </div>

          <Section className="mb-5" title="Cómo ha cambiado" sub={`Suma de todas las monedas en ${league} entre fotos guardadas.`}>
            <LineChart data={lineData(B.totSeries)} series={[{ key: "v", label: league }]} label={`${league} por ${per}`} height={210} legend={false} categoryLabel="Foto"
              formatValue={(v) => usd(v)} formatTick={(v) => "$" + Math.round(v).toLocaleString("es-ES")} />
          </Section>

          <Section title="Ranking y retiro" sub="Con la barra fantasma de la foto elegida y el tiempo hasta el retiro mínimo.">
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

          <Section className="mt-5" title="Tabla" sub="Pulsa una cabecera para ordenar.">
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

      <footer className="pt-8 text-[12.5px] text-[var(--text-muted)]">
        Datos: calculadora pública de minaryganar.com (recompensas por bloque, potencia de red, duración de bloque y precios de Binance). Es una foto del momento: las recompensas, la red y los precios cambian. Estimación, no promesa de ganancias.
      </footer>
    </div>
  );
}
