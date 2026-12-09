import { useMemo, useState, type ReactNode } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/arc/tabs/tabs";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { Select } from "@/components/arc/select/select";
import { Switch } from "@/components/arc/switch/switch";
import { Badge } from "@/components/arc/badge/badge";
import { Tooltip } from "@/components/arc/tooltip/tooltip";
import { AnimatedCounter } from "@/components/arc/animated-counter/animated-counter";
import { cn } from "@/lib/utils";
import { deltaPct, fmt, makeModel, NOUSD, num, stamp, usd, wdText, type League, type RcData, type Val } from "@/lib/model";

const D = (window as unknown as { RC_DATA: RcData }).RC_DATA;
const M = makeModel(D);
const PERIOD: Record<string, string> = { "1": "día", "7": "semana", "30": "mes" };
const pct = (x: number) => (x * 100).toFixed(3).replace(".", ",");

const CoinIc = ({ c, cls }: { c: string; cls?: string }) =>
  c === "TOTAL" ? null : <img className={cn("size-[22px] shrink-0 rounded-full object-contain", cls)} src={`icons/coins/${c.toLowerCase()}.webp`} alt="" loading="lazy" />;
const LeagueIc = ({ n, cls }: { n: string; cls?: string }) => (
  <img className={cn("size-[26px] shrink-0 object-contain", cls)} src={`icons/leagues/${n.replace(/ /g, "-")}.png`} alt="" loading="lazy" />
);

function Stat({ label, children, sub, up }: { label: string; children: ReactNode; sub: string; up?: boolean }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3">
      <div className="text-xs text-[var(--text-secondary)]">{label}</div>
      <div className={cn("flex items-center gap-2 text-2xl font-semibold tracking-tight", up && "text-[var(--success)]")}>{children}</div>
      <div className="text-[13px] text-[var(--text-muted)]">{sub}</div>
    </div>
  );
}
const Money = ({ o, coin }: { o: Val; coin: string }) =>
  o.usd ? <AnimatedCounter value={o.v} prefix="$" decimals={o.v >= 1000 ? 0 : 2} locale="es-ES" /> : <span>{fmt(o, coin)}</span>;

