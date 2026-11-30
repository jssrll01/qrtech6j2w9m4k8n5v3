import { NavLink } from 'react-router-dom';
import { QrCode, Palette, Layers, ScanLine } from 'lucide-react';

const ITEMS = [['/', 'Generate', QrCode], ['/design', 'Design', Palette], ['/bulk', 'Bulk', Layers], ['/scan', 'Scan', ScanLine]];

export default function BottomNav() {
  return (
    <nav className="bnav" aria-label="Main"><div className="in">
      {ITEMS.map(([to, label, Icon]) => (
        <NavLink key={to} to={to} end={to === '/'}><span className="ic"><Icon size={21} /></span><span>{label}</span></NavLink>
      ))}
    </div></nav>
  );
}
