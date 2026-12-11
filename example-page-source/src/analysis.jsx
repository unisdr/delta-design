import React, { useMemo, useState } from 'react';
import { Tabs, TabList, Tab, TabPanel, Switch, Table, TableHeader, TableBody, Row, Cell, Column } from 'react-aria-components';
import { Download, Link2, SearchX } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from 'recharts';
import { DButton, FilterSelect, SortColumn, sortRows, Pagination } from './ui.jsx';
import { SegmentedButton } from '../lib/index';
import { ChartCard, ChartTip, INK } from './views.jsx';

/* ---------- Example data: Haiti, 2015 to 2026. Seeded, so every load is the same. ---------- */
const AREAS = ['Artibonite', 'Centre', "Grand'Anse", 'Nippes', 'Nord', 'Nord-Est', 'Nord-Ouest', 'Ouest', 'Sud', 'Sud-Est'];
const HAZARDS = ['Flood', 'Tropical cyclone', 'Drought', 'Earthquake', 'Landslide', 'Storm surge'];
const SECTORS = ['Housing', 'Agriculture', 'Transport', 'Education', 'Health', 'Water and sanitation', 'Energy', 'Commerce'];
const YEARS = Array.from({ length: 12 }, (_, i) => 2015 + i);
const CUR = 'HTG';

function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const r = rng(20261211);
const pick = (a, w) => { const x = r() * w.reduce((s, v) => s + v, 0); let c = 0; for (let i = 0; i < a.length; i++) { c += w[i]; if (x < c) return a[i]; } return a[a.length - 1]; };
const int = (a, b) => Math.round(a + r() * (b - a));
// Severity per hazard: [deaths, affected, damage in HTG million]
const SEV = { Flood: [6, 9000, 300], 'Tropical cyclone': [25, 45000, 2200], Drought: [0, 30000, 500], Earthquake: [40, 20000, 1800], Landslide: [5, 900, 60], 'Storm surge': [3, 3500, 150] };
const SECTOR_W = { Flood: [3, 3, 2, 1, 1, 2, 1, 1], 'Tropical cyclone': [4, 3, 2, 2, 1, 1, 2, 2], Drought: [0, 8, 0, 0, 1, 3, 0, 1], Earthquake: [5, 0, 2, 3, 2, 1, 1, 2], Landslide: [3, 1, 4, 0, 0, 1, 0, 0], 'Storm surge': [3, 2, 2, 0, 0, 1, 1, 2] };

const EVENTS = [];
const HAZARDOUS = []; // hazardous events: every recorded hazard, with or without impact
let n = 1;
YEARS.forEach((y) => {
  const count = int(9, 16);
  for (let i = 0; i < count; i++) {
    const hazard = pick(HAZARDS, [9, 4, 2, 1, 4, 2]);
    const area = pick(AREAS, [3, 1, 2, 2, 2, 1, 2, 4, 3, 2]);
    const month = hazard === 'Tropical cyclone' ? int(6, 11) : int(1, 12);
    const date = `${y}-${String(month).padStart(2, '0')}-${String(int(1, 28)).padStart(2, '0')}`;
    HAZARDOUS.push({ hazard, area, year: y, impact: r() < 0.62 });
    if (!HAZARDOUS[HAZARDOUS.length - 1].impact) continue;
    const big = r() < 0.08 ? int(5, 12) : 1;
    const [d, a, dm] = SEV[hazard];
    const k = (0.3 + r() * 1.4) * big;
    const deaths = Math.round(d * k * r() * 2);
    const affected = Math.round(a * k);
    const damage = Math.round(dm * k * 1e6);
    const w = SECTOR_W[hazard]; const ws = w.reduce((s, v) => s + v, 0);
    const bySector = Object.fromEntries(SECTORS.map((s, j) => [s, Math.round((damage * w[j]) / ws)]));
    const women = Math.round(affected * (0.42 + r() * 0.12));
    const knownSex = Math.round(affected * (0.7 + r() * 0.25));
    const children = Math.round(knownSex * 0.36), older = Math.round(knownSex * 0.09);
    EVENTS.push({
      id: `EV-${y}-${String(n++).padStart(4, '0')}`, name: `${hazard}, ${area}`, hazard, area, year: y, date,
      published: r() < 0.86,
      deaths, missing: Math.round(deaths * r() * 0.3), injured: Math.round(deaths * (1.5 + r() * 4) + affected * 0.002),
      affected, displaced: Math.round(affected * (hazard === 'Drought' ? 0.02 : 0.08 + r() * 0.2)),
      damage, losses: Math.round(damage * (0.2 + r() * 0.5)), bySector,
      women: Math.min(women, knownSex), men: knownSex - Math.min(women, knownSex),
      children, adults: knownSex - children - older, older,
      disability: Math.round(affected * (0.03 + r() * 0.03)), poverty: Math.round(affected * (0.2 + r() * 0.3)),
      dwDamaged: Math.round(affected / (8 + r() * 6)), dwDestroyed: Math.round(affected / (40 + r() * 60)),
      health: hazard === 'Drought' ? 0 : int(0, big > 1 ? 12 : 2), schools: hazard === 'Drought' ? 0 : int(0, big > 1 ? 30 : 4),
    });
  }
});