interface RowP { name: ReactNode; v: Val; max: number; g: Val | null; coin: string; tip: ReactNode; cls?: string; bar?: string; hint?: string; tags?: ReactNode }
function Row({ name, v, max, g, coin, tip, cls, bar = "bg-[#4a86c5]", hint, tags }: RowP) {
  const d = deltaPct(v.v, g);
  return (
    <Tooltip content={tip}>
      <div className={cn("grid grid-cols-[132px_1fr_82px] items-center gap-2 text-[13px] sm:grid-cols-[168px_1fr_118px] sm:gap-3 sm:text-sm min-h-9 rounded-md hover:bg-white/5", cls)}>
        <div className="flex items-center gap-2 whitespace-nowrap">{name}{tags}</div>
        <div className="relative h-5">
          {g && <div className="absolute inset-y-0 left-0 min-w-0.5 rounded-r border border-l-0 border-dashed border-[#8e9aab88] bg-[repeating-linear-gradient(135deg,#8e9aab22_0_4px,transparent_4px_8px)] transition-[width] duration-300" style={{ width: `${(g.v / max) * 100}%` }} />}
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

const Table = ({ head, rows }: { head: string[]; rows: ReactNode[][] }) => (
  <div className="mt-3 overflow-x-auto">
    <table className="w-full min-w-[720px] border-collapse text-[13.5px]">
      <thead><tr>{head.map((h, i) => <th key={h} className={cn("border-b border-[var(--border)] px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)]", i ? "text-right" : "text-left")}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i} className="hover:bg-white/5">{r.map((c, j) => <td key={j} className={cn("whitespace-nowrap border-b border-[var(--border)] px-2.5 py-2", j ? "text-right" : "text-left")}>{c}</td>)}</tr>)}</tbody>
    </table>
  </div>
);

const card = "rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5";
const numInput = "w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-[var(--foreground)] disabled:opacity-45";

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
  const o = { mode, power, p };
  const R = cmp >= 0 ? M.HIST[cmp] : null;
  const per = PERIOD[p];
  const refLabel = R ? (R.label ?? stamp(R.asOf!)) : "";

  const cmpOptions = [{ value: "-1", label: "Sin comparar" }, ...M.HIST.map((h, i) => ({ value: String(i), label: h.label ?? stamp(h.asOf!) }))];
  const cmpNote = R && (
    <p className="mb-3 text-[12.5px] text-[var(--text-secondary)]">
      <span className="mr-1.5 inline-block h-2.5 w-[22px] border border-dashed border-[#8e9aab88] bg-[repeating-linear-gradient(135deg,#8e9aab22_0_4px,transparent_4px_8px)] align-[-1px]" />
      Barra fantasma: {refLabel}.{R.partial ? " Reconstruida: solo cambian las recompensas por bloque; red, duraciones y precios son los actuales." : ""}
    </p>
  );

  const A = useMemo(() => {
    const mineIdx = M.LEAGUES.indexOf(mine);
    const rows = M.LEAGUES.map((l) => ({ l, o: M.value(l.name, coin, o), g: R ? M.value(l.name, coin, o, R) : null }))
      .filter((r): r is { l: League; o: Val; g: Val | null } => !!r.o && (showLow || M.LEAGUES.indexOf(r.l) >= mineIdx))
      .sort((a, b) => a.o.v - b.o.v);
    const max = Math.max(...rows.map((r) => Math.max(r.o.v, r.g?.v ?? 0))) || 1;
    const reachable = rows.filter((r) => M.LEAGUES.indexOf(r.l) >= mineIdx);
    const best = reachable[reachable.length - 1] ?? rows[rows.length - 1];
    return { mineIdx, rows, max, best, mineRow: rows.find((r) => r.l.name === mine.name) };
  }, [coin, mode, power, p, lpower, showLow, cmp]); // eslint-disable-line react-hooks/exhaustive-deps

  const B = useMemo(() => {
    const coins = Object.keys(D.rewards[league]).map((c) => ({ c, x: M.calc(league, c, o)! })).filter((r) => r.x);
    const priced = coins.filter((r) => r.x.usd != null).sort((a, b) => a.x.usd! - b.x.usd!);
    const internal = coins.filter((r) => r.x.usd == null);
    const gOf = (c: string): Val | null => { const x = R && M.calc(league, c, o, R); return x && x.usd != null ? { v: x.usd * p, usd: true } : null; };
    const max = Math.max(...priced.map((r) => Math.max(r.x.usd! * p, gOf(r.c)?.v ?? 0))) || 1;
    const withdrawable = priced.filter((r) => r.x.wdDays != null).sort((a, b) => a.x.wdDays! - b.x.wdDays!)[0];
    return { priced, internal, gOf, max, best: priced[priced.length - 1], withdrawable, tot: M.total(league, o) ?? 0 };
  }, [league, mode, power, p, cmp]); // eslint-disable-line react-hooks/exhaustive-deps

  const { best, mineRow, mineIdx, rows } = A;
  const miss = M.LEAGUES.slice(showLow ? 0 : mineIdx).filter((l) => !M.value(l.name, coin, o)).length;
  const x = best && mineRow ? best.o.v / mineRow.o.v : 1;

  return (
    <div className="mx-auto max-w-[1080px] px-5 pb-16">
      <header className="border-b border-[var(--border)] pb-6 pt-9">
        <h1 className="text-[clamp(24px,4vw,34px)] font-semibold leading-tight tracking-tight">RollerCoin · Optimizador de ligas</h1>
        <p className="mt-2 max-w-[62ch] text-[var(--text-secondary)]">Con tu poder de minado, qué moneda paga más en cada liga y cuánto tardas en llegar al retiro mínimo.</p>
        <div className="mt-3"><Badge tone="success" dot pill>Datos del {stamp(D.asOf)}</Badge></div>
      </header>

      <section className={cn(card, "mt-6 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] items-end gap-4")}>
        <label className="block text-[12.5px] text-[var(--text-secondary)]">Poder de minado total (Eh/s)
          <input className={cn(numInput, "mt-1")} type="number" min={0} step="any" inputMode="decimal" value={power} disabled={mode === "max"} onChange={(e) => setPower(Math.max(0, +e.target.value || 0))} />
        </label>
        <label className="block text-[12.5px] text-[var(--text-secondary)]">Poder de liga: mineros + juegos (Eh/s)
          <input className={cn(numInput, "mt-1")} type="number" min={0} step="any" inputMode="decimal" value={lpower} onChange={(e) => setLpower(Math.max(0, +e.target.value || 0))} />
        </label>
        <div>
          <div className="mb-1 text-[12.5px] text-[var(--text-secondary)]">Tu liga</div>
          <div className="flex items-center gap-3"><LeagueIc n={mine.name} cls="size-10 [image-rendering:pixelated]" />
            <div className="font-semibold">{mine.name}<small className="block text-xs font-normal text-[var(--text-muted)]">{(mine.min / 1e9).toLocaleString("es-ES")} – {mine.max == null ? "∞" : (mine.max / 1e9).toLocaleString("es-ES")} Eh/s</small></div></div>
        </div>
        <div>
          <div className="mb-1 text-[12.5px] text-[var(--text-secondary)]">Potencia con la que se calcula</div>
          <SegmentedControl label="Potencia" value={mode} onValueChange={(v) => setMode(v as "max" | "mine")} options={[{ value: "max", label: "Máx. de cada liga" }, { value: "mine", label: "La mía" }]} />
        </div>
        <Select label="Historial (barras fantasma)" value={String(cmp)} onValueChange={(v) => setCmp(+v)} options={cmpOptions} />
        <div>
          <div className="mb-1 text-[12.5px] text-[var(--text-secondary)]">Periodo</div>
          <SegmentedControl label="Periodo" value={String(p)} onValueChange={(v) => setP(+v)} options={[{ value: "1", label: "Día" }, { value: "7", label: "Semana" }, { value: "30", label: "Mes" }]} />
        </div>
      </section>

      <Tabs value={tab} onValueChange={setTab} className="mt-6">
        <TabsList>
          <TabsTrigger value="coin">Una moneda, todas las ligas</TabsTrigger>
          <TabsTrigger value="league">Una liga, todas las monedas</TabsTrigger>
        </TabsList>

        <TabsContent value="coin" className="pt-5">
          <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Moneda">
            {["TOTAL", ...M.coins].map((c) => (
              <button key={c} aria-pressed={c === coin} onClick={() => setCoin(c)}
                className={cn("flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors", NOUSD.has(c) && "border-dashed",
                  c === coin ? "border-[var(--foreground)] bg-[var(--foreground)] font-semibold text-[var(--background)]" : "border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--foreground)]")}>
                <CoinIc c={c} cls="size-[18px]" />{c === "TOTAL" ? "Total USD" : c}
              </button>
            ))}
          </div>
          <div className="mb-4 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
            <Stat label="Mejor liga" sub={`${fmt(best.o, coin)} / ${per}`}><LeagueIc n={best.l.name} />{best.l.name}</Stat>
            {mineRow
              ? <>
                  <Stat label={`En tu liga (${mine.name})`} sub={`por ${per}`}><Money o={mineRow.o} coin={coin} /></Stat>
                  <Stat up label="Mejor liga vs la tuya" sub={best.l.name === mine.name ? "ya estás en la mejor" : mode === "max" ? "cada liga al máximo de su potencia" : "si tuvieras la misma potencia en ella"}>×{x >= 10 ? x.toFixed(0) : x.toFixed(1).replace(".", ",")}</Stat>
                </>
              : <Stat label={`Tu liga (${mine.name})`} sub="no paga esta moneda">—</Stat>}
          </div>
          <div className={card}>
            <h2 className="flex items-center gap-2 text-[17px] font-semibold"><CoinIc c={coin} />{coin === "TOTAL" ? "todas las monedas" : coin}: ganancia por {per} en cada liga</h2>
            <p className="mb-4 mt-1 text-[13.5px] text-[var(--text-secondary)]">
              {mode === "max" ? "Con la potencia máxima de cada liga (Legend: su mínimo, no tiene tope). " : `Con ${power.toLocaleString("es-ES")} Eh/s en todas. `}
              Ordenadas de menos a más. {best.o.usd ? "En USD." : "En unidades de moneda (sin precio)."}
            </p>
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
                    cls={isMine ? "text-[#f2b441] font-semibold" : far || below ? "text-[var(--text-muted)]" : "text-[var(--text-secondary)]"}
                    bar={isMine ? "bg-[#f2b441]" : far || below ? "bg-[#2f4a66]" : "bg-[#4a86c5]"}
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
            <details className="mt-4"><summary className="cursor-pointer text-[13.5px] text-[var(--text-secondary)] hover:text-[var(--foreground)]">Ver como tabla</summary>
              <Table head={["Liga", "Por día", "Por semana", "Por mes (30 d)"]}
                rows={[...rows].reverse().map((r) => { const d = r.o.v / p; const f = (k: number) => fmt({ v: d * k, usd: r.o.usd }, coin);
                  return [<span className="inline-flex items-center gap-2"><LeagueIc n={r.l.name} cls="size-[18px]" />{r.l.name}</span>, f(1), f(7), f(30)]; })} />
            </details>
          </div>
        </TabsContent>

        <TabsContent value="league" className="pt-5">
          <div className="mb-4 max-w-[300px]">
            <Select label="Liga" value={league} onValueChange={setLeague} options={M.LEAGUES.map((l) => ({ value: l.name, label: l.name }))} />
          </div>
          <div className="mb-4 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
            <Stat label="Moneda que más paga" sub={`${usd(B.best.x.usd! * p)} por ${per}`}><CoinIc c={B.best.c} cls="size-6" />{B.best.c}</Stat>
            {B.withdrawable && <Stat label="Retiro más rápido" sub={`${wdText(B.withdrawable.x.wdDays)} hasta el mínimo`}><CoinIc c={B.withdrawable.c} cls="size-6" />{B.withdrawable.c}</Stat>}
            <Stat label="Suma de todas" sub={`por ${per}, potencia completa en cada una`}><AnimatedCounter value={B.tot * p} prefix="$" decimals={B.tot * p >= 1000 ? 0 : 2} locale="es-ES" /></Stat>
          </div>
          <div className={card}>
            <h2 className="text-[17px] font-semibold">{league}: qué moneda paga más por {per}</h2>
            <p className="mb-4 mt-1 text-[13.5px] text-[var(--text-secondary)]">
              Con {num(M.powerEh(league, o))} Eh/s{mode === "max" ? " (máximo de la liga)" : ""}{league === mine.name ? ", tu liga" : ""}. Ordenadas de menos a más, en USD.
            </p>
            {cmpNote}
            <div className="grid gap-1.5">
              {B.priced.map((r) => {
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
            <Table head={["Moneda", "Por bloque", "Tu cuota de red", "Por día", "Por semana", "Por mes", "USD / mes", "Retiro mín.", "Hasta el retiro"]}
              rows={[...B.priced].reverse().concat(B.internal).map(({ c, x }) => [
                <span className="inline-flex items-center gap-2"><CoinIc c={c} cls="size-[18px]" />{c}</span>,
                num(x.r), `${pct(x.share)} %`, num(x.day), num(x.day * 7), num(x.day * 30), x.usd != null ? usd(x.usd * 30) : "—", x.wd ? num(x.wd) : "—", wdText(x.wdDays)])} />
          </div>
        </TabsContent>
      </Tabs>

      <footer className="pt-8 text-[12.5px] text-[var(--text-muted)]">
        Datos: calculadora pública de minaryganar.com (recompensas por bloque, potencia de red, duración de bloque y precios de Binance). Es una foto del momento: las recompensas, la red y los precios cambian. Estimación, no promesa de ganancias.
      </footer>
    </div>
  );
}
