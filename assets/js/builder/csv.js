// Reads the questions a teacher pastes or uploads in the mission builder:
// CSV, or cells copied straight out of a spreadsheet (tab separated). A plain
// script, not a module, so it also loads when the builder is opened from a
// folder. Nothing here touches the page, so Node can test it.
globalThis.readQuestions = (() => {

// Rows of cells. Quoted cells may hold commas, quotes ("") and line breaks.
function rows(text) {
  text = String(text).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const comma = text.split("\n", 1)[0].includes("\t") ? "\t" : ",";
  const out = [];
  let cells = [], cell = "", quoted = false, torn = false, start = 0;
  const endRow = (end) => {
    cells.push(cell.trim());
    if (cells.some(Boolean)) out.push({ cells, torn, raw: text.slice(start, end) });
    cells = [];
    cell = "";
    torn = false;
    start = end + 1;
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (text[i + 1] === '"') cell += text[++i];
      else {
        quoted = false;
        // Words after the closing quote: the quote marks belong to the text.
        const next = text.slice(i + 1).match(/^ *([^])?/)[1];
        if (next && next !== comma && next !== "\n") {
          torn ||= cell.includes("\n");
          cell = '"' + cell + '"';
        }
      }
    } else if (ch === '"' && !cell.trim()) {
      cell = "";
      quoted = true;
    } else if (ch === comma) {
      cells.push(cell.trim());
      cell = "";
    } else if (ch === "\n") endRow(i);
    else cell += ch;
  }
  torn ||= quoted;
  endRow(text.length);
  return out;
}

// 1 to 4, A to D, or the right option typed out. Returns 0 to 3, or -1, or -2
// when "3" could be the third option or the one that says 3.
function rightOption(cell, options) {
  if (/^[1-4]$/.test(cell)) {
    const at = Number(cell) - 1;
    if (options.some((o, i) => o === cell && i !== at)) return -2;
    return at < options.length ? at : -1;
  }
  if (!cell || /^\d+$/.test(cell)) return -1;
  const same = options.flatMap((o, i) => (o.toLowerCase() === cell.toLowerCase() ? [i] : []));
  const letter = "abcd".indexOf(cell.toLowerCase());
  // "C" is unclear when one of the options is itself the letter C.
  if (cell.length === 1 && letter >= 0) return same.every((i) => i === letter) ? letter : -1;
  return same.length === 1 ? same[0] : -1;
}

// { questions: [{t,q,o,c}], skipped: [{ row, why, raw }] }. Rows count from 1,
// heading included, blank rows left out.
function readQuestions(text) {
  const questions = [], skipped = [];
  rows(text).forEach(({ cells, torn, raw }, i) => {
    if (i === 0 && /^topic/i.test(cells[0]) && /^question/i.test(cells[1] ?? "")) return;
    const [t, q, ...rest] = cells;
    const o = rest.slice(0, 4);
    // Two or three options are fine: the empty ones come last.
    while (o.length > 2 && !o.at(-1)) o.pop();
    const c = rightOption(rest[4] ?? "", o);
    const why =
      torn ? "has a quote mark with no partner"
      : cells.length < 7 ? "needs 7 columns, has " + cells.length
      : cells.slice(7).some(Boolean) ? "has too many columns (put quotes around text with a comma in it)"
      : !q ? "has no question"
      : o.some((x) => !x) ? "has an empty option"
      : c === -1 && /^\d+$/.test(rest[4]) ? "needs the right option's number, 1 to 4, not its value"
      : c === -1 ? "needs a correct answer of 1 to 4, A to D, or one option's exact words"
      : "";
    if (why) skipped.push({ row: i + 1, why, raw });
    else questions.push({ t, q, o, c: Math.max(-1, c) });
  });
  return { questions, skipped };
}
globalThis.csvRows = rows;
globalThis.csvAnswer = rightOption;
return readQuestions;
})();
