/* Baseline data (Settings): the value of each existing asset per year, optional area and source.
   Draft prototype. Assets live in Settings, Assets; a missing one can be created from here with the same Add asset form.
   All names, prices, dates and sources below are made-up sample data. */
import React, { useState } from 'react';
import {
  Button, Table, TableHeader, TableBody, Column, Row, Cell, SearchField, Input, Checkbox,
  ComboBox, Label, Popover, ListBox, ListBoxItem, ListBoxSection, Header, Text,
} from 'react-aria-components';
import { Plus, Pencil, Upload, Download, Check, ChevronDown, MoreHorizontal, ExternalLink } from 'lucide-react';
import { DButton, FilterSelect, Pagination, ClickMenu, Badge } from './ui.jsx';
import { Tooltip, FileUpload } from '../lib/index';
import { Dlg, Field, SelectField } from './kit.jsx';
import { createStore, useStore } from './store.js';
import { assetStore, AssetDialog, SECTORS } from './assets.jsx';

const CUR = 'HTG';
const THIS_YEAR = 2026;
const TODAY = '2026-12-07';
const AREAS = ['Whole country', 'Artibonite', 'Centre', "Grand'Anse", 'Nippes', 'Nord', 'Nord-Est', 'Nord-Ouest', 'Ouest', 'Sud', 'Sud-Est'];
const sectorOf = (a) => (a?.sectors?.length ? a.sectors[0] : 'No sector');
const unitOf = (a) => a?.unit || 'unit';
const day = (iso) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

let n = 0;
const V = (asset, year, area, repl, repair, source, published, def = true) => {
  const at = `${Math.min(year, THIS_YEAR)}-02-15`;
  return { id: ++n, asset, year, area, repl, repair, source, published, link: '', notes: '', def, changed: at, history: [{ at, who: 'Admin, DGPC Haiti', action: 'Added' }] };
};
const valueStore = createStore([
  V(5, 2026, 'Whole country', 1450000, 320000, 'Ministry of Housing price list', 'January 2026'),
  V(5, 2026, 'Ouest', 1820000, 410000, 'Ministry of Housing price list', 'January 2026'),
  V(5, 2025, 'Whole country', 1310000, 290000, 'Ministry of Housing price list', 'February 2025'),
  V(5, 2026, 'Whole country', 1600000, '', 'Global exposure model', '2025', false),
  V(6, 2026, 'Whole country', 380000, 90000, 'Ministry of Housing price list', 'January 2026'),
  V(6, 2025, 'Whole country', 350000, 85000, 'Ministry of Housing price list', 'February 2025'),
  V(1, 2026, 'Whole country', 26000000, 5200000, 'Ministry of Public Works price list', 'March 2026'),
  V(2, 2025, 'Whole country', 41000000, 8500000, 'Ministry of Public Works price list', 'March 2025'),
  V(7, 2026, 'Whole country', 98000000, 21000000, 'Ministry of Public Works price list', 'March 2026'),
  V(7, 2026, "Grand'Anse", 118000000, 26000000, 'Ministry of Public Works price list', 'March 2026'),
  V(8, 2026, 'Whole country', 14500000, 3100000, 'Ministry of Public Works price list', 'March 2026'),
  V(9, 2024, 'Whole country', 2400000, '', 'Ministry of Public Works price list', 'April 2024'),
  V(11, 2026, 'Whole country', 9800000, 1900000, 'Field survey', ''),
  V(15, 2026, 'Whole country', 6200000, 1400000, 'Ministry of Agriculture', 'February 2026'),
  V(17, 2026, 'Sud', 520000, 140000, 'Field survey', ''),
  V(18, 2025, 'Whole country', 61000, 15000, 'Field survey', ''),
]);

const nf = (v) => Number(v).toLocaleString('en-GB');
const amount = (v, unit) => (v === '' || v == null ? <span className="text-fg-2">Not given</span> : <span>{nf(v)} <span className="text-fg-2">per {unit}</span></span>);
const plain = (v) => (v === '' || v == null ? <span className="text-fg-2">Not given</span> : nf(v));
const digits = (s) => String(s ?? '').replace(/[\s,]/g, '');
const badNum = (s) => String(s ?? '') !== '' && !/^\d+(\.\d+)?$/.test(digits(s));
const sep = (s) => { if (badNum(s)) return String(s); const d = digits(s); if (!d) return ''; const [i, f] = d.split('.'); return nf(i) + (f !== undefined ? `.${f}` : ''); };
const LABELS = { year: 'Year', area: 'Area', repl: 'Replacement', repair: 'Repair', source: 'Source', published: 'Published', link: 'Link', notes: 'Notes', def: 'Default source' };
const show = (k, v) => (k === 'def' ? (v ? 'yes' : 'no') : v === '' || v == null ? 'none' : k === 'repl' || k === 'repair' ? nf(v) : String(v));

