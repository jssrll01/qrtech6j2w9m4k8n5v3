import { useMemo, useState } from 'react';
import { Upload, FileDown, FileText, Trash2, Wand2 } from 'lucide-react';
import { useQr } from '../lib/QrContext.jsx';
import { composeCanvas, composeSVG, canvasBlob, DOT_STYLES } from '../lib/qr.js';
import { parseCSV } from '../lib/csv.js';
import { downloadBlob, slug, toast } from '../lib/utils.js';
import QrPreview from '../components/QrPreview.jsx';
import { Field, Group, Seg, Switch } from '../components/Form.jsx';

const MAX = 1000;
const SAMPLE = 'data,name\nhttps://example.com,Example\nhttps://qrtech.app,QRTECH\nhttps://www.google.com/maps?q=14.5995,120.9842,Manila';
const pad4 = (n) => String(n).padStart(4, '0');
const tick = () => new Promise((r) => setTimeout(r, 0));

export default function Bulk() {
  const { design } = useQr();
  const [tab, setTab] = useState('data');
  const [text, setText] = useState('');
  const [mode, setMode] = useState('auto');
  const [prefix, setPrefix] = useState('qr');
  const [start, setStart] = useState(1);
  const [size, setSize] = useState(600);
  const [match, setMatch] = useState(true);
  const [local, setLocal] = useState(() => ({ fg: design.fg, bg: design.bg, dots: design.dots, frame: design.frame, cta: design.cta }));
  const [busy, setBusy] = useState('');
  const [prog, setProg] = useState(0);
  const [err, setErr] = useState('');

  const bd = useMemo(() => (match ? design : { ...design, gradient: false, ...local }), [match, design, local]);

  const items = useMemo(() => {
    const rows = parseCSV(text);
    if (!rows.length) return { list: [], over: 0 };
    const h = rows[0].map((x) => x.trim().toLowerCase());
    const di = h.findIndex((x) => ['data', 'content', 'url', 'text', 'value', 'link'].includes(x));
    const hasHeader = di >= 0;
    const body = hasHeader ? rows.slice(1) : rows;
    const ni = hasHeader ? h.findIndex((x) => ['name', 'label', 'filename', 'title'].includes(x)) : (body.some((r) => r.length > 1 && (r[1] || '').trim()) ? 1 : -1);
    const dc = hasHeader ? di : 0;
    const all = body.map((r) => ({ data: (r[dc] || '').trim(), name: ni >= 0 ? (r[ni] || '').trim() : '' })).filter((r) => r.data);
    const used = new Set();
    const pre = slug(prefix) || 'qr';
    const list = all.slice(0, MAX).map((r, i) => {
      const auto = pre + '-' + pad4(i + (Number(start) || 1));
      let base = mode === 'name' ? slug(r.name) : mode === 'content' ? slug(r.data) : auto;
      if (!base) base = auto;
      let nm = base, k = 2;
      while (used.has(nm)) nm = base + '-' + k++;
      used.add(nm);
      return { data: r.data, name: nm };
    });
    return { list, over: Math.max(0, all.length - MAX) };
  }, [text, mode, prefix, start]);
  const list = items.list;

  const onFile = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return toast('File must be under 2 MB');
    const r = new FileReader();
    r.onload = () => { setText(String(r.result)); toast('Imported'); };
    r.readAsText(file);
  };

  const run = async (kind) => {
    if (!list.length || busy) return;
    setBusy(kind); setErr(''); setProg(0);
    const failed = [];
    let made = 0;
    try {
      if (kind === 'pdf') {
        const { jsPDF } = await import('jspdf');
        const doc = new jsPDF({ unit: 'mm', format: 'a4' });
        for (let i = 0; i < list.length; i++) {
          const it = list[i], slot = i % 12;
          if (i > 0 && slot === 0) doc.addPage();
          try {
            const c = await composeCanvas(bd, it.data, 400);
            const w = 50, h = (50 * c.height) / c.width;
            const x = 12 + (slot % 3) * 62 + 6, y = 12 + Math.floor(slot / 3) * 68;
            doc.addImage(c.toDataURL('image/png'), 'PNG', x, y, w, h);
            doc.setFontSize(7); doc.setTextColor(71, 85, 105);
            doc.text(it.name.slice(0, 30), x + w / 2, y + h + 4, { align: 'center' });
            made++;
          } catch { failed.push(it.name); }
          setProg(i + 1); await tick();
        }
        if (made) downloadBlob(doc.output('blob'), 'qrtech-bulk.pdf');
      } else {
        const { default: JSZip } = await import('jszip');
        const zip = new JSZip();
        for (let i = 0; i < list.length; i++) {
          const it = list[i];
          try {
            if (kind === 'png') zip.file(it.name + '.png', await canvasBlob(await composeCanvas(bd, it.data, size)));
            else zip.file(it.name + '.svg', await composeSVG(bd, it.data, size));
            made++;
          } catch { failed.push(it.name); }
          setProg(i + 1); await tick();
        }
        if (made) downloadBlob(await zip.generateAsync({ type: 'blob' }), 'qrtech-bulk-' + kind + '.zip');
      }
      if (!made) setErr('No codes could be generated. The content may be too long.');
      else if (failed.length) setErr(failed.length + ' code(s) were skipped (content too long): ' + failed.slice(0, 5).join(', ') + (failed.length > 5 ? '...' : ''));
      else toast('Export ready');
    } catch { setErr('Export failed. Try fewer codes or a smaller size.'); }
    setBusy('');
  };

  return (
    <div className="stack">
      <section className="card">
        <h1 className="h1">Bulk QR codes</h1>
        <Seg value={tab} onChange={setTab} options={[['data', 'Data'], ['style', 'Style'], ['export', 'Export']]} />
        <div className="form">
          {tab === 'data' && (<>
            <Field label="Content, one per line, or CSV with data and name columns" hint={list.length + ' code(s) ready' + (items.over ? ' (' + items.over + ' over the ' + MAX + ' limit were ignored)' : '')}>
              <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={'https://example.com\nhttps://qrtech.app'} spellCheck={false} />
            </Field>
            <div className="row">
              <label className="btn"><Upload size={16} />Import CSV<input type="file" accept=".csv,.txt,text/csv,text/plain" hidden onChange={onFile} /></label>
              <button type="button" className="btn" onClick={() => setText(SAMPLE)}><Wand2 size={16} />Sample</button>
              <button type="button" className="btn ghost" disabled={!text} onClick={() => setText('')}><Trash2 size={16} />Clear</button>
            </div>
            <Group label="File naming"><Seg value={mode} onChange={setMode} options={[['auto', 'Auto number'], ['name', 'Name column'], ['content', 'From content']]} /></Group>
            {mode === 'auto' && (
              <div className="grid2">
                <Field label="Prefix"><input value={prefix} maxLength={20} onChange={(e) => setPrefix(e.target.value)} autoCapitalize="none" /></Field>
                <Field label="Start at"><input type="number" min="0" max="99999" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
              </div>)}
          </>)}
          {tab === 'style' && (<>
            <Switch checked={match} onChange={setMatch} label="Use the Designer style (colors, pattern, logo, frame)" />
            {!match && (<>
              <div className="grid2">
                <Field label="Foreground"><input type="color" value={local.fg} onChange={(e) => setLocal({ ...local, fg: e.target.value })} /></Field>
                <Field label="Background"><input type="color" value={local.bg} onChange={(e) => setLocal({ ...local, bg: e.target.value })} /></Field>
              </div>
              <Group label="Dot pattern"><div className="chips wrapc">{DOT_STYLES.map(([v, l]) => <button type="button" key={v} className={'chip' + (local.dots === v ? ' on' : '')} onClick={() => setLocal({ ...local, dots: v })}>{l}</button>)}</div></Group>
              <Group label="Frame"><Seg value={local.frame} onChange={(v) => setLocal({ ...local, frame: v })} options={[['none', 'None'], ['box', 'Box'], ['bottom', 'Bottom'], ['top', 'Top']]} /></Group>
              {(local.frame === 'bottom' || local.frame === 'top') && <Field label="Call-to-action label"><input value={local.cta} maxLength={24} onChange={(e) => setLocal({ ...local, cta: e.target.value })} /></Field>}
              <small className="hint">Logo and eye styles still come from the Designer.</small>
            </>)}
          </>)}
          {tab === 'export' && (<>
            <Group label="Image size (PNG and SVG)"><Seg value={size} onChange={setSize} options={[[300, '300 px'], [600, '600 px'], [1000, '1000 px']]} /></Group>
            <div className="row">
              <button type="button" className="btn primary" disabled={!list.length || !!busy} onClick={() => run('png')}><FileDown size={16} />PNG zip</button>
              <button type="button" className="btn primary" disabled={!list.length || !!busy} onClick={() => run('svg')}><FileDown size={16} />SVG zip</button>
              <button type="button" className="btn primary" disabled={!list.length || !!busy} onClick={() => run('pdf')}><FileText size={16} />PDF</button>
            </div>
            {busy && <div><div className="prog"><i style={{ width: (list.length ? (prog / list.length) * 100 : 0) + '%' }} /></div><small className="hint">{prog} of {list.length}</small></div>}
            {err && <div className="note bad">{err}</div>}
            {!list.length && <p className="muted">Add content on the Data tab first.</p>}
          </>)}
        </div>
      </section>
      {list.length > 0 && (
        <section className="card">
          <b>Preview</b>
          <div className="thumbs">{list.slice(0, 4).map((it) => (
            <div key={it.name} className="thumb"><QrPreview design={bd} data={it.data} size={180} className="mini" /><small>{it.name}</small></div>
          ))}</div>
        </section>
      )}
    </div>
  );
}
