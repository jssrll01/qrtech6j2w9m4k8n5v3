import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Link2, Type, Mail, Phone, MessageSquare, Wifi, MapPin, Calendar, Download, Copy, Palette, FileImage, Crosshair } from 'lucide-react';
import { useQr } from '../lib/QrContext.jsx';
import { build } from '../lib/payloads.js';
import { saveImage } from '../lib/qr.js';
import { copyText, toast } from '../lib/utils.js';
import QrPreview from '../components/QrPreview.jsx';
import { Field, Group, Seg, Switch } from '../components/Form.jsx';

const TYPES = [['url', 'URL', Link2], ['text', 'Text', Type], ['email', 'Email', Mail], ['phone', 'Phone', Phone], ['sms', 'SMS', MessageSquare], ['wifi', 'Wi-Fi', Wifi], ['location', 'Location', MapPin], ['event', 'Event', Calendar]];
const INIT = {
  url: '', text: '', emailTo: '', emailSub: '', emailBody: '', phone: '', smsTo: '', smsMsg: '',
  ssid: '', wpass: '', enc: 'WPA', hidden: false,
  locMode: 'coords', lat: '', lng: '', addr: '', locLink: 'maps',
  evTitle: '', evStart: '', evEnd: '', evAllDay: false, evLoc: '', evDesc: '',
};

export default function Generator() {
  const { design, setContent } = useQr();
  const [type, setType] = useState('url');
  const [f, setF] = useState(INIT);
  const [busy, setBusy] = useState('');
  const res = useMemo(() => build(type, f), [type, f]);
  useEffect(() => { if (res.data) setContent(res.data); }, [res.data]); // eslint-disable-line
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const put = (k, v) => setF((p) => ({ ...p, [k]: v }));

  const save = async (kind) => {
    setBusy(kind);
    try { await saveImage(design, res.data, kind, 'qrtech-' + type); toast('Saved'); }
    catch { toast('Could not save this QR code'); }
    setBusy('');
  };
  const locate = () => {
    if (!navigator.geolocation) return toast('Location is not available');
    navigator.geolocation.getCurrentPosition(
      (p) => setF((s) => ({ ...s, locMode: 'coords', lat: p.coords.latitude.toFixed(6), lng: p.coords.longitude.toFixed(6) })),
      () => toast('Could not get your location'), { enableHighAccuracy: true, timeout: 10000 });
  };

  let form = null;
  if (type === 'url') form = <Field label="Website address" req><input value={f.url} onChange={set('url')} placeholder="https://example.com" inputMode="url" autoCapitalize="none" autoCorrect="off" /></Field>;
  if (type === 'text') form = <Field label="Text" req hint={f.text.length + '/1500'}><textarea rows={5} maxLength={1500} value={f.text} onChange={set('text')} placeholder="Type any message" /></Field>;
  if (type === 'email') form = (<>
    <Field label="Email address" req><input type="email" value={f.emailTo} onChange={set('emailTo')} placeholder="name@example.com" autoCapitalize="none" /></Field>
    <Field label="Subject"><input value={f.emailSub} onChange={set('emailSub')} /></Field>
    <Field label="Message"><textarea rows={3} value={f.emailBody} onChange={set('emailBody')} /></Field></>);
  if (type === 'phone') form = <Field label="Phone number" req><input type="tel" value={f.phone} onChange={set('phone')} placeholder="+63 912 345 6789" /></Field>;
  if (type === 'sms') form = (<>
    <Field label="Phone number" req><input type="tel" value={f.smsTo} onChange={set('smsTo')} placeholder="+63 912 345 6789" /></Field>
    <Field label="Message"><textarea rows={3} value={f.smsMsg} onChange={set('smsMsg')} /></Field></>);
  if (type === 'wifi') form = (<>
    <Field label="Network name (SSID)" req><input value={f.ssid} onChange={set('ssid')} autoCapitalize="none" /></Field>
    <Group label="Security"><Seg value={f.enc} onChange={(v) => put('enc', v)} options={[['WPA', 'WPA/WPA2/WPA3'], ['WEP', 'WEP'], ['nopass', 'None']]} /></Group>
    {f.enc !== 'nopass' && <Field label="Password" req><input value={f.wpass} onChange={set('wpass')} autoCapitalize="none" autoCorrect="off" /></Field>}
    <Switch checked={f.hidden} onChange={(v) => put('hidden', v)} label="Hidden network" /></>);
  if (type === 'location') form = (<>
    <Group label="Find by"><Seg value={f.locMode} onChange={(v) => put('locMode', v)} options={[['coords', 'Coordinates'], ['address', 'Address']]} /></Group>
    {f.locMode === 'coords' ? (<>
      <div className="grid2">
        <Field label="Latitude" req><input value={f.lat} onChange={set('lat')} inputMode="decimal" placeholder="14.5995" /></Field>
        <Field label="Longitude" req><input value={f.lng} onChange={set('lng')} inputMode="decimal" placeholder="120.9842" /></Field>
      </div>
      <button type="button" className="btn" onClick={locate}><Crosshair size={16} />Use my location</button></>)
      : <Field label="Place or address" req><input value={f.addr} onChange={set('addr')} placeholder="Rizal Park, Manila" /></Field>}
    <Group label="Opens in"><Seg value={f.locLink} onChange={(v) => put('locLink', v)} options={[['maps', 'Google Maps link'], ['geo', 'Map app (geo:)']]} /></Group></>);
  if (type === 'event') form = (<>
    <Field label="Event title" req><input value={f.evTitle} onChange={set('evTitle')} /></Field>
    <Switch checked={f.evAllDay} onChange={(v) => setF((p) => ({ ...p, evAllDay: v, evStart: '', evEnd: '' }))} label="All-day event" />
    <div className="grid2">
      <Field label="Starts" req><input type={f.evAllDay ? 'date' : 'datetime-local'} value={f.evStart} onChange={set('evStart')} /></Field>
      <Field label="Ends"><input type={f.evAllDay ? 'date' : 'datetime-local'} value={f.evEnd} onChange={set('evEnd')} /></Field>
    </div>
    <Field label="Location"><input value={f.evLoc} onChange={set('evLoc')} /></Field>
    <Field label="Description"><textarea rows={3} value={f.evDesc} onChange={set('evDesc')} /></Field></>);

  return (
    <div className="split">
      <section className="card">
        <h1 className="h1">Create a QR code</h1>
        <div className="chips">{TYPES.map(([id, label, Icon]) => (
          <button type="button" key={id} className={'chip' + (type === id ? ' on' : '')} onClick={() => setType(id)}><Icon size={15} />{label}</button>
        ))}</div>
        <div className="form">{form}</div>
        {res.error && <div className="note bad">{res.error}</div>}
      </section>
      <aside className="stick">
        <div className="card">
          {res.data ? <QrPreview design={design} data={res.data} size={420} /> : <div className="ph"><FileImage size={30} /><p>Fill in the form to see your QR code.</p></div>}
          <div className="row">
            <button type="button" className="btn primary" disabled={!res.data || !!busy} onClick={() => save('png')}><Download size={16} />PNG</button>
            <button type="button" className="btn" disabled={!res.data || !!busy} onClick={() => save('svg')}><Download size={16} />SVG</button>
            <button type="button" className="btn" disabled={!res.data} onClick={() => copyText(res.data)} aria-label="Copy content"><Copy size={16} /></button>
          </div>
          <Link to="/design" className="btn ghost wide"><Palette size={16} />Customize design</Link>
        </div>
      </aside>
    </div>
  );
}
