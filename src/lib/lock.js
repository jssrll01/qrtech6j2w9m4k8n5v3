const editable = (t) => !!(t && t.closest && t.closest('input,textarea,select,[contenteditable="true"]'));
const off = (e) => e.preventDefault();
const on = (n, f) => document.addEventListener(n, f, { passive: false, capture: true });

on('contextmenu', (e) => { if (!editable(e.target)) e.preventDefault(); });
on('selectstart', (e) => { if (!editable(e.target)) e.preventDefault(); });
on('dragstart', off);
['gesturestart', 'gesturechange', 'gestureend'].forEach((n) => on(n, off));
on('touchstart', (e) => { if (e.touches && e.touches.length > 1) e.preventDefault(); });
on('touchmove', (e) => { if (e.touches && e.touches.length > 1) e.preventDefault(); });
on('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); });

const ZOOM = ['Equal', 'Minus', 'Digit0', 'NumpadAdd', 'NumpadSubtract', 'Numpad0'];
const FN = /^F([1-9]|1[0-2])$/;
on('keydown', (e) => {
  const code = e.code || '';
  const mod = e.ctrlKey || e.metaKey;
  const fn = FN.test(code) || FN.test(e.key || '');
  const tools = mod && e.shiftKey && ['KeyI', 'KeyJ', 'KeyC', 'KeyK', 'KeyE'].includes(code);
  const mac = e.metaKey && e.altKey && ['KeyI', 'KeyJ', 'KeyC', 'KeyU'].includes(code);
  const src = mod && ['KeyU', 'KeyS'].includes(code);
  const zoom = mod && ZOOM.includes(code);
  if (fn || tools || mac || src || zoom) { e.preventDefault(); e.stopPropagation(); }
});