/* ---------- Helpers ---------- */
const full = new Intl.NumberFormat('en-GB');
const compact = new Intl.NumberFormat('en-GB', { notation: 'compact', maximumFractionDigits: 1 });
const num = (v) => full.format(v);
const money = (v) => `${CUR} ${compact.format(v)}`;
const sum = (rows, k) => rows.reduce((s, e) => s + e[k], 0);
const by = (rows, key, keys, measure) => keys.map((x) => ({ h: x, v: sum(rows.filter((e) => e[key] === x), measure) }));
const csv = (name) => () => window.__notify?.(`${name}.csv downloaded.`);

const PERIODS = ['All', 'Last 5 years', 'Last 10 years', ...[...YEARS].reverse().map(String)];
const inPeriod = (p, y) => p === 'All' || (p === 'Last 5 years' ? y > 2021 : p === 'Last 10 years' ? y > 2016 : String(y) === p);
const MEASURES = [
  { id: 'deaths', label: 'Deaths', unit: 'deaths', fmt: num },
  { id: 'affected', label: 'People affected', unit: 'people', fmt: num },
  { id: 'damage', label: 'Damage', unit: '', fmt: money },
];

/* ---------- Building blocks ---------- */
function Empty({ children = 'No records match these filters.', onClear }) {
  return (
    <div className="state">
      <SearchX className="state-icon" aria-hidden="true" />
      <p className="text-fg-2">{children}</p>
      {onClear && <DButton variant="secondary" onPress={onClear}>Clear filters</DButton>}
    </div>
  );
}

function HBars({ data, unit, fmt = num, onPick, label }) {
  const rows = data.filter((d) => d.v > 0).sort((a, b) => b.v - a.v);
  if (!rows.length) return <Empty>Nothing recorded for these filters.</Empty>;
  const top = rows[0];
  return (
    <div style={{ height: rows.length * 32 + 8 }} role="img" aria-label={`${label}. Highest: ${top.h}, ${fmt(top.v)} ${unit}.`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 72, bottom: 0, left: 8 }} accessibilityLayer>
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="h" tickLine={false} axisLine={false} width={132} tick={{ fill: 'var(--fg)', fontSize: 14 }} />
          <Tooltip content={<ChartTip unit={unit} fmt={fmt} />} cursor={{ fill: 'var(--inset)' }} />
          <Bar dataKey="v" isAnimationActive={false} fill="var(--accent)" radius={[0, 4, 4, 0]} barSize={14}
            cursor={onPick ? 'pointer' : undefined} onClick={onPick ? (d) => onPick(d.h ?? d.payload?.h) : undefined}>
            <LabelList dataKey="v" position="right" fill="var(--fg-2)" fontSize={12} formatter={fmt} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function YearBars({ data, unit, fmt = num, label, line }) {
  if (!data.some((d) => d.v > 0)) return <Empty>Nothing recorded for these filters.</Empty>;
  const top = data.reduce((a, b) => (b.v > a.v ? b : a));
  const C = line ? LineChart : BarChart;
  return (
    <div style={{ height: 260 }} role="img" aria-label={`${label}, ${data[0].h} to ${data[data.length - 1].h}. Highest in ${top.h}: ${fmt(top.v)} ${unit}.`}>
      <ResponsiveContainer width="100%" height="100%">
        <C data={data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }} accessibilityLayer>
          <CartesianGrid vertical={false} stroke="var(--border-subtle)" />
          <XAxis dataKey="h" tickLine={false} axisLine={{ stroke: 'var(--border)' }} tick={{ fill: INK, fontSize: 12 }} />
          <YAxis tickLine={false} axisLine={false} tick={{ fill: INK, fontSize: 12 }} width={56} tickFormatter={(v) => compact.format(v)} />
          <Tooltip content={<ChartTip unit={unit} fmt={fmt} />} cursor={line ? { stroke: 'var(--border-strong)' } : { fill: 'var(--inset)' }} />
          {line
            ? <Line type="linear" isAnimationActive={false} dataKey="v" stroke="var(--accent)" strokeWidth={2} dot={false} activeDot={{ r: 5, fill: 'var(--accent)', stroke: 'var(--surface)', strokeWidth: 2 }} />
            : <Bar dataKey="v" isAnimationActive={false} fill="var(--accent)" radius={[4, 4, 0, 0]} barSize={14} />}
        </C>
      </ResponsiveContainer>
    </div>
  );
}

