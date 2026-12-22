// ---------------------------------------------------------------------------
// The room of the illustrated header: a control room
// ---------------------------------------------------------------------------
import { STATUS_CLASS } from "./statuses.js";
import { STATE_COLORS } from "./picture.js";

const sceneR = (x, y, w, h, fill, r = 0, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${r ? ` rx="${r}"` : ""} ${extra}/>`;
const sceneP = (d, fill, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;
const sceneL = (d, stroke, w = 1, extra = "") =>
  `<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const sceneO = (x, y, r, fill, extra = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const sceneSeq = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const sceneGlow = (id, x, y, rx, ry, color, o) =>
  `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${o}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs>` +
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>`;

// One screen of the wall: its trace beats while the service answers, falls flat when it is down, three dots while it is
// pending, a dashed line in maintenance or unknown; its light at the top right.
const sceneScreen = (x, y, cls, i) => {
  const [glass, trace, light] = {
    ok: ["#12332a", "#4ade80", "#4ade80"],
    crit: ["#3d1518", "#ff6b6b", "#ff3b30"],
    warn: ["#3a2a10", "#ffb52e", "#ffb52e"],
    maint: ["#10283d", "#58b8ff", "#58b8ff"],
    idle: ["#262d36", "#8b98a8", "#8b98a8"],
  }[cls];
  const signal =
    cls === "ok"
      ? sceneL(`M${x + 4} ${y + 12}h8l3 -5.6l4 8.4l3 -2.8h11`, trace, 1.5)
      : cls === "crit"
        ? sceneL(`M${x + 4} ${y + 8}h8l3 -3l4 8h15`, trace, 1.5)
        : cls === "warn"
          ? sceneSeq(3, (n) => sceneO(x + 11 + n * 10, y + 11, 2.2, trace, `class="uc-wait" style="animation-delay:${n * 0.4}s"`))
          : sceneL(`M${x + 5} ${y + 11}h32`, trace, 1.5, 'stroke-dasharray="3 4"');
  const beat = cls === "crit" || cls === "warn" ? "uc-alarm" : cls === "ok" || cls === "maint" ? "uc-blink" : "";
  return (
    sceneR(x, y, 43, 20, "#1c2633", 1.5) +
    sceneR(x + 1.5, y + 1.5, 40, 17, glass) +
    signal +
    sceneO(x + 38, y + 5, 1.7, light, `class="${beat}" style="animation-delay:${((i * 0.4) % 1.2).toFixed(1)}s"`)
  );
};
const sceneOperator = (x, color) =>
  `<g transform="translate(${x} 80)">${sceneP("M0 -20q0 -4 4 -4h14q4 0 4 4v15H0Z", "#24303d")}${sceneO(11, -29, 5.5, "#5b3a26")}${sceneP("M1 -8q0 -14 10 -14t10 14Z", color)}</g>`;

// The banner picture, the right end of a 430 × 80 room (viewBox 200 0 230 80): a wall of screens, all beating but the
// one that shows the overall status, two operators at their desk; a live network cable runs from the ceiling into the
// rack (rackSvg, with its own animations), which stands on the floor strip at the right. `uid` keeps the ids of each
// card apart.
export const sceneSvg = (status, night, uid) => {
  const k = (day, dark) => (night ? dark : day);
  const cls = STATUS_CLASS[status] || "idle";
  const live = status !== "down" && status !== "unknown";
  const cable = live ? ["#2f80ed", "#5c9df2"] : [k("#9fabb7", "#59636f"), k("#9fabb7", "#59636f")];
  const at = (i) => [224 + (i % 3) * 46, 9 + (i > 2 ? 22 : 0)];
  return `<svg class="scene" viewBox="200 0 230 80" preserveAspectRatio="xMaxYMax meet" aria-hidden="true" focusable="false">
    <defs><linearGradient id="uc-cable-${uid}" gradientUnits="userSpaceOnUse" x1="0" y1="4" x2="0" y2="24"><stop offset="0" stop-color="${cable[0]}"/><stop offset="1" stop-color="${cable[1]}"/></linearGradient></defs>
    ${sceneSeq(5, (i) => sceneR(214 + i * 44, 4, 24, 2, k("#fff", "#cfe6ff"), 1))}
    <path class="${live ? "uc-flow" : ""}" d="M394 4V24" stroke="url(#uc-cable-${uid})" stroke-width="2" fill="none"${live ? "" : ' stroke-dasharray="3 4"'}/>
    ${sceneSeq(6, (i) => sceneScreen(...at(i), i === 2 ? cls : status === "unknown" ? "idle" : "ok", i))}
    ${cls === "ok" || cls === "idle" ? "" : sceneGlow(`uc-halo-${uid}`, 337.5, 19, 34, 22, STATE_COLORS[cls], 0.45)}
    ${sceneP("M226 62H358L363 68H221Z", k("#8b98a8", "#59636f"))}${sceneR(230, 68, 124, 12, k("#6b7786", "#3d4854"))}
    ${[236, 324].map((x) => sceneR(x, 54, 24, 9, "#24303d", 1) + sceneR(x + 1.5, 55.5, 21, 6, "#2f6fb5", 0.5)).join("")}
    ${sceneOperator(266, "#2f8fd8")}${sceneOperator(298, "#2fae9a")}</svg>`;
};

// The picture fades in right of the header's text, whatever its length and the card's width: --sf0 and --sf1 are where
// the fade starts and ends in the picture. `limit`: the share of the picture the text may cover at most.
export const fitScene = (root, text, limit) => {
  const banner = root?.querySelector?.(".banner");
  const box = banner?.querySelector?.(".scene")?.getBoundingClientRect?.();
  if (!box?.width || !banner.style?.setProperty) return;
  let end = 0;
  for (const n of banner.querySelectorAll(text)) {
    const range = document.createRange();
    range.selectNodeContents(n);
    end = Math.max(end, Math.min(n.getBoundingClientRect().right, range.getBoundingClientRect().right));
  }
  const from = Math.round(Math.min(Math.max(end - box.left - 4, 0), box.width * limit));
  banner.style.setProperty("--sf0", `${from}px`);
  banner.style.setProperty("--sf1", `${from + Math.round(box.width * 0.15)}px`);
};
