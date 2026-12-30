// Builds page elements. Everything a teacher wrote goes in as text, never as
// HTML, so a mission from a stranger's link can't run anything.
export const $ = (s, from = document) => from.querySelector(s);
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith("on")) el[key] = value;
    else if (key === "class") el.className = value;
    else if (key === "value") el.value = value;
    else if (key === "data") Object.assign(el.dataset, value);
    else el.setAttribute(key, value === true ? "" : value);
  }
  el.append(...children.flat(3).filter((c) => c !== null && c !== undefined && c !== false && c !== ""));
  return el;
}
// Text with the teacher's own line breaks: a blank line starts a paragraph.
export const prose = (text) =>
  String(text || "")
    .split(/\n\s*\n/)
    .filter((p) => p.trim())
    .map((p) => h("p", {}, p.split("\n").flatMap((line, i) => (i ? [h("br"), line] : [line]))));
