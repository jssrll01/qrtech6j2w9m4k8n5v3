import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, RotateCcw, Upload, Trash2, AlertTriangle } from 'lucide-react';
import { useQr } from '../lib/QrContext.jsx';
import { saveImage, DOT_STYLES } from '../lib/qr.js';
import { toast, contrastRatio, lumOf } from '../lib/utils.js';
import QrPreview from '../components/QrPreview.jsx';
import { Field, Group, Seg, Switch } from '../components/Form.jsx';

const EYEF = [['square', 'Square'], ['extra-rounded', 'Rounded'], ['dot', 'Circle']];
const EYED = [['square', 'Square'], ['dot', 'Circle']];
const PRESETS = [
  ['Classic', { fg: '#1d4ed8', bg: '#ffffff', gradient: false }],
  ['Ocean', { fg: '#1d4ed8', fg2: '#06b6d4', gradient: true, gradType: 'linear', gradRotation: 45, bg: '#ffffff' }],
  ['Sky', { fg: '#0284c7', bg: '#f0f9ff', gradient: false }],
  ['Navy', { fg: '#1e3a8a', fg2: '#3b82f6', gradient: true, gradType: 'radial', gradRotation: 0, bg: '#ffffff' }],
  ['Midnight', { fg: '#0f172a', bg: '#ffffff', gradient: false }],
];
const TABS = [['colors', 'Colors'], ['pattern', 'Pattern'], ['logo', 'Logo'], ['frame', 'Frame']];

export default function Designer() {
  const { design: d, patch, reset, content } = useQr();
  const [tab, setTab] = useState('colors');
  const [busy, setBusy] = useState('');
  const data = content || 'https://qrtech.app';
  const low = contrastRatio(d.fg, d.bg) < 3 || (d.gradient && contrastRatio(d.fg2, d.bg) < 3);
  const inverted = lumOf(d.fg) > lumOf(d.bg);

  const save = async (kind) => {
    setBusy(kind);
    try { await saveImage(d, data, kind, 'qrtech-design'); toast('Saved'); }
    catch { toast('Could not save this QR code'); }
    setBusy('');
  };
  const onLogo = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\//.test(file.type)) return toast('Choose an image file');
    if (file.size > 1.5 * 1024 * 1024) return toast('Logo must be under 1.5 MB');
    const r = new FileReader();
    r.onload = () => patch({ logo: String(r.result) });
    r.readAsDataURL(file);
  };

  return (
    <div className="split rev">
      <div className="dprev">
        <div className="card">
          <QrPreview design={d} data={data} size={420} />
          {!content && <small className="hint center">Sample preview. <Link to="/">Create content</Link> to preview your own.</small>}
        </div>
      </div>
      <div className="stack">
        <section className="card">
          <Seg value={tab} onChange={setTab} options={TABS} />
          <div className="form">
            {tab === 'colors' && (<>
              <div className="chips">{PRESETS.map(([n, p]) => <button type="button" key={n} className="chip" onClick={() => patch(p)}>{n}</button>)}</div>
              <div className="grid2">
                <Field label="Foreground"><input type="color" value={d.fg} onChange={(e) => patch({ fg: e.target.value })} /></Field>
                <Field label="Background"><input type="color" value={d.bg} onChange={(e) => patch({ bg: e.target.value })} /></Field>
              </div>
              <Switch checked={d.gradient} onChange={(v) => patch({ gradient: v })} label="Gradient" />
              {d.gradient && (<>
                <div className="grid2">
                  <Field label="Second color"><input type="color" value={d.fg2} onChange={(e) => patch({ fg2: e.target.value })} /></Field>
                  <Group label="Type"><Seg value={d.gradType} onChange={(v) => patch({ gradType: v })} options={[['linear', 'Linear'], ['radial', 'Radial']]} /></Group>
                </div>
                <Field label={'Angle ' + d.gradRotation + '\u00b0'}><input className="range" type="range" min="0" max="360" step="5" value={d.gradRotation} onChange={(e) => patch({ gradRotation: Number(e.target.value) })} /></Field></>)}
              {(low || inverted) && <div className="note warn"><AlertTriangle size={16} />{low ? 'Low contrast. This code may not scan.' : 'Light code on a dark background does not scan on every reader.'}</div>}
            </>)}
            {tab === 'pattern' && (<>
              <Group label="Dot pattern"><div className="chips wrapc">{DOT_STYLES.map(([v, l]) => <button type="button" key={v} className={'chip' + (d.dots === v ? ' on' : '')} onClick={() => patch({ dots: v })}>{l}</button>)}</div></Group>
              <Group label="Eye frame"><Seg value={d.eyeFrame} onChange={(v) => patch({ eyeFrame: v })} options={EYEF} /></Group>
              <Group label="Eye dot"><Seg value={d.eyeDot} onChange={(v) => patch({ eyeDot: v })} options={EYED} /></Group>
              <Switch checked={d.eyeCustom} onChange={(v) => patch({ eyeCustom: v })} label="Custom eye color" />
              {d.eyeCustom && <Field label="Eye color"><input type="color" value={d.eyeColor} onChange={(e) => patch({ eyeColor: e.target.value })} /></Field>}
            </>)}
            {tab === 'logo' && (<>
              <label className="btn"><Upload size={16} />Choose logo<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden onChange={onLogo} /></label>
              {d.logo ? (<>
                <div className="logoRow"><img src={d.logo} alt="Logo" /><button type="button" className="btn" onClick={() => patch({ logo: '' })}><Trash2 size={16} />Remove</button></div>
                <Field label={'Logo size ' + Math.round(d.logoSize * 100) + '%'}><input className="range" type="range" min="0.15" max="0.5" step="0.01" value={d.logoSize} onChange={(e) => patch({ logoSize: Number(e.target.value) })} /></Field>
              </>) : <p className="muted">PNG, JPG, WebP or SVG, up to 1.5 MB.</p>}
              <small className="hint">A logo switches the code to high error correction so it stays scannable.</small>
            </>)}
            {tab === 'frame' && (<>
              <Group label="Frame"><Seg value={d.frame} onChange={(v) => patch({ frame: v })} options={[['none', 'None'], ['box', 'Box'], ['bottom', 'Bottom'], ['top', 'Top']]} /></Group>
              {(d.frame === 'bottom' || d.frame === 'top') && <Field label="Call-to-action label"><input value={d.cta} maxLength={24} onChange={(e) => patch({ cta: e.target.value })} placeholder="SCAN ME" /></Field>}
              {d.frame !== 'none' && (
                <div className="grid2">
                  <Field label="Frame color"><input type="color" value={d.frameColor} onChange={(e) => patch({ frameColor: e.target.value })} /></Field>
                  <Field label="Label color"><input type="color" value={d.frameText} onChange={(e) => patch({ frameText: e.target.value })} /></Field>
                </div>)}
              <Field label={'Rounded corners ' + d.radius + '%'}><input className="range" type="range" min="0" max="30" step="1" value={d.radius} onChange={(e) => patch({ radius: Number(e.target.value) })} /></Field>
            </>)}
          </div>
        </section>
        <div className="row">
          <button type="button" className="btn primary" disabled={!!busy} onClick={() => save('png')}><Download size={16} />Save PNG</button>
          <button type="button" className="btn" disabled={!!busy} onClick={() => save('svg')}><Download size={16} />Save SVG</button>
          <button type="button" className="btn ghost" onClick={reset}><RotateCcw size={16} />Reset</button>
        </div>
      </div>
    </div>
  );
}