/* Two series side by side, in the first two category colours, with a legend. */
function PairBars({ data, a, b, unit, fmt = num, label, vertical }) {
  if (!data.some((d) => d.a || d.b)) return <Empty>Nothing recorded for these filters.</Empty>;
  return (
    <div className="flex flex-col gap-2">
    <div className="flex gap-4 t-label text-fg-2" aria-hidden="true">
      <span className="inline-flex items-center gap-2"><span className="inline-block size-[10px] rounded-[2px]" style={{ background: 'var(--chart-category-1)' }} />{a}</span>
      <span className="inline-flex items-center gap-2"><span className="inline-block size-[10px] rounded-[2px]" style={{ background: 'var(--chart-category-2)' }} />{b}</span>
    </div>
    <div style={{ height: vertical ? data.length * 40 : 260 }} role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout={vertical ? 'vertical' : 'horizontal'} margin={{ top: 8, right: 16, bottom: 0, left: vertical ? 8 : 0 }} barGap={2} accessibilityLayer>
          {!vertical && <CartesianGrid vertical={false} stroke="var(--border-subtle)" />}
          {vertical
            ? <><XAxis type="number" hide /><YAxis type="category" dataKey="h" tickLine={false} axisLine={false} width={150} tick={{ fill: 'var(--fg)', fontSize: 14 }} /></>
            : <><XAxis dataKey="h" tickLine={false} axisLine={{ stroke: 'var(--border)' }} tick={{ fill: INK, fontSize: 12 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: INK, fontSize: 12 }} width={56} tickFormatter={(v) => compact.format(v)} /></>}
          <Tooltip content={<PairTip a={a} b={b} fmt={fmt} unit={unit} />} cursor={{ fill: 'var(--inset)' }} />
          <Bar name={a} dataKey="a" isAnimationActive={false} fill="var(--chart-category-1)" radius={vertical ? [0, 4, 4, 0] : [4, 4, 0, 0]} barSize={12} />
          <Bar name={b} dataKey="b" isAnimationActive={false} fill="var(--chart-category-2)" radius={vertical ? [0, 4, 4, 0] : [4, 4, 0, 0]} barSize={12} />
        </BarChart>
      </ResponsiveContainer>
    </div>
    </div>
  );
}
function PairTip({ active, payload, label, a, b, fmt, unit }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="chart-tip">
      <div className="text-fg-2">{label ?? p.h}</div>
      <div className="tnum">{a}: {fmt(p.a)} {unit}</div>
      <div className="tnum">{b}: {fmt(p.b)} {unit}</div>
    </div>
  );
}