/* Asset picker. Search matches name, sector, category and national ID (every word must match somewhere).
   With nothing typed, assets are grouped by sector (an asset with several sectors is under each); a sector chosen
   in the page filter limits the groups to that sector. When nothing matches at all, offers to create the asset. */
const hay = (a) => [a.name, ...(a.sectors || []), a.category, a.nationalId].filter(Boolean).join(' ').toLowerCase();
function AssetPicker({ assets, value, onChange, error, onCreate, scope = 'All' }) {
  const A = Object.fromEntries(assets.map((a) => [a.id, a]));
  const home = (id) => { const a = A[id]; const sc = a?.sectors?.length ? a.sectors : ['No sector']; return `s:${sc.includes(scope) ? scope : sc[0]}:${id}`; };
  const [text, setText] = useState(value != null ? A[value]?.name ?? '' : '');
  const [key, setKey] = useState(value != null ? home(value) : null);
  const typed = text.trim() && !(value != null && text === A[value]?.name);
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = typed ? assets.filter((a) => words.every((w) => hay(a).includes(w)))
    .sort((x, y) => (y.name.toLowerCase().includes(words[0]) - x.name.toLowerCase().includes(words[0])) || x.name.localeCompare(y.name)) : [];
  const groups = typed ? [] : [...SECTORS, 'No sector'].filter((sc) => scope === 'All' || sc === scope).map((sc) => ({
    sc, list: assets.filter((a) => (a.sectors?.length ? a.sectors.includes(sc) : sc === 'No sector')).sort((x, y) => x.name.localeCompare(y.name)),
  })).filter((g) => g.list.length);
  const item = (a, k) => (
    <ListBoxItem key={k} id={k} textValue={a.name} className="menu-item bd-opt">
      {({ isSelected }) => (<>
        <span className="option-label flex flex-col">
          <span>{a.name}</span>
          <span className="text-sm text-fg-2">{[(a.sectors || []).join(', ') || 'No sector', a.category, a.nationalId].filter(Boolean).join(' · ')}</span>
        </span>
        {isSelected && <Check className="i" aria-hidden="true" />}
      </>)}
    </ListBoxItem>
  );
  return (
    <ComboBox className="field" selectedKey={key} inputValue={text} onInputChange={setText} defaultFilter={() => true}
      onSelectionChange={(k) => { if (k == null) return; const id = Number(String(k).split(':').pop()); setKey(home(id)); setText(A[id].name); onChange(id); }}
      isInvalid={!!error} menuTrigger="focus" allowsEmptyCollection>
      <Label className="field-label">Asset<span className="font-normal text-fg-2"> (required)</span></Label>
      <div className="relative">
        <Input className="input w-full" placeholder="Search by name, sector, category or national ID" style={{ paddingRight: 36 }} />
        <Button className="icon-btn absolute right-1 top-1/2 -translate-y-1/2" aria-label="Show assets"><ChevronDown className="i" aria-hidden="true" /></Button>
      </div>
      {error ? <Text slot="errorMessage" className="field-error">{error}</Text>
        : <Text slot="description" className="field-help">{scope !== 'All' ? `Showing ${scope} assets. Type to search all assets.` : 'From Settings, Assets. Missing one? Type its name to create it.'}</Text>}
      <Popover className="pop" offset={4}>
        <div className="pop-card" style={{ minWidth: 'var(--trigger-width)', maxHeight: 360, overflow: 'auto' }}>
          <ListBox className="menu-list" renderEmptyState={() => (
            <div className="flex flex-col items-start gap-1 p-2">
              <span className="text-fg-2">No asset matches "{text}".</span>
              <DButton variant="link" onPress={() => onCreate(text.trim())}><Plus className="i" aria-hidden="true" />Create "{text.trim()}" as a new asset</DButton>
            </div>
          )}>
            {typed ? hits.map((a) => item(a, `a:${a.id}`)) : groups.map((g) => (
              <ListBoxSection key={g.sc} id={g.sc}>
                <Header className="bd-sec">{g.sc}</Header>
                {g.list.map((a) => item(a, `s:${g.sc}:${a.id}`))}
              </ListBoxSection>
            ))}
          </ListBox>
        </div>
      </Popover>
    </ComboBox>
  );
}

