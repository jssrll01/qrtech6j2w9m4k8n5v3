import { createContext, useContext, useEffect, useState } from 'react';

export const DEFAULT_DESIGN = {
  fg: '#1d4ed8', bg: '#ffffff', gradient: false, fg2: '#0ea5e9', gradType: 'linear', gradRotation: 45,
  dots: 'rounded', eyeFrame: 'extra-rounded', eyeDot: 'dot', eyeCustom: false, eyeColor: '#1e3a8a',
  logo: '', logoSize: 0.3, frame: 'none', cta: 'SCAN ME', frameColor: '#1d4ed8', frameText: '#ffffff', radius: 8,
};
const Ctx = createContext(null);
export const useQr = () => useContext(Ctx);
const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } };

export function QrProvider({ children }) {
  const [design, setDesign] = useState(() => ({ ...DEFAULT_DESIGN, ...read('qrtech_design', {}) }));
  const [content, setContent] = useState(() => read('qrtech_content', ''));
  useEffect(() => { write('qrtech_design', design); }, [design]);
  useEffect(() => { write('qrtech_content', content); }, [content]);
  const patch = (p) => setDesign((d) => ({ ...d, ...p }));
  const reset = () => setDesign({ ...DEFAULT_DESIGN });
  return <Ctx.Provider value={{ design, patch, reset, content, setContent }}>{children}</Ctx.Provider>;
}
