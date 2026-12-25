// Made by `npm run ui` in esote-site (folder ui/). Change it there, not here.
const HTML = "<div class=\"scene sc-checker\" aria-hidden=\"true\"><div class=\"stage3\"><div class=\"rig3\"><i class=\"b3 orange reach o0\"><i></i><i></i><i></i><i></i></i><i class=\"p3 white fall o1\"><i></i><i></i><i></i><i></i><b><s class=\"ln\"></s></b></i><i class=\"b3 orange scan o2\"><i></i><i></i><i></i><i></i></i><i class=\"p3 blue pop o3\"><i></i><i></i><i></i><i></i><b><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.6\"><path d=\"M5 12.5l4.6 4.6L19 7.6\"></path></svg></b></i></div></div></div>";

/** Puts this tool's 3D scene in every element with the class "scene-host" that has none yet. */
export function mountScenes(root = document) {
  for (const host of root.querySelectorAll('.scene-host:empty')) host.innerHTML = HTML;
  startScenes();
}

// Turns the 3D scenes a little towards the pointer, or with scrolling on a touch screen.
// Does nothing for people who ask their device for less motion.
let started = false;
export function startScenes() {
  if (started || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  started = true;
  let queued = false;
  /** @type {{ x: number, y: number } | null} */
  let at = null;
  const turn = () => {
    queued = false;
    for (const rig of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('.rig3'))) {
      const box = rig.getBoundingClientRect();
      if (!box.width || box.bottom < 0 || box.top > innerHeight) continue;
      const x = at ? at.x - (box.left + box.width / 2) : 0;
      const y = (at ? at.y : innerHeight / 2) - (box.top + box.height / 2);
      /** @param {number} v @param {number} size */
      const part = (v, size) => Math.max(-1, Math.min(1, v / size));
      rig.style.setProperty('--tilt-y', (part(x, innerWidth / 2) * 16).toFixed(2));
      rig.style.setProperty('--tilt-x', (part(y, innerHeight / 2) * -9).toFixed(2));
    }
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(turn); } };
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    addEventListener('pointermove', (e) => { at = { x: e.clientX, y: e.clientY }; ask(); }, { passive: true });
  } else {
    addEventListener('scroll', ask, { passive: true });
  }
}