function ValueDialog({ item, preset, scope, values, assets, onAddAsset, onClose, onSave }) {
  const A = Object.fromEntries(assets.map((a) => [a.id, a]));
  const [f, setF] = useState({
    asset: item?.asset ?? preset ?? null, year: String(item?.year ?? THIS_YEAR), area: item?.area ?? 'Whole country',
    repl: sep(item?.repl ?? ''), repair: sep(item?.repair ?? ''), source: item?.source ?? '', published: item?.published ?? '',
    link: item?.link ?? '', notes: item?.notes ?? '', def: item?.def ?? false,
  });
  const [err, setErr] = useState({});
  const [creating, setCreating] = useState(null);
  const set = (k) => (v) => { setF((x) => ({ ...x, [k]: v })); setErr((e) => ({ ...e, [k]: '' })); };
  const asset = A[f.asset];
  const twins = values.filter((v) => v.id !== item?.id && v.asset === f.asset && String(v.year) === f.year && v.area === f.area);
  const curDefault = twins.find((v) => v.def);
  const save = () => {
    const e = {};
    if (!f.asset) e.asset = 'Select an asset, or type a name to create one.';
    const y = Number(f.year);
    if (!/^\d{4}$/.test(f.year) || y < 1950 || y > THIS_YEAR + 1) e.year = `Enter a year between 1950 and ${THIS_YEAR + 1}.`;
    if (badNum(f.repl)) e.repl = 'Use numbers only, for example 1,450,000.';
    else if (!digits(f.repl) || Number(digits(f.repl)) <= 0) e.repl = 'Enter the replacement cost per unit.';
    if (badNum(f.repair)) e.repair = 'Use numbers only, for example 320,000.';
    else if (digits(f.repair) && digits(f.repl) && !badNum(f.repl) && Number(digits(f.repair)) > Number(digits(f.repl))) e.repair = 'Repair is more than replacement. Check the numbers.';
    if (!f.source.trim()) e.source = 'Enter where the value comes from.';
    else if (asset && twins.some((v) => v.source.trim().toLowerCase() === f.source.trim().toLowerCase())) e.source = `There is already a value from this source for ${asset.name}, ${f.year}, ${f.area}. Edit that one instead.`;
    if (f.link.trim() && !/^https?:\/\/\S+\.\S+/.test(f.link.trim())) e.link = 'Enter a full web address, starting with https://';
    setErr(e);
    if (Object.values(e).some(Boolean)) return;
    onSave({ ...f, year: y, repl: Number(digits(f.repl)), repair: digits(f.repair) ? Number(digits(f.repair)) : '', source: f.source.trim(), link: f.link.trim(), published: f.published.trim(), def: twins.length ? f.def : true }, twins);
  };
  return (
    <>
      <Dlg wide title={item ? 'Edit value' : 'Add value'} onClose={onClose} submitLabel={item ? 'Save changes' : 'Add value'} onSubmit={save}>
        {item ? (
          <div className="field"><span className="field-label">Asset</span><span className="text-fg">{asset.name} <span className="text-fg-2">· {sectorOf(asset)}</span></span></div>
        ) : <AssetPicker key={assets.length} scope={scope} assets={assets} value={f.asset} onChange={set('asset')} error={err.asset} onCreate={setCreating} />}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Field label="Year" value={f.year} onChange={set('year')} error={err.year} inputMode="numeric" help="Used for damage from this year on, until a newer value." />
          <SelectField label="Area" items={AREAS.map((a) => ({ id: a, label: a }))} value={f.area} onChange={set('area')} help="Whole country unless prices differ in this area." />
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Field label={`Replacement cost per ${unitOf(asset)} (${CUR})`} value={f.repl} onChange={(v) => set('repl')(sep(v))} error={err.repl} inputMode="decimal" help="To rebuild or replace one unit." />
          <Field label={`Repair cost per ${unitOf(asset)} (${CUR})`} optional value={f.repair} onChange={(v) => set('repair')(sep(v))} error={err.repair} inputMode="decimal" help="A typical repair. Shown as a hint in Damages." />
        </div>
        <Field label="Source" value={f.source} onChange={set('source')} error={err.source} help="Who published the price, for example Ministry of Housing price list." />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Field label="Published" optional value={f.published} onChange={set('published')} help="When the source was published, for example March 2026." />
          <Field label="Link to the source" optional value={f.link} onChange={set('link')} error={err.link} inputMode="url" help="A web address where others can check the price." />
        </div>
        {twins.length > 0 && (
          <Checkbox className="check" isSelected={f.def} onChange={set('def')}>
            <span className="box" aria-hidden="true"><Check className="i" /></span>
            <span>Use this source as the default instead<span className="block text-fg-2">{curDefault ? `${curDefault.source} is the default for ${asset?.name}, ${f.year}, ${f.area} now.` : `Another source has a value for ${asset?.name}, ${f.year}, ${f.area}.`} Damages uses the default.</span></span>
          </Checkbox>
        )}
        <Field label="Notes" optional multiline value={f.notes} onChange={set('notes')} />
      </Dlg>
      {creating != null && (
        <AssetDialog initialName={creating} onClose={() => setCreating(null)}
          onSave={(a) => { const id = onAddAsset(a); setCreating(null); set('asset')(id); }} />
      )}
    </>
  );
}

