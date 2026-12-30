// Reads whatever a teacher pastes into the mission builder: a quiz out of a
// document, an answer key and all, rows from a spreadsheet or a quiz site's
// template, or a list of words and meanings. A right answer it can't find is
// left for the teacher to pick (c: -1), never guessed. A plain script like
// csv.js, which it uses for tables. Nothing here touches the page, so Node
// can test it.
globalThis.readPasted = (() => {
  const LETTERS = "abcdefgh";
  const tidy = (t) => String(t ?? "").replace(/\s+/g, " ").trim();
  const bare = (t) => tidy(t).toLowerCase().replace(/[.\s]+$/, "");

  // "*B) Venus", "Venus (correct)", "**B) Venus**" and "[x] Venus".
  function marked(line) {
    let t = line.trim().replace(/^[-–•*]\s+(?=[[(].?[\])])/u, ""), right = false;
    const cut = (re) => {
      const next = t.replace(re, "");
      if (next !== t) {
        t = next.trim();
        right = true;
      }
    };
    if (/^\*\*.+\*\*$/.test(t)) cut(/^\*\*|\*\*$/g);
    cut(/^(\*+|[✓✔✅]|\[[xX✓]\]|\([xX✓]\))\s*/u);
    cut(/\s*(\*+|[✓✔✅]|[([]\s*(correct|right|answer|correct answer)\s*[)\]]|<-+|←)$/iu);
    return { text: t.replace(/\*\*/g, "").replace(/^(\[\s?\]|\(\s?\)|[○◯☐•‣▪])\s*/u, ""), right };
  }
  // Which option an answer line means, or -1.
  function pick(value, options) {
    const { text } = marked(value);
    const v = bare(text);
    if (!v) return -1;
    const same = options.flatMap((o, i) => (bare(o) === v ? [i] : []));
    const lone = /^\(?([a-h])\)?[.):]?$/i.exec(text.trim());
    if (lone) {
      const at = LETTERS.indexOf(lone[1].toLowerCase());
      if (at < options.length) return at;
    }
    if (same.length === 1) return same[0];
    const lead = /^\(?([a-h])\s*[.):-]\s*(.+)$/i.exec(text);
    if (lead) {
      const at = LETTERS.indexOf(lead[1].toLowerCase());
      if (at < options.length) return at;
    }
    if (/^[1-4]$/.test(v) && !same.length) return Number(v) <= options.length ? Number(v) - 1 : -1;
    if (/^(t|f)$/.test(v) && options.length === 2) return pick(v === "t" ? "True" : "False", options);
    return -1;
  }

  // Questions and answers with no wrong options, or words and meanings: the
  // other answers in the list become the wrong options.
  function borrow(pairs) {
    const answers = [...new Map(pairs.map((p) => [bare(p.a), tidy(p.a)])).values()];
    if (answers.length < 4) return null;
    return pairs.map((p) => {
      const own = answers.findIndex((a) => bare(a) === bare(p.a));
      // Spread out, so neighbours don't share the same three.
      const steps = [1, 2, 3].map((k) => 1 + Math.floor(((k - 1) * (answers.length - 1)) / 3));
      const o = [answers[own], ...steps.map((s) => answers[(own + s) % answers.length])];
      return { t: p.t || "", q: p.q, o, c: 0, ...(p.w ? { w: p.w } : {}) };
    });
  }

  // ---- A quiz in a document --------------------------------------------------
  const OPTION = /^\(?([A-Ha-h])\s*[.):]\s*(\S.*)$/;
  const NUMBER = /^(?:q(?:uestion)?\s*)?#?(\d{1,3})\s*[.):\-–]\s*(\S.*)?$/i;
  const ANSWER = /^(?:the\s+)?(?:correct\s+(?:answer|option)|right answer|answer|ans|key|correct)\s*(?:is\s*)?[:=\-–]\s*(.+)$/i;
  const WHY = /^(?:explanation|explain|rationale|why|reason|feedback)\s*[:=\-–]\s*(.*)$/i;
  const TOPIC = /^(?:topic|category|subject|unit)\s*[:=\-–]\s*(.+)$/i;
  const KEY_HEAD = /^(?:answer\s*key|answers|key|correct answers)\s*:?$/i;
  const KEY_LINE = /^(?:\(?\d{1,3}\)?\s*[.):\-–=]?\s*\(?(?:[A-Ha-h]|true|false)\)?[\s,;.]*)+$/i;

  // Options side by side on one line go on lines of their own.
  function spread(line) {
    const spots = [];
    const re = /(^|\s)([*✓]?\(?)([A-Ha-h])([.)])\s*(?=\S)/gu;
    for (let m; (m = re.exec(line)); ) {
      if (m[3].toLowerCase() !== LETTERS[spots.length]) continue;
      spots.push(m.index + m[1].length);
    }
    if (spots.length < 2) return [line];
    const parts = spots.map((s, i) => line.slice(s, spots[i + 1]));
    return [line.slice(0, spots[0]), ...parts].filter((t) => t.trim());
  }

  function readQuiz(text) {
    const lines = text.split("\n").flatMap((l) => (l.trim() ? spread(l) : [""])).map((l) => l.replace(/^\s*(#{1,6}|>)\s+/, "").trim());
    const numbered = lines.filter((l) => NUMBER.test(marked(l).text) && !KEY_LINE.test(l)).length > 0;
    const found = [], key = new Map();
    let q = null, topic = "", part = "", inKey = false, gap = true;
    const start = (n, words) => {
      q = { n, q: words, o: [], right: [], a: "", w: "", t: topic, raw: [] };
      found.push(q);
      part = "stem";
    };
    for (const line of lines) {
      if (!line) {
        gap = true;
        continue;
      }
      const wasGap = gap;
      gap = false;
      if (KEY_HEAD.test(line.replace(/\*\*/g, ""))) {
        inKey = true;
        continue;
      }
      if ((inKey || found.length > 1) && KEY_LINE.test(line)) {
        for (const m of line.matchAll(/(\d{1,3})\)?\s*[.):\-–=]?\s*\(?(true|false|[A-Ha-h])\b/gi)) key.set(Number(m[1]), m[2]);
        inKey = true;
        continue;
      }
      const { text: plain, right } = marked(line);
      let m;
      if ((m = TOPIC.exec(plain))) {
        topic = tidy(m[1]);
        // A topic under its own question belongs to that one.
        if (q && !wasGap && !q.o.length) q.t = topic;
        continue;
      }
      const number = NUMBER.exec(plain);
      if (inKey && !(number && number[2] && /\s/.test(number[2]))) continue;
      if (q && (m = ANSWER.exec(plain))) {
        q.a = m[1];
        part = "";
      } else if (q && (m = WHY.exec(plain))) {
        q.w = m[1];
        part = "why";
      } else if (q && (m = OPTION.exec(plain)) && m[1].toLowerCase() === LETTERS[q.o.length]) {
        const inner = marked(m[2]);
        if (right || inner.right) q.right.push(q.o.length);
        q.o.push(inner.text);
        part = "option";
      } else if (number && number[2] !== undefined) {
        inKey = false;
        start(Number(number[1]), plain.slice(plain.indexOf(number[2], number[1].length)));
      } else if (number && numbered) {
        start(Number(number[1]), "");
      } else if (q && part === "stem" && (numbered || !wasGap)) {
        // A box or a bullet under a question is an option without a letter.
        const box = /^\s*([-–•‣▪○◯☐*]|\[.?\]|\(.?\))\s*\S/u.test(line);
        if (box && q.q) {
          if (right) q.right.push(q.o.length);
          q.o.push(plain.replace(/^[-–]\s*/, ""));
          part = "bullet";
        } else q.q += " " + plain;
      } else if (q && part === "bullet" && !wasGap && q.o.length < 8) {
        if (right) q.right.push(q.o.length);
        q.o.push(plain.replace(/^[-–•‣▪○◯☐]\s*/u, ""));
      } else if (q && part === "why" && !wasGap) q.w += " " + plain;
      else if (q && part === "option" && !wasGap && numbered) q.o[q.o.length - 1] += " " + plain;
      else if (!numbered) start(found.length + 1, plain);
      if (q) q.raw.push(line);
    }

    const questions = [], skipped = [], open = [];
    found.forEach((f, i) => {
      const words = tidy(f.q);
      let o = f.o.map(tidy);
      const answer = f.a || key.get(f.n) || "";
      const skip = (why) => skipped.push({ row: f.n, why, raw: f.raw.join("\n") });
      if (!o.length && (/^(true|false|t|f)$/i.test(bare(answer)) || /^\(?(true or false|true\/false|t\/f)\b/i.test(words))) o = ["True", "False"];
      if (!words) return o.length ? skip("has no question") : undefined;
      const w = tidy(f.w);
      if (o.length < 2) {
        if (answer) return void open.push({ i, f, t: f.t, q: words, a: answer, w });
        // A title or a line of directions isn't a question.
        return f.o.length || /\?$/.test(words) ? skip("has no answer options") : undefined;
      }
      let c = f.right.length === 1 ? f.right[0] : f.right.length ? -1 : pick(answer, o);
      if (o.length > 4) {
        if (c < 0) return skip("has more than 4 options and no answer marked");
        const keep = [0, 1, 2, 3].includes(c) ? [0, 1, 2, 3] : [0, 1, 2, c];
        o = keep.map((k) => o[k]);
        c = keep.indexOf(c);
      }
      questions.push({ i, t: f.t, q: words.replace(/^\(?(true or false|true\/false|t\/f)\)?\s*[:.?\-–]\s*(?=\S)/i, "True or false: "), o, c, ...(w ? { w } : {}) });
    });
    const made = open.length ? borrow(open) : [];
    if (made) made.forEach((q, k) => questions.push({ i: open[k].i, ...q }));
    else for (const { f } of open) skipped.push({ row: f.n, why: "has no wrong options", raw: f.raw.join("\n") });
    questions.sort((a, b) => a.i - b.i).forEach((q) => delete q.i);
    return { questions, skipped, borrowed: made ? made.length : 0 };
  }

  // ---- Tables ----------------------------------------------------------------
  // A quiz site's template or a teacher's own sheet, read by its headings.
  function byHeadings(rows) {
    for (let h = 0; h < Math.min(rows.length, 12); h++) {
      const heads = rows[h].cells.map((c) => c.toLowerCase());
      const at = (re, not) => heads.findIndex((c) => re.test(c) && !(not && not.test(c)));
      const qAt = at(/^question( text)?\b/, /#|number|type|image|\bid\b/);
      const oAt = heads.flatMap((c, i) => (/^(answer|option|choice|incorrect answer|wrong answer)s?\s*[1-5a-e]\b/.test(c) ? [i] : []));
      const cAt = at(/^(correct|right)\b|^answer( key)?$|^answer \(/);
      if (qAt < 0 || oAt.length < 2 || cAt < 0) continue;
      const tAt = at(/^(topic|category|unit)/), wAt = at(/^(explanation|rationale|why|feedback)/);
      const questions = [], skipped = [];
      for (let r = h + 1; r < rows.length; r++) {
        const { cells, raw } = rows[r];
        const q = tidy(cells[qAt]);
        const o = oAt.map((i) => tidy(cells[i]));
        while (o.length && !o.at(-1)) o.pop();
        if (!q && !o.length) continue;
        const why = !q ? "has no question" : o.length < 2 ? "needs at least 2 options" : o.some((x) => !x) ? "has an empty option" : "";
        if (why) {
          skipped.push({ row: r + 1, why, raw });
          continue;
        }
        // "2" is the second option in these sheets, whatever the options say.
        const cell = tidy(cells[cAt]);
        let c = /^[1-5]$/.test(cell) ? (Number(cell) <= o.length ? Number(cell) - 1 : -1) : pick(cell, o);
        if (o.length > 4) {
          if (c < 0) {
            skipped.push({ row: r + 1, why: "has more than 4 options and no answer marked", raw });
            continue;
          }
          const keep = c < 4 ? [0, 1, 2, 3] : [0, 1, 2, c];
          const four = keep.map((k) => o[k]);
          c = keep.indexOf(c);
          o.splice(0, o.length, ...four);
        }
        const w = wAt >= 0 ? tidy(cells[wAt]) : "";
        questions.push({ t: tAt >= 0 ? tidy(cells[tAt]) : "", q, o, c, ...(w ? { w } : {}) });
      }
      return { questions, skipped };
    }
    return null;
  }
  // Words and meanings, two to a line.
  function vocabulary(text) {
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length < 4) return null;
    for (const mark of [/\t+/, /\s+[–—-]\s+/, /\s*:\s+/, /\s*=\s*/]) {
      const rows = lines.map((l) => {
        const m = mark.exec(l);
        return m && m.index ? [tidy(l.slice(0, m.index)), tidy(l.slice(m.index + m[0].length))] : null;
      });
      if (rows.some((r) => !r || !r[0] || !r[1] || r[1].includes("\t"))) continue;
      if (/^(term|word|vocabulary|vocab)s?$/i.test(rows[0][0])) rows.shift();
      // The shorter side is the word.
      const size = (k) => rows.reduce((n, r) => n + r[k].length, 0);
      const flip = size(0) > size(1);
      const made = borrow(rows.map((r) => {
        const word = r[flip ? 1 : 0].replace(/^[-•*\d.)\s]+(?=\D)/, ""), meaning = r[flip ? 0 : 1];
        return { t: "Vocabulary", q: "Which word matches this meaning? " + meaning, a: word, w: word + ": " + meaning };
      }));
      return made && { questions: made, skipped: [], borrowed: made.length };
    }
    return null;
  }

  // { questions: [{t,q,o,c,w?}], skipped: [{row,why,raw}], borrowed }
  return function readPasted(input) {
    const text = String(input).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").replace(/[\u00a0\u2007\u202f]/g, " ").replace(/[\u200b-\u200d\u2060]/g, "");
    if (!text.trim()) return { questions: [], skipped: [], borrowed: 0 };
    const table = byHeadings(csvRows(text));
    if (table) return { borrowed: 0, ...table };
    const plain = text.replace(/\t+/g, " ");
    const lettered = plain.split("\n").flatMap(spread).filter((l) => OPTION.test(marked(l).text)).length;
    const told = plain.split("\n").filter((l) => ANSWER.test(marked(l).text)).length;
    if (lettered >= 2 || told) return readQuiz(plain);
    const words = vocabulary(text);
    if (words) return words;
    const csv = readQuestions(text);
    if (csv.questions.length) return { borrowed: 0, ...csv };
    const quiz = readQuiz(plain);
    return quiz.questions.length ? quiz : { borrowed: 0, ...csv };
  };
})();
