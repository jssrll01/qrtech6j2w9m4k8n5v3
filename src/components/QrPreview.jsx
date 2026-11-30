import { useEffect, useState } from 'react';
import { composeDataURL } from '../lib/qr.js';

export default function QrPreview({ design, data, size = 420, className = '' }) {
  const [url, setUrl] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => {
      composeDataURL(design, data, size)
        .then((u) => { if (alive) { setUrl(u); setErr(''); } })
        .catch((e) => { if (alive) { setUrl(''); setErr(/overflow|length/i.test(String(e && e.message)) ? 'Content is too long for a QR code.' : 'Could not draw this QR code.'); } });
    }, 150);
    return () => { alive = false; clearTimeout(t); };
  }, [design, data, size]);
  return (
    <div className={'qrprev ' + className}>
      {err ? <p className="qrerr">{err}</p> : url ? <img src={url} alt="QR code preview" /> : <div className="sk" />}
    </div>
  );
}