/* Reads a CSV with a header row: asset, year, area, replacement, repair, source. */
function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const split = (l) => { const out = []; let cur = ''; let q = false; for (let i = 0; i < l.length; i += 1) { const c = l[i]; if (c === '"') { if (q && l[i + 1] === '"') { cur += '"'; i += 1; } else q = !q; } else if (c === ',' && !q) { out.push(cur.trim()); cur = ''; } else cur += c; } out.push(cur.trim()); return out; };
  const head = split(lines[0] || '').map((h) => h.toLowerCase());
  const col = (row, names) => { const i = head.findIndex((h) => names.some((nm) => h.startsWith(nm))); return i < 0 ? '' : row[i] ?? ''; };
  return lines.slice(1).map((l, i) => { const r = split(l); return { line: i + 2, asset: col(r, ['asset', 'name']), year: col(r, ['year']), area: col(r, ['area']), repl: col(r, ['replacement', 'repl']), repair: col(r, ['repair']), source: col(r, ['source']) }; });
}

export function BaselineView({ notify }) {
  const [assets, setAssets] = useStore(assetStore);
  const [values, setValues] = useStore(valueStore);
  const A = Object.fromEntries(assets.map((a) => [a.id, a]));
  const [q, setQ] = useState('');
  const [sector, setSector] = useState('All');
  const [year, setYear] = useState('All');
  const [area, setArea] = useState('All');
  const [missing, setMissing] = useState(false);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(25);
  const [dlg, setDlg] = useState(null);
  const [files, setFiles] = useState([]);
  const [fileErr, setFileErr] = useState('');
  const [check, setCheck] = useState(null);
  const [creating, setCreating] = useState(null); // { name, from: 'search' | 'import' }
  const close = () => { setDlg(null); setFiles([]); setFileErr(''); setCheck(null); };

  const addAsset = (f) => { const id = Date.now(); assetStore.set((l) => [{ id, builtIn: false, ...f }, ...l]); notify(`${f.name} was added to Assets.`); return id; };

  const years = [...new Set(values.map((v) => v.year))].sort((a, b) => b - a);
  const withValue = new Set(values.filter((v) => v.year === THIS_YEAR).map((v) => v.asset));
  const noValue = assets.filter((a) => !withValue.has(a.id)).sort((x, y) => x.name.localeCompare(y.name));
  const inSector = (a) => sector === 'All' || (a?.sectors || []).includes(sector);
  const ql = q.toLowerCase();
  const matchV = (v) => inSector(A[v.asset]) && (!q || A[v.asset].name.toLowerCase().includes(ql) || v.source.toLowerCase().includes(ql));

  const filtered = values.filter((v) => A[v.asset] && matchV(v) && (year === 'All' || String(v.year) === year) && (area === 'All' || v.area === area));
  const rows = [...filtered].sort((x, y) => A[x.asset].name.localeCompare(A[y.asset].name) || y.year - x.year || (x.area === y.area ? 0 : x.area === 'Whole country' ? -1 : y.area === 'Whole country' ? 1 : x.area.localeCompare(y.area)) || (y.def - x.def));
  const oneAsset = new Set(rows.map((v) => v.asset)).size === 1 && q ? rows[0].asset : undefined;
  const missRows = noValue.filter((a) => inSector(a) && (!q || a.name.toLowerCase().includes(ql)));
  const p = Math.min(page, Math.max(1, Math.ceil(rows.length / size)));
  const items = rows.slice((p - 1) * size, p * size);
  const filtering = q || sector !== 'All' || year !== 'All' || area !== 'All';
  const reset = () => { setQ(''); setSector('All'); setYear('All'); setArea('All'); setPage(1); };

  const saveValue = (f, twins, id) => {
    const old = id && values.find((x) => x.id === id);
    const diff = old ? Object.keys(LABELS).filter((k) => String(old[k] ?? '') !== String(f[k] ?? '')).map((k) => `${LABELS[k]}: ${show(k, old[k])} to ${show(k, f[k])}`) : [];
    if (old && !diff.length) { close(); notify('No changes to save.'); return; }
    const newId = Date.now();
    setValues((l) => {
      let next = id
        ? l.map((x) => (x.id === id ? { ...x, ...f, changed: TODAY, history: [...x.history, { at: TODAY, who: 'You (Admin)', action: 'Changed', detail: diff }] } : x))
        : [{ id: newId, ...f, changed: TODAY, history: [{ at: TODAY, who: 'You (Admin)', action: 'Added' }] }, ...l];
      const me = id || newId;
      if (twins.length && f.def) next = next.map((x) => (twins.some((t) => t.id === x.id) ? { ...x, def: false } : x.id === me ? { ...x, def: true } : x));
      return next;
    });
    close();
    notify(id ? 'Changes saved. Records already saved keep the value they used.' : `Value added for ${A[f.asset].name}, ${f.year}, ${f.area}.`);
  };

  const runCheck = async (fl, list = assets) => {
    const rs = parseCsv(await fl.text());
    const find = (s) => list.find((a) => a.name.toLowerCase() === s.toLowerCase() || (a.nationalId && a.nationalId.toLowerCase() === s.toLowerCase()));
    const out = { file: fl.name, total: rs.length, ok: [], dup: 0, errors: [] };
    rs.forEach((r) => {
      const a = r.asset && find(r.asset);
      const y = Number(r.year);
      const ar = r.area ? AREAS.find((x) => x.toLowerCase() === r.area.toLowerCase()) : 'Whole country';
      const err = (msg, create) => out.errors.push({ line: r.line, msg, create });
      if (!r.asset) return err('the asset is missing.');
      if (!a) return err(`"${r.asset}" is not in Assets.`, r.asset);
      if (!/^\d{4}$/.test(r.year) || y < 1950 || y > THIS_YEAR + 1) return err(`the year is missing or not between 1950 and ${THIS_YEAR + 1}.`);
      if (!ar) return err(`"${r.area}" is not an area.`);
      if (badNum(r.repl) || !Number(digits(r.repl))) return err('the replacement cost is missing or not a number.');
      if (badNum(r.repair)) return err('the repair cost is not a number.');
      const repl = Number(digits(r.repl)); const repair = digits(r.repair) ? Number(digits(r.repair)) : '';
      if (repair !== '' && repair > repl) return err('repair is more than replacement.');
      if (!r.source) return err('the source is missing.');
      if (values.concat(out.ok).some((v) => v.asset === a.id && v.year === y && v.area === ar && v.source.toLowerCase() === r.source.toLowerCase())) { out.dup += 1; return null; }
      out.ok.push({ asset: a.id, year: y, area: ar, repl, repair, source: r.source, published: '', link: '', notes: '' });
      return null;
    });
    setCheck(out);
  };

  const missTable = (
    <section className="card overflow-hidden" aria-label={`Assets without a ${THIS_YEAR} value`}>
      <div className="overflow-x-auto">
        <Table aria-label={`Assets without a ${THIS_YEAR} value`} className="dtable dtable-static bd-table">
          <TableHeader>
            <Column isRowHeader className="t-th">Asset</Column>
            <Column className="t-th">Sector</Column>
            <Column className="t-th">Latest value ({CUR})</Column>
            <Column className="t-th"><span className="sr-only">Actions</span></Column>
          </TableHeader>
          <TableBody items={missRows} renderEmptyState={() => <div className="p-6 text-fg-2">{filtering ? 'No asset without a value matches these filters.' : `Every asset has a ${THIS_YEAR} value.`}</div>}>
            {(a) => {
              const last = values.filter((v) => v.asset === a.id && v.area === 'Whole country' && v.def).sort((x, y) => y.year - x.year)[0];
              return (
                <Row id={a.id}>
                  <Cell data-label="Asset">{a.name}</Cell>
                  <Cell data-label="Sector">{sectorOf(a)}</Cell>
                  <Cell className="tnum" data-label={`Latest value (${CUR})`}>{last ? <span>{amount(last.repl, unitOf(a))} <span className="text-fg-2">({last.year})</span></span> : <span className="text-fg-2">None yet</span>}</Cell>
                  <Cell className="num"><DButton variant="secondary" aria-label={`Add value for ${a.name}`} onPress={() => setDlg({ kind: 'add', asset: a.id })}><Plus className="i" aria-hidden="true" />Add value</DButton></Cell>
                </Row>
              );
            }}
          </TableBody>
        </Table>
      </div>
    </section>
  );

  const hist = dlg?.kind === 'history' && (values.find((x) => x.id === dlg.item.id) || dlg.item);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4 pt-8 pb-6">
        <div className="min-w-0 max-w-[640px] flex-1 basis-[320px]">
          <h1 className="t-page-title">Baseline data</h1>
          <p className="mt-1 text-fg-2">What each asset costs to replace or repair, by year and area. Damages records use these values to calculate the cost of damage.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <DButton variant="secondary" onPress={() => setDlg({ kind: 'import' })}><Upload className="i" aria-hidden="true" />Import values</DButton>
          <DButton variant="secondary" onPress={() => notify(`${rows.length} values exported to CSV.`)}><Download className="i" aria-hidden="true" />Export CSV</DButton>
          <DButton variant="primary" onPress={() => setDlg({ kind: 'add', asset: oneAsset })}><Plus className="i" aria-hidden="true" />Add value</DButton>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pb-4" role="search">
        <SearchField style={{ width: 300, maxWidth: '100%' }} aria-label="Search by asset or source" value={q} onChange={(v) => { setQ(v); setPage(1); }}>
          <Input className="input w-full" placeholder="Search by asset or source" />
        </SearchField>
        <FilterSelect label="Sector" allLabel="All sectors" options={['All', ...SECTORS]} value={sector} onChange={(v) => { setSector(v); setPage(1); }} />
        {!missing && <FilterSelect label="Year" allLabel="All years" options={['All', ...years.map(String)]} value={year} onChange={(v) => { setYear(v); setPage(1); }} />}
        {!missing && <FilterSelect label="Area" allLabel="All areas" options={['All', ...AREAS]} value={area} onChange={(v) => { setArea(v); setPage(1); }} />}
        <Checkbox className="check ml-1" isSelected={missing} onChange={(v) => { setMissing(v); setPage(1); }}>
          <span className="box" aria-hidden="true"><Check className="i" /></span>
          <span>Assets without a {THIS_YEAR} value ({noValue.length})</span>
        </Checkbox>
        {filtering && <DButton variant="ghost" className="ml-auto" onPress={reset}>Clear filters</DButton>}
      </div>

      {missing ? missTable : (
        <section className="card overflow-hidden" aria-label="Values">
          <div className="overflow-x-auto">
            <Table aria-label="Values" className="dtable dtable-static bd-table">
              <TableHeader>
                <Column isRowHeader className="t-th">Asset</Column>
                <Column className="t-th">Unit</Column>
                <Column className="t-th">Year</Column>
                <Column className="t-th">Area</Column>
                <Column className="t-th num">Replacement ({CUR})</Column>
                <Column className="t-th num">Repair ({CUR})</Column>
                <Column className="t-th">Source</Column>
                <Column className="t-th">Last changed</Column>
                <Column className="t-th"><span className="sr-only">Actions</span></Column>
              </TableHeader>
              <TableBody items={items} renderEmptyState={() => {
                const bare = q && assets.find((a) => a.name.toLowerCase().includes(ql) && !values.some((v) => v.asset === a.id));
                const none = q && !assets.some((a) => a.name.toLowerCase().includes(ql)) && !values.some((v) => v.source.toLowerCase().includes(ql));
                return (
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 p-6 text-fg-2">
                    {bare ? <><span>{bare.name} has no values yet.</span><DButton variant="link" onPress={() => setDlg({ kind: 'add', asset: bare.id })}><Plus className="i" aria-hidden="true" />Add a value for {bare.name}</DButton></>
                      : none ? <><span>No asset called "{q}".</span><DButton variant="link" onPress={() => setCreating({ name: q, from: 'search' })}><Plus className="i" aria-hidden="true" />Create "{q}" as a new asset</DButton><DButton variant="link" onPress={reset}>Clear filters</DButton></>
                        : <><span>No values match these filters.</span><DButton variant="link" onPress={reset}>Clear filters</DButton></>}
                  </div>
                );
              }}>
                {(v) => {
                  const a = A[v.asset];
                  const multi = values.some((x) => x.id !== v.id && x.asset === v.asset && x.year === v.year && x.area === v.area);
                  const label = `${a.name}, ${v.year}, ${v.area}`;
                  return (
                    <Row id={v.id}>
                      <Cell data-label="Asset">{a.name}</Cell>
                      <Cell data-label="Unit">{unitOf(a)}</Cell>
                      <Cell className="tnum" data-label="Year">{v.year}</Cell>
                      <Cell data-label="Area">{v.area}</Cell>
                      <Cell className="num tnum" data-label={`Replacement (${CUR})`}>{plain(v.repl)}</Cell>
                      <Cell className="num tnum" data-label={`Repair (${CUR})`}>{plain(v.repair)}</Cell>
                      <Cell className="bd-wrap" data-label="Source">
                        <span className="inline-flex flex-wrap items-center gap-2">
                          {v.link ? <a href={v.link} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-1">{v.source}<ExternalLink className="i" aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a> : <span>{v.source}</span>}
                          {multi && v.def && <Badge tone="info">Default</Badge>}
                        </span>
                      </Cell>
                      <Cell className="tnum" data-label="Last changed">{day(v.changed)}</Cell>
                      <Cell className="num">
                        <span className="inline-flex gap-1">
                          <Tooltip text="Edit value"><Button className="icon-btn" aria-label={`Edit ${label}`} onPress={() => setDlg({ kind: 'edit', item: v })}><Pencil className="i" aria-hidden="true" /></Button></Tooltip>
                          <ClickMenu placement="bottom end" trigger={<Button className="icon-btn" aria-label={`More actions for ${label}`}><MoreHorizontal className="i" aria-hidden="true" /></Button>}
                            items={[{ id: 'history', label: 'History' }, { id: 'delete', label: 'Delete' }]}
                            onAction={(k) => setDlg({ kind: k, item: v })} />
                        </span>
                      </Cell>
                    </Row>
                  );
                }}
              </TableBody>
            </Table>
          </div>
          {rows.length > 0 && <Pagination total={rows.length} page={p} pageSize={size} onPage={setPage} onPageSize={(k) => { setSize(k); setPage(1); }} noun="values" />}
        </section>
      )}
      <p className="mt-3 text-sm text-fg-2">Damages uses the value for the record's asset, year and area, or the whole-country value if the area has none. Records keep the value they used when a value here changes.</p>
      <div className="h-16" />

      {dlg?.kind === 'add' && <ValueDialog preset={dlg.asset} scope={sector} values={values} assets={assets} onAddAsset={addAsset} onClose={close} onSave={(f, twins) => saveValue(f, twins)} />}
      {dlg?.kind === 'edit' && <ValueDialog key={dlg.item.id} item={dlg.item} values={values} assets={assets} onAddAsset={addAsset} onClose={close} onSave={(f, twins) => saveValue(f, twins, dlg.item.id)} />}

      {hist && (
        <Dlg title={`${A[hist.asset].name}, ${hist.year}, ${hist.area}`} onClose={close}>
          <p className="text-fg-2">{hist.source}{hist.published ? `, published ${hist.published}` : ''}.</p>
          <ol className="flex flex-col">
            {[...hist.history].reverse().map((h, i) => (
              <li key={i} className="grid grid-cols-[110px_minmax(0,1fr)] gap-3 border-b border-[var(--border)] py-2 last:border-0">
                <span className="tnum text-fg-2">{day(h.at)}</span>
                <span>
                  <span className="text-fg">{h.action}</span> <span className="text-fg-2">by {h.who}</span>
                  {h.detail?.length > 0 && <ul className="mt-1 text-sm text-fg-2">{h.detail.map((d) => <li key={d}>{d}</li>)}</ul>}
                </span>
              </li>
            ))}
          </ol>
        </Dlg>
      )}

      {dlg?.kind === 'delete' && (
        <Dlg alert destructive title="Delete value?" onClose={close} submitLabel="Delete value"
          onSubmit={() => { setValues((l) => l.filter((x) => x.id !== dlg.item.id)); notify('Value deleted. Records that used it keep their saved value.'); close(); }}>
          <p>The {dlg.item.year} value for <strong>{A[dlg.item.asset].name}</strong> ({dlg.item.area}) will be deleted. Damages records already saved keep the value they used. New records will use another value, or ask for the cost.</p>
        </Dlg>
      )}

      {dlg?.kind === 'import' && (
        <Dlg wide title="Import values" onClose={close} submitLabel={check ? (check.ok.length ? `Import ${check.ok.length} ${check.ok.length === 1 ? 'value' : 'values'}` : 'Close') : 'Check file'}
          onSubmit={async () => {
            if (!files.length) { setFileErr('Choose a CSV file to import.'); return; }
            if (!check) { await runCheck(files[0]); return; }
            if (check.ok.length) {
              const stamp = Date.now();
              setValues((l) => [...check.ok.map((v, i) => ({ id: stamp + i, ...v, def: !l.some((x) => x.asset === v.asset && x.year === v.year && x.area === v.area && x.def), changed: TODAY, history: [{ at: TODAY, who: 'You (Admin)', action: `Imported from ${check.file}` }] })), ...l]);
              const skipped = check.dup + check.errors.length;
              notify(`${check.ok.length} ${check.ok.length === 1 ? 'value' : 'values'} imported.${skipped ? ` ${skipped} ${skipped === 1 ? 'row was' : 'rows were'} skipped.` : ''}`);
            }
            close();
          }}>
          {!check ? (
            <>
              <p>One row per value, with a first row of column names: asset (name or national ID), year, area (empty for the whole country), replacement, repair, source. Export the list to get a file in this format.</p>
              <div className="flex flex-col gap-2">
                <FileUpload hint="One CSV file, up to 10 MB" onFiles={(fl) => { setFiles(fl.slice(0, 1)); setFileErr(''); }} />
                {files.length > 0 && <p className="text-fg" role="status">Selected file: {files[0].name}</p>}
                {fileErr && <p className="field-error" role="alert">{fileErr}</p>}
              </div>
            </>
          ) : (
            <>
              <p role="status">Checked <strong>{check.file}</strong>: {check.total} {check.total === 1 ? 'row' : 'rows'}. Nothing is saved until you import.</p>
              <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2">
                <dt>New values</dt><dd className="tnum text-right text-fg">{check.ok.length}</dd>
                <dt>Already here (skipped)</dt><dd className="tnum text-right text-fg">{check.dup}</dd>
                <dt>Rows with errors (skipped)</dt><dd className="tnum text-right text-fg">{check.errors.length}</dd>
              </dl>
              {check.errors.length > 0 && (
                <>
                  <ul className="flex flex-col gap-1 text-fg-2">
                    {check.errors.slice(0, 8).map((e) => (
                      <li key={e.line}>Row {e.line}: {e.msg}{e.create && <> <DButton variant="link" onPress={() => setCreating({ name: e.create, from: 'import' })}>Create "{e.create}" as a new asset</DButton></>}</li>
                    ))}
                    {check.errors.length > 8 && <li>And {check.errors.length - 8} more.</li>}
                  </ul>
                  <DButton variant="link" className="self-start" onPress={() => notify(`${check.errors.length} rows with errors exported to CSV. Fix them and import the file again.`)}><Download className="i" aria-hidden="true" />Export rows with errors</DButton>
                </>
              )}
            </>
          )}
        </Dlg>
      )}

      {creating && (
        <AssetDialog initialName={creating.name} onClose={() => setCreating(null)}
          onSave={(f) => {
            const id = addAsset(f);
            const from = creating.from;
            setCreating(null);
            if (from === 'import') runCheck(files[0], assetStore.get());
            else { setQ(''); setDlg({ kind: 'add', asset: id }); }
          }} />
      )}
    </>
  );
}
