import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, ImageUp, History, Copy, ExternalLink, Trash2, Download, X, ScanLine } from 'lucide-react';
import { decodeFile } from '../lib/scan.js';
import { toCSV } from '../lib/csv.js';
import { copyText, canOpen, openLink, kindOf, downloadBlob, toast } from '../lib/utils.js';
import { Seg } from '../components/Form.jsx';

const KEY = 'qrtech_history';
const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch { return []; } };

function Actions({ r, onDelete }) {
  return (
    <div className="row sm">
      <button type="button" className="btn" onClick={() => copyText(r.text)}><Copy size={15} />Copy</button>
      {canOpen(r.text) && <button type="button" className="btn primary" onClick={() => openLink(r.text)}><ExternalLink size={15} />Open</button>}
      {onDelete && <button type="button" className="btn ghost" onClick={onDelete} aria-label="Delete"><Trash2 size={15} /></button>}
    </div>
  );
}

export default function Scanner() {
  const [tab, setTab] = useState('camera');
  const [hist, setHist] = useState(load);
  const [result, setResult] = useState(null);
  const [on, setOn] = useState(false);
  const [err, setErr] = useState('');
  const video = useRef(null), canvas = useRef(null), raf = useRef(0), stream = useRef(null);

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(hist)); } catch { /* storage full */ } }, [hist]);

  const found = useCallback((text, src) => {
    const item = { id: Date.now() + Math.random().toString(36).slice(2, 6), text, at: new Date().toISOString(), src };
    setResult(item);
    setHist((h) => (h[0] && h[0].text === text && Date.now() - new Date(h[0].at).getTime() < 5000 ? h : [item, ...h].slice(0, 300)));
    if (navigator.vibrate) navigator.vibrate(60);
  }, []);

  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current);
    if (stream.current) { stream.current.getTracks().forEach((t) => t.stop()); stream.current = null; }
    if (video.current) video.current.srcObject = null;
    setOn(false);
  }, []);

  const loop = useCallback(() => {
    const v = video.current, c = canvas.current;
    if (v && c && v.readyState >= 2 && v.videoWidth) {
      const w = Math.min(640, v.videoWidth), h = Math.round((v.videoHeight * w) / v.videoWidth);
      c.width = w; c.height = h;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(v, 0, 0, w, h);
      const code = jsQR(x.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
      if (code && code.data) { found(code.data, 'Camera'); stop(); return; }
    }
    raf.current = requestAnimationFrame(loop);
  }, [found, stop]);

  const start = async () => {
    setErr(''); setResult(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return setErr('Camera is not supported in this browser.');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      stream.current = s;
      video.current.srcObject = s;
      await video.current.play();
      setOn(true);
      raf.current = requestAnimationFrame(loop);
    } catch (e) {
      stop();
      setErr(e && e.name === 'NotAllowedError' ? 'Camera permission was denied. Allow camera access in your browser settings.'
        : e && e.name === 'NotFoundError' ? 'No camera was found on this device.' : 'Could not start the camera.');
    }
  };

  useEffect(() => { if (tab !== 'camera') stop(); }, [tab, stop]);
  useEffect(() => stop, [stop]);

  const onFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setErr(''); setResult(null);
    try {
      const text = await decodeFile(file);
      if (text) found(text, 'Image'); else setErr('No QR code found in this image. Try a sharper, closer picture.');
    } catch { setErr('Could not read this image.'); }
  };

  const exportCSV = () => {
    const rows = [['Scanned at', 'Source', 'Type', 'Content'], ...hist.map((h) => [new Date(h.at).toLocaleString(), h.src, kindOf(h.text), h.text])];
    downloadBlob(new Blob([toCSV(rows)], { type: 'text/csv;charset=utf-8' }), 'qrtech-scan-history.csv');
  };
  const exportJSON = () => downloadBlob(new Blob([JSON.stringify(hist, null, 2)], { type: 'application/json' }), 'qrtech-scan-history.json');
  const clearAll = () => { if (window.confirm('Delete all scan history?')) { setHist([]); toast('History cleared'); } };

  return (
    <div className="stack">
      {result && (
        <section className="card result">
          <div className="between"><span className="kind">{kindOf(result.text)}</span><button type="button" className="btn ghost sm" onClick={() => setResult(null)} aria-label="Close"><X size={16} /></button></div>
          <p className="code">{result.text}</p>
          <Actions r={result} />
        </section>
      )}
      <section className="card">
        <Seg value={tab} onChange={setTab} options={[['camera', 'Camera'], ['image', 'Image'], ['history', 'History (' + hist.length + ')']]} />
        <div className="form">
          {tab === 'camera' && (<>
            <div className={'cam' + (on ? ' on' : '')}>
              <video ref={video} playsInline muted />
              {!on && <div className="camph"><Camera size={34} /><p>Point your camera at a QR code.</p></div>}
              {on && <span className="reticle" />}
              <canvas ref={canvas} hidden />
            </div>
            {on ? <button type="button" className="btn" onClick={stop}><X size={16} />Stop camera</button>
              : <button type="button" className="btn primary" onClick={start}><ScanLine size={16} />Start camera</button>}
          </>)}
          {tab === 'image' && (<>
            <label className="drop"><ImageUp size={30} /><span>Choose a photo or screenshot with a QR code</span><input type="file" accept="image/*" hidden onChange={onFile} /></label>
          </>)}
          {tab === 'history' && (<>
            <div className="row">
              <button type="button" className="btn" disabled={!hist.length} onClick={exportCSV}><Download size={15} />CSV</button>
              <button type="button" className="btn" disabled={!hist.length} onClick={exportJSON}><Download size={15} />JSON</button>
              <button type="button" className="btn ghost" disabled={!hist.length} onClick={clearAll}><Trash2 size={15} />Clear</button>
            </div>
            {!hist.length ? <div className="ph"><History size={30} /><p>No scans yet.</p></div> : (
              <div className="list">{hist.map((h) => (
                <div key={h.id} className="hitem">
                  <div className="between"><span className="kind">{kindOf(h.text)}</span><small className="muted">{new Date(h.at).toLocaleString()} {'\u00b7'} {h.src}</small></div>
                  <p className="code">{h.text}</p>
                  <Actions r={h} onDelete={() => setHist((x) => x.filter((y) => y.id !== h.id))} />
                </div>
              ))}</div>
            )}
          </>)}
          {err && <div className="note bad">{err}</div>}
        </div>
      </section>
    </div>
  );
}
