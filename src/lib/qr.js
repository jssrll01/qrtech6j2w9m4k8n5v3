import QRCodeStyling from 'qr-code-styling';
import { downloadBlob } from './utils.js';

export const DOT_STYLES = [['square', 'Square'], ['dots', 'Dots'], ['rounded', 'Rounded'], ['extra-rounded', 'Soft'], ['classy', 'Classy'], ['classy-rounded', 'Classy+']];

export function buildOptions(d, data, size, type = 'canvas') {
  const gr = d.gradient
    ? { type: d.gradType, rotation: (d.gradRotation * Math.PI) / 180, colorStops: [{ offset: 0, color: d.fg }, { offset: 1, color: d.fg2 }] }
    : undefined;
  const eye = d.eyeCustom ? { color: d.eyeColor } : gr ? { gradient: gr } : { color: d.fg };
  return {
    width: size, height: size, type, data: data || ' ', margin: Math.round(size * 0.04),
    qrOptions: { errorCorrectionLevel: d.logo ? 'H' : 'M' },
    dotsOptions: gr ? { type: d.dots, gradient: gr } : { type: d.dots, color: d.fg },
    backgroundOptions: { color: d.bg },
    cornersSquareOptions: { type: d.eyeFrame, ...eye },
    cornersDotOptions: { type: d.eyeDot, ...eye },
    image: d.logo || undefined,
    imageOptions: { crossOrigin: 'anonymous', margin: 4, imageSize: d.logoSize, hideBackgroundDots: true },
  };
}

const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('image')); i.src = src; });

async function rawQR(d, data, size, type) {
  const qr = new QRCodeStyling(buildOptions(d, data, size, type));
  const blob = await qr.getRawData(type === 'svg' ? 'svg' : 'png');
  if (!blob) throw new Error('Could not render the QR code');
  return blob;
}

function geom(d, size) {
  const framed = d.frame !== 'none';
  const pad = framed ? Math.round(size * 0.07) : 0;
  const bar = d.frame === 'bottom' || d.frame === 'top' ? Math.round(size * 0.17) : 0;
  const W = size + pad * 2, H = size + pad * 2 + bar;
  const qy = pad + (d.frame === 'top' ? bar : 0);
  const cy = d.frame === 'top' ? (pad + bar) / 2 : qy + size + (pad + bar) / 2;
  return { framed, pad, bar, W, H, qy, cy };
}

function rrect(x, px, py, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  x.beginPath(); x.moveTo(px + r, py);
  x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r);
  x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath();
}

export async function composeCanvas(d, data, size = 600) {
  const blob = await rawQR(d, data, size, 'canvas');
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadImg(url);
    const g = geom(d, size);
    const c = document.createElement('canvas'); c.width = g.W; c.height = g.H;
    const x = c.getContext('2d');
    const r = Math.round((g.W * d.radius) / 100);
    rrect(x, 0, 0, g.W, g.H, r); x.fillStyle = g.framed ? d.frameColor : d.bg; x.fill();
    x.save(); rrect(x, g.pad, g.qy, size, size, g.framed ? Math.round(r * 0.6) : r); x.clip();
    x.drawImage(img, g.pad, g.qy, size, size); x.restore();
    const t = String(d.cta || '').trim();
    if (g.bar && t) {
      x.fillStyle = d.frameText; x.textAlign = 'center'; x.textBaseline = 'middle';
      let fs = Math.round(g.bar * 0.5);
      const font = (n) => '700 ' + n + 'px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
      x.font = font(fs);
      while (x.measureText(t).width > g.W - g.pad * 2 && fs > 10) { fs -= 2; x.font = font(fs); }
      x.fillText(t, g.W / 2, g.cy);
    }
    return c;
  } finally { URL.revokeObjectURL(url); }
}

export const canvasBlob = (c) => new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), 'image/png'));
export async function composeDataURL(d, data, size) { return (await composeCanvas(d, data, size)).toDataURL('image/png'); }

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function composeSVG(d, data, size = 600) {
  const blob = await rawQR(d, data, size, 'svg');
  let inner = (await blob.text()).replace(/<\?xml[^>]*\?>/, '').trim();
  const g = geom(d, size);
  const r = Math.round((g.W * d.radius) / 100);
  const ir = g.framed ? Math.round(r * 0.6) : r;
  inner = inner.replace(/<svg\b/, '<svg x="' + g.pad + '" y="' + g.qy + '"');
  const t = String(d.cta || '').trim();
  let text = '';
  if (g.bar && t) {
    let fs = Math.round(g.bar * 0.5);
    while (t.length * fs * 0.62 > g.W - g.pad * 2 && fs > 10) fs -= 2;
    text = '<text x="' + g.W / 2 + '" y="' + g.cy + '" text-anchor="middle" dominant-baseline="central" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="' + fs + '" fill="' + d.frameText + '">' + esc(t) + '</text>';
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' + g.W + '" height="' + g.H + '" viewBox="0 0 ' + g.W + ' ' + g.H + '">'
    + '<defs><clipPath id="qclip"><rect x="' + g.pad + '" y="' + g.qy + '" width="' + size + '" height="' + size + '" rx="' + ir + '"/></clipPath></defs>'
    + '<rect width="' + g.W + '" height="' + g.H + '" rx="' + r + '" fill="' + (g.framed ? d.frameColor : d.bg) + '"/>'
    + '<g clip-path="url(#qclip)">' + inner + '</g>' + text + '</svg>';
}

export async function saveImage(d, data, kind, name) {
  if (!data) throw new Error('empty');
  if (kind === 'svg') {
    downloadBlob(new Blob([await composeSVG(d, data, 600)], { type: 'image/svg+xml' }), name + '.svg');
  } else {
    downloadBlob(await canvasBlob(await composeCanvas(d, data, 1000)), name + '.png');
  }
}
