const EMPTY = { data: '', error: '' };
const bad = (error) => ({ data: '', error });
const ok = (data) => ({ data, error: '' });
const wesc = (s) => String(s).replace(/([\\;,:"])/g, '\\$1');
const iesc = (s) => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
const idate = (v, allDay) => {
  if (allDay) return v.replace(/-/g, '').slice(0, 8);
  const s = v.replace(/[-:]/g, '');
  return s.length === 13 ? s + '00' : s.slice(0, 15);
};
const phoneOf = (v) => String(v).replace(/[\s().-]/g, '');

export function build(type, f) {
  switch (type) {
    case 'url': {
      const v = f.url.trim(); if (!v) return EMPTY;
      const u = /^https?:\/\//i.test(v) ? v : 'https://' + v;
      try { new URL(u); } catch { return bad('Enter a valid web address.'); }
      return ok(u);
    }
    case 'text': return f.text.trim() ? ok(f.text) : EMPTY;
    case 'email': {
      const to = f.emailTo.trim(); if (!to) return EMPTY;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return bad('Enter a valid email address.');
      const q = [];
      if (f.emailSub.trim()) q.push('subject=' + encodeURIComponent(f.emailSub.trim()));
      if (f.emailBody.trim()) q.push('body=' + encodeURIComponent(f.emailBody.trim()));
      return ok('mailto:' + to + (q.length ? '?' + q.join('&') : ''));
    }
    case 'phone': {
      const v = phoneOf(f.phone); if (!v) return EMPTY;
      if (!/^\+?\d{3,15}$/.test(v)) return bad('Enter a valid phone number.');
      return ok('tel:' + v);
    }
    case 'sms': {
      const n = phoneOf(f.smsTo); if (!n) return EMPTY;
      if (!/^\+?\d{3,15}$/.test(n)) return bad('Enter a valid phone number.');
      return ok('SMSTO:' + n + ':' + f.smsMsg.trim());
    }
    case 'wifi': {
      const ssid = f.ssid.trim(); if (!ssid) return EMPTY;
      if (f.enc !== 'nopass' && !f.wpass) return bad('Enter the Wi-Fi password.');
      return ok('WIFI:T:' + f.enc + ';S:' + wesc(ssid) + ';' + (f.enc !== 'nopass' ? 'P:' + wesc(f.wpass) + ';' : '') + (f.hidden ? 'H:true;' : '') + ';');
    }
    case 'location': {
      if (f.locMode === 'address') {
        const a = f.addr.trim(); if (!a) return EMPTY;
        return ok(f.locLink === 'geo' ? 'geo:0,0?q=' + encodeURIComponent(a) : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(a));
      }
      if (!f.lat.trim() && !f.lng.trim()) return EMPTY;
      const la = Number(f.lat), ln = Number(f.lng);
      if (!f.lat.trim() || !f.lng.trim() || isNaN(la) || isNaN(ln) || Math.abs(la) > 90 || Math.abs(ln) > 180) return bad('Enter a valid latitude (-90 to 90) and longitude (-180 to 180).');
      return ok(f.locLink === 'geo' ? 'geo:' + la + ',' + ln : 'https://www.google.com/maps?q=' + la + ',' + ln);
    }
    case 'event': {
      const t = f.evTitle.trim(); if (!t || !f.evStart) return EMPTY;
      if (f.evEnd && f.evEnd < f.evStart) return bad('The end must be after the start.');
      const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'SUMMARY:' + iesc(t)];
      L.push(f.evAllDay ? 'DTSTART;VALUE=DATE:' + idate(f.evStart, true) : 'DTSTART:' + idate(f.evStart, false));
      if (f.evEnd) L.push(f.evAllDay ? 'DTEND;VALUE=DATE:' + idate(f.evEnd, true) : 'DTEND:' + idate(f.evEnd, false));
      if (f.evLoc.trim()) L.push('LOCATION:' + iesc(f.evLoc.trim()));
      if (f.evDesc.trim()) L.push('DESCRIPTION:' + iesc(f.evDesc.trim()));
      L.push('END:VEVENT', 'END:VCALENDAR');
      return ok(L.join('\r\n'));
    }
    default: return EMPTY;
  }
}