/* A share of a whole, as one bar per part, with "Not known" kept visible. */
function Shares({ parts, total, label }) {
  if (!total) return <Empty>Nothing recorded for these filters.</Empty>;
  return (
    <div className="flex flex-col gap-3" role="img" aria-label={`${label}: ${parts.map(([l, v]) => `${l} ${Math.round((v / total) * 100)}%`).join(', ')}.`}>
      {parts.map(([l, v, muted]) => {
        const pc = (v / total) * 100;
        return (
          <div key={l} className="grid items-center gap-3" style={{ gridTemplateColumns: '132px 1fr 112px' }}>
            <span>{l}</span>
            <span className="h-[14px] rounded-r bg-inset" aria-hidden="true">
              <span className="block h-full rounded-r" style={{ width: `${pc}%`, background: muted ? 'var(--fg-3)' : 'var(--accent)' }} />
            </span>
            <span className="tnum text-right text-fg-2">{num(v)} · {Math.round(pc)}%</span>
          </div>
        );
      })}
    </div>
  );
}

function Kpis({ items }) {
  return (
    <section className="card kpis kpis-fixed" style={{ '--kpi-cols': items.length > 5 ? 4 : items.length }} aria-label="Key figures">
      {items.map(([l, v, sub]) => (
        <div className="kpi" key={l}>
          <span className="t-label text-fg-2">{l}</span>
          <span className="t-data-large">{v}</span>
          {sub && <span className="t-label text-fg-2">{sub}</span>}
        </div>
      ))}
    </section>
  );
}

/* ---------- Tabs ---------- */
function Overview({ rows, set, measure, setMeasure, notify }) {
  const m = MEASURES.find((x) => x.id === measure);
  const perYear = YEARS.map((y) => ({ h: String(y), v: sum(rows.filter((e) => e.year === y), measure) }));
  const byHazard = by(rows, 'hazard', HAZARDS, measure);
  const byArea = by(rows, 'area', AREAS, measure);
  const worst = [...rows].sort((a, b) => b.damage - a.damage).slice(0, 5);
  const switcher = <SegmentedButton label="Measure" options={MEASURES.map(({ id, label }) => ({ id, label }))} value={measure} onChange={(k) => setMeasure(String(k))} />;
  return (
    <div className="flex flex-col gap-4">
      <Kpis items={[
        ['Disaster events', num(rows.length)],
        ['Deaths', num(sum(rows, 'deaths'))],
        ['Missing', num(sum(rows, 'missing'))],
        ['Injured or ill', num(sum(rows, 'injured'))],
        ['People affected', num(sum(rows, 'affected'))],
        ['Displaced', num(sum(rows, 'displaced'))],
        ['Damage', money(sum(rows, 'damage'))],
        ['Losses', money(sum(rows, 'losses'))],
      ]} />
      <div className="flex items-center justify-between gap-4 pt-2">
        <h2 className="t-section">Where and when</h2>
        {switcher}
      </div>
      <ChartCard title={`${m.label} per year`} caption="All disaster events in the filters above" cols={['Year', m.label]} rows={perYear.map((d) => [d.h, m.fmt(d.v)])} onDownload={csv(`${m.label} per year`)}>
        <YearBars data={perYear} unit={m.unit} fmt={m.fmt} label={`${m.label} per year`} />
      </ChartCard>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <ChartCard title={`${m.label} by hazard`} caption="Select a bar to show only that hazard" cols={['Hazard', m.label]} rows={byHazard.map((d) => [d.h, m.fmt(d.v)])} onDownload={csv(`${m.label} by hazard`)}>
          <HBars data={byHazard} unit={m.unit} fmt={m.fmt} onPick={(h) => set.hazard(h)} label={`${m.label} by hazard`} />
        </ChartCard>
        <ChartCard title={`${m.label} by area`} caption="Select a bar to show only that area" cols={['Area', m.label]} rows={byArea.map((d) => [d.h, m.fmt(d.v)])} onDownload={csv(`${m.label} by area`)}>
          <HBars data={byArea} unit={m.unit} fmt={m.fmt} onPick={(a) => set.area(a)} label={`${m.label} by area`} />
        </ChartCard>
      </div>
      <section className="card overflow-hidden" aria-label="Most damaging events">
        <div className="flex items-start justify-between gap-4 p-6 pb-4">
          <div><h2 className="t-section">Most damaging events</h2><p className="text-fg-2">By damage. Select an event to open its record.</p></div>
          <button className="icon-btn" aria-label="Download: Most damaging events" onClick={csv('Most damaging events')}><Download className="i" aria-hidden="true" /></button>
        </div>
        {worst.length ? <EventTable rows={worst} notify={notify} label="Most damaging events" /> : <Empty />}
      </section>
    </div>
  );
}

