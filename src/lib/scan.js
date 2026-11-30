import jsQR from 'jsqr';

export function decodeCanvas(ctx, w, h) {
  const d = ctx.getImageData(0, 0, w, h);
  const c = jsQR(d.data, w, h, { inversionAttempts: 'attemptBoth' });
  return c && c.data ? c.data : null;
}

export async function decodeFile(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('bad image')); i.src = url; });
    for (const max of [1600, 1000, 600]) {
      const sc = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * sc)), h = Math.max(1, Math.round(img.naturalHeight * sc));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0, w, h);
      const r = decodeCanvas(x, w, h);
      if (r) return r;
    }
    return null;
  } finally { URL.revokeObjectURL(url); }
}
