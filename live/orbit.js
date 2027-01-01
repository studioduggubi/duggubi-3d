const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const point = e => ({ x: e.clientX, y: e.clientY, time: e.timeStamp });

export function attachOrbit(canvas, { read, change, home, started }) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointers = new Map();
  let tap, previousTap, drag, frame;

  canvas.style.touchAction = 'none';
  if (!canvas.hasAttribute('tabindex')) canvas.tabIndex = 0;

  function adjust(dYaw = 0, dPitch = 0, scale = 1) {
    const { yaw, pitch, zoom } = read();
    change({
      yaw: yaw + dYaw,
      pitch: clamp(pitch + dPitch, -1.52, 1.52),
      zoom: clamp(zoom * scale, 0.55, 2.6),
    });
  }

  function stop() {
    if (frame != null) cancelAnimationFrame(frame);
    frame = drag = null;
  }

  function coast(time) {
    if (reduced.matches || !drag || time - drag.time > 65) return;
    const { yaw, pitch, dt } = drag;
    // Ease out over 200 ms, with at most 0.15 radians of extra travel.
    const travel = Math.min(40 / Math.max(12, dt), 0.15 / Math.hypot(yaw, pitch));
    const start = performance.now();
    let previous = 0;
    function tick(now) {
      frame = null;
      if (reduced.matches) return;
      const t = clamp((now - start) / 200, 0, 1);
      const progress = 1 - (1 - t) ** 3;
      const delta = (progress - previous) * travel;
      previous = progress;
      if (t < 1) frame = requestAnimationFrame(tick);
      adjust(yaw * delta, pitch * delta);
    }
    frame = requestAnimationFrame(tick);
  }

  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.defaultPrevented) return;
    // Only native pointers have a capture target in the browser.
    if (e.isTrusted) canvas.setPointerCapture(e.pointerId);
    stop();
    const p = point(e);
    pointers.set(e.pointerId, p);
    if (pointers.size === 1) {
      tap = p;
      started();
    } else {
      tap = previousTap = null;
    }
  });

  canvas.addEventListener('pointermove', e => {
    const before = pointers.get(e.pointerId);
    if (!before) return;
    if (e.pointerType === 'mouse' && !(e.buttons & 1)) return finish(e);
    const p = point(e);
    pointers.set(e.pointerId, p);
    if (pointers.size === 2) {
      // Keep both positions current so lifting either finger rebases the drag.
      const [a, b] = pointers.values();
      const other = a === p ? b : a;
      adjust(0, 0, Math.max(10, distance(p, other)) / Math.max(10, distance(before, other)));
      return;
    }
    if (pointers.size !== 1) return;
    if (tap && distance(tap, p) < 4) return;
    const from = tap || before;
    tap = previousTap = null;
    const unit = Math.PI / clamp(Math.min(canvas.clientWidth, canvas.clientHeight), 280, 640);
    const yaw = (from.x - p.x) * unit;
    const pitch = (p.y - from.y) * unit;
    if (!yaw && !pitch) return;
    drag = { yaw, pitch, time: p.time, dt: p.time - from.time };
    adjust(yaw, pitch);
  });

  function finish(e) {
    if (!pointers.delete(e.pointerId)) return;
    if (e.type !== 'pointerup' || pointers.size) {
      if (e.type === 'pointermove' && canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
      tap = previousTap = drag = null;
      return;
    }
    const p = point(e);
    if (tap && p.time - tap.time < 300 && distance(tap, p) < 6) {
      if (previousTap && previousTap.type === e.pointerType &&
          p.time - previousTap.time < 340 && distance(previousTap, p) < 24) {
        previousTap = null;
        home();
      } else {
        previousTap = { ...p, type: e.pointerType };
      }
    } else {
      previousTap = null;
      coast(p.time);
    }
    tap = drag = null;
  }

  canvas.addEventListener('pointerup', finish);
  canvas.addEventListener('pointercancel', finish);
  canvas.addEventListener('lostpointercapture', finish);
  function cancel() {
    for (const id of pointers.keys()) {
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    }
    pointers.clear();
    tap = previousTap = null;
    stop();
  }
  window.addEventListener('blur', cancel);
  window.addEventListener('pagehide', cancel);

  function beginStep(e) {
    e.preventDefault();
    tap = previousTap = null;
    stop();
    started();
  }

  canvas.addEventListener('wheel', e => {
    if (!e.deltaY || e.defaultPrevented || e.ctrlKey || e.metaKey) return;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1;
    beginStep(e);
    adjust(0, 0, Math.exp(clamp(-e.deltaY * unit * 0.0016, -0.25, 0.25)));
  }, { passive: false });

  canvas.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    const step = Math.PI / (e.shiftKey ? 90 : 18);
    switch (e.key) {
      case 'ArrowLeft':  beginStep(e); adjust(step); break;
      case 'ArrowRight': beginStep(e); adjust(-step); break;
      case 'ArrowUp':    beginStep(e); adjust(0, -step); break;
      case 'ArrowDown':  beginStep(e); adjust(0, step); break;
      case '+': case '=': beginStep(e); adjust(0, 0, 1.1); break;
      case '-': case '_': beginStep(e); adjust(0, 0, 1 / 1.1); break;
      case 'Home': beginStep(e); home(); break;
    }
  });

  return stop;
}