function EventTable({ rows, notify, label, sort, onSortChange }) {
  const Col = sort ? SortColumn : Column;
  const cls = (n) => (sort ? (n ? 'num' : undefined) : `t-th${n ? ' num' : ''}`);
  return (
    <div className="overflow-x-auto">
      <Table aria-label={label} className="dtable" sortDescriptor={sort} onSortChange={onSortChange} onRowAction={(k) => notify(`Opens the record ${k}.`)}>
        <TableHeader>
          <Col id="name" isRowHeader className={cls()}>Event</Col>
          <Col id="date" className={cls()}>Start date</Col>
          <Col id="deaths" className={cls(1)}>Deaths</Col>
          <Col id="affected" className={cls(1)}>People affected</Col>
          <Col id="damage" className={cls(1)}>Damage</Col>
        </TableHeader>
        <TableBody items={rows}>
          {(e) => (
            <Row id={e.id}>
              <Cell><span className="flex flex-col"><span>{e.name}</span><span className="t-label text-fg-2">{e.id}{!e.published && ' · Not published'}</span></span></Cell>
              <Cell className="tnum">{e.date}</Cell>
              <Cell className="num tnum">{num(e.deaths)}</Cell>
              <Cell className="num tnum">{num(e.affected)}</Cell>
              <Cell className="num tnum">{money(e.damage)}</Cell>
            </Row>
          )}
        </TableBody>
      </Table>
    </div>
  );
}

function People({ rows }) {
  const t = (k) => sum(rows, k);
  const aff = t('affected');
  const knownSex = t('women') + t('men');
  const knownAge = t('children') + t('adults') + t('older');
  const perYear = YEARS.map((y) => ({ h: String(y), v: sum(rows.filter((e) => e.year === y), 'deaths') }));
  const effects = [['Deaths', t('deaths')], ['Missing', t('missing')], ['Injured or ill', t('injured')], ['Displaced', t('displaced')], ['People affected', aff]];
  return (
    <div className="flex flex-col gap-4">
      <Kpis items={effects.map(([l, v]) => [l, num(v)])} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <ChartCard title="People affected by sex" caption="Not known: where the record has no breakdown" cols={['Sex', 'People affected']} rows={[['Women', num(t('women'))], ['Men', num(t('men'))], ['Not known', num(aff - knownSex)]]} onDownload={csv('People affected by sex')}>
          <Shares total={aff} label="People affected by sex" parts={[['Women', t('women')], ['Men', t('men')], ['Not known', aff - knownSex, true]]} />
        </ChartCard>
        <ChartCard title="People affected by age" caption="Children 0-17, adults 18-64, older persons 65 and over" cols={['Age group', 'People affected']} rows={[['Children', num(t('children'))], ['Adults', num(t('adults'))], ['Older persons', num(t('older'))], ['Not known', num(aff - knownAge)]]} onDownload={csv('People affected by age')}>
          <Shares total={aff} label="People affected by age" parts={[['Children', t('children')], ['Adults', t('adults')], ['Older persons', t('older')], ['Not known', aff - knownAge, true]]} />
        </ChartCard>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <ChartCard title="Deaths per year" caption="All disaster events in the filters above" cols={['Year', 'Deaths']} rows={perYear.map((d) => [d.h, num(d.v)])} onDownload={csv('Deaths per year')}>
          <YearBars data={perYear} unit="deaths" label="Deaths per year" line />
        </ChartCard>
        <ChartCard title="Groups at higher risk" caption="Share of people affected" cols={['Group', 'People affected']} rows={[['Persons with disabilities', num(t('disability'))], ['People living in poverty', num(t('poverty'))]]} onDownload={csv('Groups at higher risk')}>
          <Shares total={aff} label="Groups at higher risk among people affected" parts={[['With disabilities', t('disability')], ['In poverty', t('poverty')]]} />
        </ChartCard>
      </div>
    </div>
  );
}

