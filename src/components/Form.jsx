export function Field({ label, req, hint, children }) {
  return (
    <label className="field"><span className="lab">{label}{req && <i className="req"> *</i>}</span>{children}{hint && <small className="hint">{hint}</small>}</label>
  );
}
export function Group({ label, children }) {
  return <div className="field"><span className="lab">{label}</span>{children}</div>;
}
export function Seg({ value, onChange, options }) {
  return (
    <div className="seg">{options.map(([v, l]) => (
      <button type="button" key={v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>
    ))}</div>
  );
}
export function Switch({ checked, onChange, label }) {
  return <label className="sw"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /><i /><span>{label}</span></label>;
}
