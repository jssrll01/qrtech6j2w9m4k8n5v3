export const toast = (m) => window.dispatchEvent(new CustomEvent('qrtech:toast', { detail: m }));

export function downloadBlob(blob, name) {
  const u = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = u; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 4000);
}

export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); toast('Copied'); }
  catch {
    try {
      const a = document.createElement('textarea');
      a.value = t; a.style.position = 'fixed'; a.style.opacity = '0';
      document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove();
      toast('Copied');
    } catch { toast('Copy failed'); }
  }
}

export const slug = (s, n = 40) => String(s).toLowerCase().replace(/^https?:\/\//, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, n);

export const canOpen = (t) => /^(https?:\/\/|mailto:|tel:|sms:)/i.test(String(t).trim());
export const openLink = (t) => { if (canOpen(t)) window.open(String(t).trim(), '_blank', 'noopener,noreferrer'); };

export function kindOf(t) {
  const s = String(t).trim();
  if (/^https?:\/\//i.test(s)) return 'Link';
  if (/^WIFI:/i.test(s)) return 'Wi-Fi';
  if (/^mailto:/i.test(s)) return 'Email';
  if (/^tel:/i.test(s)) return 'Phone';
  if (/^sms(to)?:/i.test(s)) return 'SMS';
  if (/^geo:/i.test(s)) return 'Location';
  if (/^BEGIN:V(CALENDAR|EVENT)/i.test(s)) return 'Event';
  if (/^BEGIN:VCARD/i.test(s)) return 'Contact';
  return 'Text';
}

export const lumOf = (h) => {
  const n = parseInt(String(h).slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrastRatio = (a, b) => { const x = lumOf(a), y = lumOf(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