function Damage({ rows }) {
  const bySector = SECTORS.map((s) => ({ h: s, a: rows.reduce((x, e) => x + e.bySector[s], 0), b: Math.round(rows.reduce((x, e) => x + e.bySector[s] * (e.losses / e.damage), 0)) }));
  const perYear = YEARS.map((y) => { const rr = rows.filter((e) => e.year === y); return { h: String(y), a: sum(rr, 'damage'), b: sum(rr, 'losses') }; });
  const dw = YEARS.map((y) => { const rr = rows.filter((e) => e.year === y); return { h: String(y), a: sum(rr, 'dwDamaged'), b: sum(rr, 'dwDestroyed') }; });
  return (
    <div className="flex flex-col gap-4">
      <Kpis items={[['Damage', money(sum(rows, 'damage')), 'Cost to repair or replace'], ['Losses', money(sum(rows, 'losses')), 'Lost income and extra costs'], ['Dwellings damaged', num(sum(rows, 'dwDamaged'))], ['Dwellings destroyed', num(sum(rows, 'dwDestroyed'))]]} />
      <ChartCard title="Damage and losses by sector" caption={`In ${CUR}`} cols={['Sector', 'Damage', 'Losses']} rows={bySector.map((d) => [d.h, money(d.a), money(d.b)])} onDownload={csv('Damage and losses by sector')}>
        <PairBars data={[...bySector].sort((x, y) => y.a - x.a)} a="Damage" b="Losses" fmt={money} unit="" label="Damage and losses by sector" vertical />
      </ChartCard>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <ChartCard title="Damage and losses per year" caption={`In ${CUR}, not adjusted for inflation`} cols={['Year', 'Damage', 'Losses']} rows={perYear.map((d) => [d.h, money(d.a), money(d.b)])} onDownload={csv('Damage and losses per year')}>
          <PairBars data={perYear} a="Damage" b="Losses" fmt={money} unit="" label="Damage and losses per year" />
        </ChartCard>
        <ChartCard title="Dwellings damaged and destroyed per year" caption="Counted dwellings" cols={['Year', 'Damaged', 'Destroyed']} rows={dw.map((d) => [d.h, num(d.a), num(d.b)])} onDownload={csv('Dwellings per year')}>
          <PairBars data={dw} a="Damaged" b="Destroyed" fmt={num} unit="dwellings" label="Dwellings damaged and destroyed per year" />
        </ChartCard>
      </div>
    </div>
  );
}

function Events({ rows, hz, notify }) {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(25);
  const [sort, setSort] = useState({ column: 'damage', direction: 'descending' });
  const perYear = YEARS.map((y) => ({ h: String(y), v: rows.filter((e) => e.year === y).length }));
  const byHazard = HAZARDS.map((h) => { const all = hz.filter((e) => e.hazard === h); return { h, a: all.length, b: all.filter((e) => e.impact).length }; });
  const p = Math.min(page, Math.max(1, Math.ceil(rows.length / size)));
  return (
    <div className="flex flex-col gap-4">
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <ChartCard title="Disaster events per year" caption="Hazards that had an impact" cols={['Year', 'Disaster events']} rows={perYear.map((d) => [d.h, d.v])} onDownload={csv('Disaster events per year')}>
          <YearBars data={perYear} unit="events" label="Disaster events per year" />
        </ChartCard>
        <ChartCard title="How often each hazard happens" caption="Hazardous events recorded, and how many became disaster events" cols={['Hazard', 'Hazardous events', 'Became disaster events']} rows={byHazard.map((d) => [d.h, d.a, d.b])} onDownload={csv('Hazard frequency')}>
          <PairBars data={byHazard} a="Hazardous events" b="Became disaster events" fmt={num} unit="" label="Hazardous events recorded, and how many became disaster events, by hazard" vertical />
        </ChartCard>
      </div>
      <section className="card overflow-hidden" aria-label="Disaster events">
        <div className="flex items-start justify-between gap-4 p-6 pb-4">
          <div><h2 className="t-section">Disaster events</h2><p className="text-fg-2">Click a column to sort. Select an event to open its record.</p></div>
          <button className="icon-btn" aria-label="Download: Disaster events" onClick={csv('Disaster events')}><Download className="i" aria-hidden="true" /></button>
        </div>
        {rows.length ? <EventTable rows={sortRows(rows, sort, (e, c) => e[c]).slice((p - 1) * size, p * size)} sort={sort} onSortChange={(d) => { setSort(d); setPage(1); }} notify={notify} label="Disaster events" /> : <Empty />}
        {rows.length > 0 && <Pagination total={rows.length} page={p} pageSize={size} onPage={setPage} onPageSize={(n) => { setSize(n); setPage(1); }} noun="events" />}
      </section>
    </div>
  );
}

