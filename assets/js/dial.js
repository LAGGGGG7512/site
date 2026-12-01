/* TV channel dial for the sidebar.
 * Drag the knob to rotate, release to snap to a detent, click to step to the
 * next channel, or use arrow keys. The readout above the dial shows the
 * active section. The original .nav-btn buttons stay in the DOM (hidden) and
 * are driven via .click(), so search/hash/URL navigation keeps working. */
(function () {
  const sidebar = document.querySelector(".sidebar");
  if (!sidebar) return;
  const buttons = Array.from(sidebar.querySelectorAll(".nav-btn[data-tab]"));
  if (buttons.length < 2) return;

  const dial = document.getElementById("tv-dial");
  const face = document.getElementById("dial-face");
  const knob = document.getElementById("dial-knob");
  const readout = document.getElementById("dial-readout");
  if (!dial || !face || !knob || !readout) return;

  sidebar.classList.add("has-dial");

  const n = buttons.length;
  const step = 360 / n;
  let current = Math.max(0, buttons.findIndex((b) => b.classList.contains("is-active")));
  let angle = -current * step;

  for (let i = 0; i < n; i++) {
    const tick = document.createElement("div");
    tick.className = "dial-tick";
    tick.style.transform = "rotate(" + i * step + "deg) translateY(-64px)";
    face.appendChild(tick);
  }
  const ticks = Array.from(face.querySelectorAll(".dial-tick"));

  function label() {
    const b = buttons[current];
    return (b.textContent || b.dataset.tab || "").trim();
  }

  function render(animate) {
    knob.style.transition = animate ? "transform 0.28s cubic-bezier(0.34, 1.4, 0.64, 1)" : "none";
    knob.style.transform = "rotate(" + angle + "deg)";
    readout.textContent = "> " + label().toUpperCase();
    ticks.forEach((t, i) => t.classList.toggle("is-on", i === current));
  }

  function activate(i) {
    current = ((i % n) + n) % n;
    angle = -current * step;
    render(true);
    buttons[current].click();
    readout.textContent = "> " + label().toUpperCase();
  }

  let dragging = false;
  let moved = false;
  let startPointer = 0;
  let startAngle = 0;

  function pointerAngle(e) {
    const r = dial.getBoundingClientRect();
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI + 90;
  }

  dial.addEventListener("pointerdown", (e) => {
    dragging = true;
    moved = false;
    startPointer = pointerAngle(e);
    startAngle = angle;
    try { dial.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
  });

  dial.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    let delta = pointerAngle(e) - startPointer;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    if (Math.abs(delta) > 6) moved = true;
    angle = startAngle + delta;
    render(false);
  });

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    if (!moved) { activate(current + 1); return; }
    activate(Math.round(-angle / step));
  }
  dial.addEventListener("pointerup", endDrag);
  dial.addEventListener("pointercancel", endDrag);

  dial.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); activate(current + 1); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); activate(current - 1); }
  });

  // Sync dial + readout when the active tab changes from elsewhere
  // (site search, URL hash, language switch relabelling the buttons).
  const obs = new MutationObserver(() => {
    const idx = buttons.findIndex((b) => b.classList.contains("is-active"));
    if (idx >= 0 && idx !== current) {
      current = idx;
      angle = -current * step;
      render(true);
    }
    readout.textContent = "> " + label().toUpperCase();
  });
  buttons.forEach((b) => obs.observe(b, { attributes: true, attributeFilter: ["class"], childList: true, characterData: true, subtree: true }));

  render(false);
})();
