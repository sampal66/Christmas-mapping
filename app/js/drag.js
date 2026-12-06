// Drag a floating panel by its title bar (owner: the panel covered the zone being calibrated, and closing and
// reopening it every time was slow). The position is a per-device convenience, so a blocked storage just forgets it.

/**
 * Makes `el` (position: fixed) draggable by `handle`. Buttons, inputs and selects inside the handle still work.
 * `enabled()` lets a panel be draggable only in some states. Returns { reset() } to drop the saved position.
 */
export function makeDraggable(el, handle, key, { enabled = () => true } = {}) {
  let start = null;
  const place = (x, y) => {
    const w = el.offsetWidth, h = el.offsetHeight;
    // keep at least the title bar on screen
    const left = Math.min(Math.max(x, 60 - w), window.innerWidth - 60);
    const top = Math.min(Math.max(y, 0), window.innerHeight - 48);
    Object.assign(el.style, { left: `${left}px`, top: `${top}px`, right: 'auto', bottom: 'auto' });
    el.style.maxHeight = `${Math.max(200, window.innerHeight - top - 12)}px`;
    return { x: left, y: top, h };
  };
  const load = () => {
    try { const p = JSON.parse(localStorage.getItem(key)); if (p && Number.isFinite(p.x)) place(p.x, p.y); } catch { /* ignore */ }
  };
  handle.style.touchAction = 'none';
  handle.addEventListener('pointerdown', (e) => {
    if (!enabled() || e.target.closest('button, select, input, label, a')) return;
    e.preventDefault();
    handle.setPointerCapture(e.pointerId);
    const r = el.getBoundingClientRect();
    start = { x: e.clientX, y: e.clientY, l: r.left, t: r.top };
  });
  handle.addEventListener('pointermove', (e) => {
    if (!start) return;
    place(start.l + e.clientX - start.x, start.t + e.clientY - start.y);
  });
  const end = () => {
    if (!start) return;
    start = null;
    const r = el.getBoundingClientRect();
    try { localStorage.setItem(key, JSON.stringify({ x: r.left, y: r.top })); } catch { /* ignore */ }
  };
  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
  window.addEventListener('resize', () => { if (el.style.left) { const r = el.getBoundingClientRect(); place(r.left, r.top); } });
  return {
    load,
    reset() {
      Object.assign(el.style, { left: '', top: '', right: '', bottom: '', maxHeight: '' });
      try { localStorage.removeItem(key); } catch { /* ignore */ }
    },
  };
}