function Sendai({ all, area, hazard, unpublished }) {
  const [year, setYear] = useState('2025');
  const rows = all.filter((e) => String(e.year) === year && (area === 'All' || e.area === area) && (hazard === 'All' || e.hazard === hazard) && (unpublished || e.published));
  const sec = (s) => rows.reduce((x, e) => x + e.bySector[s], 0);
  const NP = 'Not computed: needs the population, which DELTA does not hold yet.';
  const IND = [
    ['A-1', 'Deaths and missing persons per 100,000 people', null, NP],
    ['A-2', 'Deaths', num(sum(rows, 'deaths'))],
    ['A-3', 'Missing persons', num(sum(rows, 'missing'))],
    ['B-1', 'People directly affected per 100,000 people', null, NP],
    ['B-2', 'Injured or ill', num(sum(rows, 'injured'))],
    ['B-3', 'People whose dwellings were damaged', null, 'Not computed: needs the average household size. Dwellings damaged: ' + num(sum(rows, 'dwDamaged')) + '.'],
    ['B-4', 'People whose dwellings were destroyed', null, 'Not computed: needs the average household size. Dwellings destroyed: ' + num(sum(rows, 'dwDestroyed')) + '.'],
    ['C-1', 'Direct economic loss in relation to GDP', null, 'Not computed: needs GDP, which DELTA does not hold yet.'],
    ['C-2', 'Direct agricultural loss', money(sec('Agriculture'))],
    ['C-4', 'Direct economic loss in the housing sector', money(sec('Housing'))],
    ['C-5', 'Direct economic loss from damaged critical infrastructure', money(sec('Transport') + sec('Energy') + sec('Water and sanitation'))],
    ['D-2', 'Health facilities damaged or destroyed', num(sum(rows, 'health'))],
    ['D-3', 'Education facilities damaged or destroyed', num(sum(rows, 'schools'))],
  ];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-[640px] text-fg-2">Figures for the Sendai Framework targets, worked out from the records in DELTA. They help prepare the national report; they are not the official submission to the Sendai Framework Monitor.</p>
        <div className="flex items-center gap-2">
          <span className="text-fg-2" id="sendai-year">Reporting year</span>
          <FilterSelect label="Reporting year" allLabel="" options={[...YEARS].reverse().map(String)} value={year} onChange={setYear} />
        </div>
      </div>
      <section className="card overflow-hidden" aria-label="Sendai Framework indicators">
        <div className="flex items-start justify-between gap-4 p-6 pb-4">
          <div><h2 className="t-section">Targets A to D, {year}</h2><p className="text-fg-2">{num(rows.length)} disaster events in {year}</p></div>
          <button className="icon-btn" aria-label="Download: Sendai Framework indicators" onClick={csv(`Sendai indicators ${year}`)}><Download className="i" aria-hidden="true" /></button>
        </div>
        <div className="overflow-x-auto">
          <table className="dtable dtable-static">
            <thead><tr><th className="t-th" style={{ width: 88 }}>Indicator</th><th className="t-th">Measure</th><th className="t-th num">Value</th></tr></thead>
            <tbody>
              {IND.map(([code, label, v, note]) => (
                <tr key={code}>
                  <td className="tnum">{code}</td>
                  <td style={{ whiteSpace: 'normal' }}>{label}{note && <div className="t-label text-fg-2">{note}</div>}</td>
                  <td className="num tnum">{v ?? <span className="text-fg-2">-</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/* ---------- Page ---------- */
export function AnalysisView({ notify, tab = 'overview', setTab }) {
  window.__notify = notify;
  const [period, setPeriod] = useState('All');
  const [area, setArea] = useState('All');
  const [hazard, setHazard] = useState('All');
  const [unpublished, setUnpublished] = useState(false);
  const [measure, setMeasure] = useState('deaths');
  const match = (e) => inPeriod(period, e.year) && (area === 'All' || e.area === area) && (hazard === 'All' || e.hazard === hazard);
  const rows = useMemo(() => EVENTS.filter((e) => match(e) && (unpublished || e.published)), [period, area, hazard, unpublished]);
  const hz = useMemo(() => HAZARDOUS.filter(match), [period, area, hazard]);
  const filtering = period !== 'All' || area !== 'All' || hazard !== 'All';
  const clear = () => { setPeriod('All'); setArea('All'); setHazard('All'); };
  const set = { area: setArea, hazard: setHazard };
  const scope = [period === 'All' ? '2015 to 2026' : period, area === 'All' ? 'all areas' : area, hazard === 'All' ? 'all hazards' : hazard].join(', ');

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 pt-8 pb-6">
        <div>
          <h1 className="t-page-title">Analysis</h1>
          <p className="mt-1 text-fg-2">{unpublished ? 'Published and unpublished records' : 'Published records'} for Haiti: {scope}.</p>
        </div>
        <div className="flex items-center gap-2">
          <DButton variant="secondary" onPress={() => notify('Link copied. It opens this page with the same filters.')}><Link2 className="i" aria-hidden="true" />Copy link</DButton>
          <DButton variant="secondary" onPress={csv('Analysis, all figures')}><Download className="i" aria-hidden="true" />Download all</DButton>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pb-6" role="group" aria-label="Filters">
        <FilterSelect label="Period" allLabel="All years" options={PERIODS} value={period} onChange={setPeriod} />
        <FilterSelect label="Area" allLabel="All areas" options={['All', ...AREAS]} value={area} onChange={setArea} />
        <FilterSelect label="Hazard" allLabel="All hazards" options={['All', ...HAZARDS]} value={hazard} onChange={setHazard} />
        {filtering && <DButton variant="ghost" onPress={clear}>Clear filters</DButton>}
        <Switch className="switch ml-auto" isSelected={unpublished} onChange={setUnpublished}>
          <span className="track"><span className="thumb" /></span>Include unpublished records
        </Switch>
      </div>

      <Tabs selectedKey={tab} onSelectionChange={(k) => setTab(String(k))}>
        <TabList aria-label="What to look at" className="tabs">
          <Tab id="overview" className="tab">Overview</Tab>
          <Tab id="people" className="tab">People</Tab>
          <Tab id="damage" className="tab">Damage and losses</Tab>
          <Tab id="events" className="tab">Events</Tab>
          <Tab id="sendai" className="tab">Sendai Framework</Tab>
        </TabList>
        <TabPanel id="overview" className="pt-6 outline-none">{rows.length ? <Overview rows={rows} set={set} measure={measure} setMeasure={setMeasure} notify={notify} /> : <div className="card"><Empty onClear={clear} /></div>}</TabPanel>
        <TabPanel id="people" className="pt-6 outline-none">{rows.length ? <People rows={rows} /> : <div className="card"><Empty onClear={clear} /></div>}</TabPanel>
        <TabPanel id="damage" className="pt-6 outline-none">{rows.length ? <Damage rows={rows} /> : <div className="card"><Empty onClear={clear} /></div>}</TabPanel>
        <TabPanel id="events" className="pt-6 outline-none"><Events rows={rows} hz={hz} notify={notify} /></TabPanel>
        <TabPanel id="sendai" className="pt-6 outline-none"><Sendai all={EVENTS} area={area} hazard={hazard} unpublished={unpublished} /></TabPanel>
      </Tabs>
      <div className="h-16" />
    </>
  );
}
