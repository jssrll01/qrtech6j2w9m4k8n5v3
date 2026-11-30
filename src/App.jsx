import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import { QrCode } from 'lucide-react';
import BottomNav from './components/BottomNav.jsx';
import Generator from './pages/Generator.jsx';
import Designer from './pages/Designer.jsx';
import Bulk from './pages/Bulk.jsx';
import Scanner from './pages/Scanner.jsx';

const TITLES = { '/': 'Generate', '/design': 'Designer', '/bulk': 'Bulk', '/scan': 'Scanner' };

export default function App() {
  const loc = useLocation();
  const [toast, setToast] = useState('');
  const [off, setOff] = useState(typeof navigator !== 'undefined' && navigator.onLine === false);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  useEffect(() => {
    const u = () => setOff(false); const d = () => setOff(true);
    window.addEventListener('online', u); window.addEventListener('offline', d);
    return () => { window.removeEventListener('online', u); window.removeEventListener('offline', d); };
  }, []);
  useEffect(() => {
    let t;
    const h = (e) => { setToast(e.detail); clearTimeout(t); t = setTimeout(() => setToast(''), 2200); };
    window.addEventListener('qrtech:toast', h);
    return () => { window.removeEventListener('qrtech:toast', h); clearTimeout(t); };
  }, []);
  return (
    <>
      <header className="top"><div className="wrap">
        <Link to="/" className="brand"><span className="mark"><QrCode size={19} /></span><b>QRTECH</b></Link>
        <span className="ptitle">{TITLES[loc.pathname] || 'QRTECH'}</span>
        {off && <span className="offpill">Offline</span>}
      </div></header>
      <main className="wrap page" key={loc.pathname}>
        <Routes>
          <Route path="/" element={<Generator />} />
          <Route path="/design" element={<Designer />} />
          <Route path="/bulk" element={<Bulk />} />
          <Route path="/scan" element={<Scanner />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <BottomNav />
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
