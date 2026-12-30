// Reads whatever a teacher pastes into the mission builder: a quiz out of a
// document, an answer key and all, rows from a spreadsheet or a quiz site's
// template, or a list of words and meanings. A right answer it can't find is
// left for the teacher to pick (c: -1), never guessed. A plain script like
// csv.js, which it uses for tables. Nothing here touches the page, so Node
// can test it.
globalThis.readPasted = (() => {
  const LETTERS = "abcdefgh";
  // Some tests letter every other question F, G, H, J.
  const SECOND = "fghj";
  // Whether this quiz ticks its options in brackets: ( ) and (x). In algebra
  // "(x)" is part of the option.
  let boxes = false;
  const tidy = (t) => String(t ?? "").replace(/\s+/g, " ").trim();
  const bare = (t) => tidy(t).toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[.\s]+$/, "");
  const lines = (text) => text.split("\n").map((l) => l.trim());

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
    cut(/^(\*+|[✓✔✅]|\[[xX✓]\]|\(✓\))\s*/u);
    if (boxes) cut(/^\([xX]\)\s+/);
    cut(/\s*(\*+|[✓✔✅]|[([]\s*(correct|answer|correct answer|right answer)\s*[)\]]|<-+|←)$/iu);
    return { text: t.replace(/\*\*/g, "").replace(/^(\[\s?\]|\(\s?\)|[○◯☐•‣▪])\s*/u, "").replace(/\s*[([]incorrect[)\]]$/i, ""), right };
  }
  const holds = (option, number) => bare(option).split(/\W+/).includes(["", "one", "two", "three", "four"][number]) || (option.match(/(?<![A-Za-z\d.])\d*\.?\d+/g) || []).some((n) => Number(n) === Number(number));
  // Which option an answer line means, or -1.
  function pick(value, options, letters = LETTERS) {
    const { text } = marked(value);
    const v = bare(text);
    if (!v) return -1;
    const saying = (t) => {
      const exact = options.flatMap((o, i) => (bare(o) === t ? [i] : []));
      const close = (x) => bare(x).replace(/\s/g, "");
      return exact.length ? exact : options.flatMap((o, i) => (close(o) === close(t) ? [i] : []));
    };
    const same = saying(v);
    // A letter that is also another option's text, or that sits beside
    // another option's words, is a contradiction. The teacher picks.
    const lone = /^\(?([a-hj])\)?[.):]?$/i.exec(text.trim());
    if (lone) {
      const at = letters.indexOf(lone[1].toLowerCase());
      if (at >= 0 && at < options.length) return same.length && !same.includes(at) ? -1 : at;
    }
    if (same.length === 1) return same[0];
    if (/^(true|false)$/i.test(options[0]) && options.length === 2) {
      const word = /^(true|false|t|f)(?:\s*[.,;:(–—-]|\s+because\b|$)/i.exec(text);
      if (word) return saying(/^t/i.test(word[1]) ? "true" : "false")[0] ?? -1;
    }
    // "B) Venus", "B (Venus)" and "B because…".
    const lead = /^\(?([a-hj])(?:\s*[.):,–—-]\s*|\s*(?=[([])|\s+(?=because\b))(.+)$/i.exec(text);
    // "A, C" and "A and C" name two options.
    if (lead && !/^(?:(?:and|or|&)\s+)?\(?[a-hj]\)?(?:\s*(?:,|and|&)\s*\(?[a-hj]\)?)*$/i.test(lead[2].trim())) {
      const at = letters.indexOf(lead[1].toLowerCase());
      const said = saying(bare(lead[2].replace(/^[([](.+)[)\]]$/, "$1")));
      if (at >= 0 && at < options.length) return said.length && !said.includes(at) ? -1 : at;
    }
    // "2" is the second option, unless one of them reads "2 cm".
    if (/^[1-4]$/.test(v) && !same.length && !options.some((o) => holds(o, v))) return Number(v) <= options.length ? Number(v) - 1 : -1;
    return -1;
  }

  // Questions and answers with no wrong options, or words and meanings: the
  // other answers in the list become the wrong options.
  function borrow(pairs) {
    const all = [...new Map(pairs.map((p) => [bare(p.a), tidy(p.a)])).values()];
    // Two words with one meaning can't be each other's wrong option.
    const poolFor = (p) => {
      const also = new Set(pairs.filter((x) => bare(x.q) === bare(p.q) && bare(x.a) !== bare(p.a)).map((x) => bare(x.a)));
      return all.filter((a) => !also.has(bare(a)));
    };
    if (pairs.some((p) => poolFor(p).length < 4)) return null;
    return pairs.map((p) => {
      const answers = poolFor(p);
      const own = answers.findIndex((a) => bare(a) === bare(p.a));
      // Spread out, so neighbours don't share the same three.
      const steps = [1, 2, 3].map((k) => 1 + Math.floor(((k - 1) * (answers.length - 1)) / 3));
      const o = [answers[own], ...steps.map((s) => answers[(own + s) % answers.length])];
      return { t: p.t || "", q: p.q, o, c: 0, ...(p.w ? { w: p.w } : {}) };
    });
  }

  // ---- A quiz in a document --------------------------------------------------
  const OPTION = /^\(?([A-HJa-hj])\s*[.):]\s*(\S.*)$/;
  // "2.5 miles" and "3-2" are numbers in the words, not question numbers.
  const NUMBER = /^(?:q(?:uestion)?\s*)?#?(\d{1,3})\s*(?:[.)](?!\d)|[:\-–](?!\s*\d))\s*(\S.*)?$/i;
  const ANSWER = /^(?:the\s+)?(?:(?:(?:correct\s+|right\s+)?(?:answer|option|choice)|ans|key|correct)\s*(?:is\s*)?[:=\-–]\s*|(?:correct\s+|right\s+)?answer\s+is\s+|ans\.?\s+(?=\(?[a-h]\)?[.\s]*$)|(?:correct|right)\s+answer\s+(?=\(?[a-h]\)?[.\s]*$))(.+)$/i;
  const WHY = /^(?:explanation|explain|rationale|why|reason|feedback)\s*[:=\-–]\s*(.*)$/i;
  const TOPIC = /^(?:topic|category|subject|unit)\s*[:=\-–]\s*(.+)$/i;
  const KEY_HEAD = /^(?:(?:\S+\s+){0,5}answer\s*key(?=\s*:?$)|answer\s*key|answers|key|correct\s+answers|solutions)\b\s*[:\-–]?\s*(.*)$/i;
  const KEY_LINE = /^(?:\(?\d{1,3}\)?\s*[.):\-–=]?\s*\(?(?:[A-HJa-h]|T|true|false)\)?(?=[\s,;.]|$)[\s,;.]*)+$/i;
  const KEY_LIST = /^(?:\(?(?:[A-HJ]|T|true|false)\)?(?:[\s,;]+|$))+$/i;
  const TRUE_FALSE = /^\(?(?:true or false|true\s*\/\s*false|t\s*\/\s*f|T\s+F(?=\s+\S))\)?\s*[:.?\-–]?\s*/i;
  const PART = /^(?:part|section)\s+(?:\d+|[a-z]|[ivx]+)\b/i;

  // Options side by side on one line go on lines of their own.
  function spread(line, next = "") {
    const spots = [];
    const re = /(^|\s)([*✓]?\(?)([A-Ha-h])([.)])\s*(?=\S)/gu;
    for (let m; (m = re.exec(line)); ) {
      if (m[3].toLowerCase() !== LETTERS[spots.length]) continue;
      spots.push(m.index + m[1].length);
    }
    if (spots.length < 2) return [line];
    // "A. Susan B. Anthony" with its own "B." on the next line.
    const after = OPTION.exec(marked(next).text)?.[1].toLowerCase();
    if (after && LETTERS.indexOf(after) < spots.length) return [line];
    const parts = spots.map((s, i) => line.slice(s, spots[i + 1]));
    return [line.slice(0, spots[0]), ...parts].filter((t) => t.trim());
  }

  // The text as lines with one thing on each: a question, an option, an answer.
  const SAID = /^[\s\-–•*_([]*((?:the\s+)?(?:correct\s+|right\s+)?(?:answer|ans|explanation|rationale)\**\s*[:=].*)$/i;
  function prepare(text) {
    let rows = lines(text);
    // "Q: Capital of France?" and "A: Paris", with no option B anywhere.
    if (rows.some((l) => /^\**Q\s*\d*\s*[:.]/.test(l)) && !rows.some((l) => /^\W*\(?B\s*[:.)]/.test(l))) rows = rows.map((l) => l.replace(/^\**A\s*\d*\s*[:.]\**\s*/, "Answer: "));
    rows = rows.flatMap((l) => {
      // "__B__ 1. What…" and "____ 1. What…"
      const blank = /^_+\s*([A-HJTa-hjt]?)\s*_*\s+(\d{1,3}[.)].*)$/.exec(l);
      if (blank) return [blank[2], ...(blank[1] ? ["\u0001" + blank[1]] : [])];
      l = l.replace(/^\**Q\s*[:.]\s*/, "");
      const own = SAID.exec(l);
      if (own) l = own[1].replace(/\*\*/g, "").replace(/^([^([]*)[)\]]$/, "$1");
      else {
        // "B. blue Answer: B" and "B. blue (Answer: B)"
        const end = /^(.*\S)\s+[-–]?\s*[([]?\**(?:correct\s+)?(?:answer|ans)\**\s*[:=]\s*\**\(?([A-HJ]|true|false)\)?[.)\]*]*$/i.exec(l);
        if (end) return [end[1], "Answer: " + end[2]];
      }
      const why = /^((?:the\s+)?(?:correct\s+)?(?:answer|ans)\s*[:=].*?\S)\s+((?:explanation|rationale)\s*:.*)$/i.exec(l);
      return why ? [why[1], why[2]] : [l];
    });
    const out = [];
    for (let i = 0; i < rows.length; i++) {
      const l = rows[i], next = rows[i + 1] || "";
      // "Answer:" with the answer on the line below.
      if (/^(?:correct\s+)?(?:answer|ans)\s*:$/i.test(l) && next && !NUMBER.test(next)) {
        out.push(l + " " + next);
        i++;
        continue;
      }
      // Two columns, read across: A and C over B and D.
      const left = /^([*✓]?\(?a[.)]\s*.*?\S)\s+([*✓]?\(?c[.)]\s*\S.*)$/iu.exec(l), right = /^([*✓]?\(?b[.)]\s*.*?\S)\s+([*✓]?\(?d[.)]\s*\S.*)$/iu.exec(next);
      if (left && right) {
        out.push(left[1], right[1], left[2], right[2]);
        i++;
      } else if (KEY_LINE.test(l) || KEY_HEAD.test(l)) out.push(l);
      else out.push(...spread(l, rows.slice(i + 1).find(Boolean)));
    }
    return numberedOptions(out.map((l) => l.replace(/^(#{1,6}|>)\s+/, "").trim().replace(/^[-–•‣▪]\s+(?=[*_]*\(?[A-Ha-h][.)]\s*\S)/u, "")));
  }
  // Options numbered 1 to 4 under a question get letters. Four numbered
  // statements over lettered options stay as they are.
  function numberedOptions(rows) {
    const ITEM = /^([*✓]?)\(?([1-6])[.)](?!\d)\s*(\S.*)$/u, runs = [];
    for (let i = 1; i < rows.length; i++) {
      const above = rows[i - 1];
      if (ITEM.exec(rows[i])?.[2] !== "1" || !(NUMBER.test(marked(above).text) || /[?:]$/.test(above)) || KEY_HEAD.test(above)) continue;
      let k = 1;
      while (ITEM.exec(rows[i + k] || "")?.[2] === String(k + 1)) k++;
      const after = rows[i + k] || "";
      const told = ANSWER.test(marked(after).text);
      if (k >= 2 && (told || !after || NUMBER.test(after))) runs.push({ i, k, told });
    }
    for (const { i, k, told } of runs)
      if (told || runs.length > 1) for (let j = 0; j < k; j++) rows[i + j] = rows[i + j].replace(ITEM, (m, star, n, words) => star + LETTERS[j].toUpperCase() + ") " + words);
    return rows;
  }
  // Options that lost their letters on the way out of a document: the lines
  // under the question.
  function bareOptions(f) {
    const rest = f.stem.slice(1);
    if (f.o.length || rest.length < 2 || rest.length > 6) return;
    if (!/[?:_…]$/.test(f.stem[0].text) && !(f.a && rest.filter((l) => bare(l.text) === bare(f.a)).length === 1)) return;
    f.q = f.stem[0].text;
    f.o = rest.map((l) => l.text);
    rest.forEach((l, i) => l.right && f.right.push(i));
  }

  // A list of statements inside a question can look like the next questions:
  // "1. Read these: 1. Ice floats. 2. Fire is cold. Which is true?" It shows
  // when the numbers then go back. Those pieces join the question again.
  function rejoin(found) {
    for (let j = 1; j < found.length; j++) {
      const n = found[j].n;
      if (n === null || found[j - 1].n === null || n > found[j - 1].n) continue;
      let from = -1;
      for (let p = j - 2; p >= 0 && !found[p].o.length && !found[p].a; p--) if (found[p].n === n - 1) from = p;
      if (from < 0) continue;
      const parts = found.slice(from, j), last = parts.at(-1);
      const whole = { ...last, n: parts[0].n, t: parts[0].t, q: parts.map((x, i) => (i ? x.n + ". " : "") + x.q).join(" "), raw: parts.flatMap((x) => x.raw), stem: [] };
      found.splice(from, parts.length, whole);
      j = from + 1;
    }
  }
  // Gives each question its entry in the answer key, or none if the numbers
  // don't settle which entry belongs to it.
  function useKey(found, key) {
    if (!key.length) return 0;
    const open = found.filter((f) => f.o.length > 1 || (f.n !== null && f.q));
    const labelled = open.filter((f) => f.n !== null), numbers = labelled.map((f) => f.n), entries = key.map((k) => k.n);
    const once = (list) => new Set(list).size === list.length;
    const inOrder = () => labelled.forEach((f, i) => (f.key = key[i]));
    const loose = key.some((k) => k.n === null);
    if (loose || !labelled.length) {
      // Without numbers on both sides only the order is left to go by.
      const full = found.filter((f) => f.o.length > 1);
      const counted = loose || entries.every((n, i) => n === i + 1);
      if (counted && full.length === key.length) full.forEach((f, i) => (f.key = key[i]));
    } else if (once(numbers) && once(entries)) {
      const byNumber = new Map(key.map((k) => [k.n, k]));
      for (const f of labelled) f.key = byNumber.get(f.n);
    } else if (labelled.length === open.length && numbers.join() === entries.join()) inOrder();
  }

  function readQuiz(text) {
    const rows = prepare(text);
    const numbered = rows.some((l) => NUMBER.test(marked(l).text) && !KEY_LINE.test(l));
    const found = [], key = [];
    let q = null, topic = "", part = "", inKey = false, gap = true;
    // Text after a question that may be a heading, or the next question without
    // its number.
    let loose = [], last = "";
    const start = (n, words) => {
      // A heading under a question that has no options isn't part of it.
      if (q && !q.o.length && q.late && !/[.?!:_]$/.test(q.late)) q.q = q.q.slice(0, -q.late.length - 1);
      loose = [];
      q = { n, q: words, o: [], right: [], a: "", w: "", t: topic, raw: [], stem: [{ text: words }], signs: [], letters: LETTERS };
      found.push(q);
      part = "stem";
    };
    // Entries in a line of the key: "1. B 2. C", or "B, C, A" with no numbers.
    const entries = (line) => {
      if (KEY_LINE.test(line)) for (const m of line.matchAll(/(\d{1,3})\)?\s*[.):\-–=]?\s*\(?(true|false|[A-HJT])\b/gi)) key.push({ n: Number(m[1]), a: m[2] });
      else if (KEY_LIST.test(line)) for (const m of line.matchAll(/true|false|[A-HJT]/gi)) key.push({ n: null, a: m[0] });
      else return false;
      return true;
    };
    for (const [index, line] of rows.entries()) {
      if (!line) {
        gap = true;
        continue;
      }
      const wasGap = gap, before = last;
      gap = false;
      last = line;
      if (line[0] === "\u0001") {
        if (q) q.a = line[1];
        continue;
      }
      const { text: plain, right } = marked(line);
      let m;
      const head = KEY_HEAD.exec(plain);
      if (head && (!head[1] || entries(head[1]))) {
        // "Key: B" under a question is that question's answer.
        if (head[1] && q && key.length && key.at(-1).n === null && /^\(?[A-HT]\)?[.\s]*$/i.test(head[1])) {
          key.pop();
          q.a = head[1];
          part = "";
        } else inKey = true;
        continue;
      }
      if ((inKey || found.length > 1) && KEY_LINE.test(plain) && entries(plain)) {
        inKey = true;
        continue;
      }
      if (inKey && KEY_LIST.test(plain) && entries(plain)) continue;
      const number = NUMBER.exec(plain);
      const optionNext = OPTION.test(marked(rows.slice(index + 1).find(Boolean) || "").text);
      if (inKey) {
        // "1. B - because…" and "1. blue car", the answer in words.
        const n = number && Number(number[1]), value = number?.[2] || "";
        const why = /^\(?([A-HJa-h])\)?\s*(?:[-–—:.)]\s*|(?=because\b|[([]))(\S.*)$/.exec(value);
        const own = found.filter((f) => f.n === n && f.o.length);
        if (why && found.length) {
          const at = own.length === 1 ? pick(`${why[1]}) ${why[2]}`, own[0].o, own[0].letters) : 0;
          // "B. blue car" repeats the option. It doesn't explain it.
          const repeats = /^[([]/.test(why[2]) || own.some((f) => f.o.some((o) => bare(o) === bare(why[2])));
          key.push({ n, a: at < 0 ? "?" : why[1], ...(repeats ? {} : { w: why[2] }) });
          continue;
        }
        if (own.length === 1 && pick(value, own[0].o, own[0].letters) >= 0) {
          key.push({ n, a: value });
          continue;
        }
        // An entry that names no option. The teacher picks.
        if (own.length && !/\?$/.test(value) && !optionNext) {
          key.push({ n, a: "?" });
          continue;
        }
        // "2. Answers vary." for a question that never had options.
        if (n !== null && !/\?$/.test(value) && found.some((f) => f.n === n && !f.o.length)) continue;
        if (!number || !value || (found.length && !/\s/.test(value))) continue;
      }
      if ((m = TOPIC.exec(plain))) {
        topic = tidy(m[1]);
        // A topic under its own question belongs to that one.
        if (q && !wasGap && !q.o.length) q.t = topic;
        continue;
      }
      if (PART.test(plain) && !number) {
        part = "";
        continue;
      }
      const letter = q && OPTION.exec(plain);
      const at = letter ? q.letters.indexOf(letter[1].toLowerCase()) : -1;
      const bullets = letter && part === "bullet" && letter[1].toLowerCase() === "a";
      if (q && (m = ANSWER.exec(plain))) {
        // A second answer belongs to a question whose number is missing.
        if (q.a && loose.length) start(null, loose.join(" "));
        if (q.a) q.signs.push(m[1]);
        else q.a = m[1];
        part = "";
      } else if (q && (m = WHY.exec(plain))) {
        q.w = m[1];
        part = "why";
      } else if (part === "why" && number?.[2] && !optionNext && !/\?$/.test(plain) && Number(number[1]) === (q.steps || 0) + 1 && (q.steps || Number(number[1]) !== q.n + 1)) {
        // Numbered steps in an explanation.
        q.steps = Number(number[1]);
        q.w += " " + plain;
      } else if (letter && (bullets || q.o.length || at === 0 || /^f$/i.test(letter[1]))) {
        if (bullets) {
          // Lettered options after bullets: the bullets were in the question.
          q.q += " " + q.bullets.join(" ");
          q.o = [];
          q.right = [];
        } else if (at === 0 && q.o.length) {
          // The options start again: this is another question. Its words are
          // the text just before, or the end of what the last option took in.
          if (!loose.length && q.tail?.length) {
            loose = q.tail;
            q.o[q.o.length - 1] = q.o.at(-1).slice(0, -loose.join(" ").length - 1);
          }
          const upper = /^\(?[A-H]/.test(plain) && q.lower;
          if (!loose.length && upper && !q.a && !q.right.length) {
            // "a. war b. peace c. treaty", put in order by options A to C.
            q.q += " " + q.o.map((o, i) => LETTERS[i] + ". " + o).join(" ");
            q.o = [];
          } else {
            // "2.5 + 4 = ?" after question 1 is question 2.
            const words = loose.join(" "), tight = /^(\d{1,3})\.(\d.*)$/.exec(words);
            if (tight && Number(tight[1]) === q.n + 1) start(Number(tight[1]), tight[2]);
            else start(null, words);
          }
        }
        if (!q.o.length) {
          q.lower = /^\(?[a-h]/.test(plain);
          if (/^f$/i.test(letter[1])) q.letters = SECOND;
        }
        // A letter out of order: nobody can say which option "C" means.
        if (q.letters.indexOf(letter[1].toLowerCase()) !== q.o.length) q.signs.push("?");
        q.tail = [];
        const inner = marked(letter[2]);
        if (right || inner.right) q.right.push(q.o.length);
        q.o.push(inner.text);
        part = "option";
      } else if (number && number[2] !== undefined && !(q && part === "stem" && !wasGap && !inKey && q.n !== null && Number(number[1]) !== q.n + 1)) {
        inKey = false;
        start(Number(number[1]), plain.slice(plain.indexOf(number[2], number[1].length)));
      } else if (number && number[2] === undefined && numbered) {
        start(Number(number[1]), "");
      } else if (q && part === "stem" && (numbered || !wasGap)) {
        // A box or a bullet under a question is an option without a letter.
        // A minus sign isn't a bullet.
        const box = /^\s*([-–](?!\d)|[•‣▪○◯☐*]|\[.?\]|\(.?\))\s*\S/u.test(line);
        if (box && q.q) {
          if (right) q.right.push(q.o.length);
          q.bullets = [line];
          q.o.push(plain.replace(/^[-–]\s*/, ""));
          part = "bullet";
        } else {
          q.q += " " + plain;
          q.late = wasGap ? plain : q.late && q.late + " " + plain;
          q.stem.push({ text: plain, right });
        }
      } else if (q && part === "bullet" && !wasGap && q.o.length < 8) {
        if (right) q.right.push(q.o.length);
        q.bullets.push(line);
        q.o.push(plain.replace(/^([-–](?!\d)|[•‣▪○◯☐])\s*/u, ""));
      } else if (q && part === "why" && !wasGap) q.w += " " + plain;
      else if (q && part === "option" && !wasGap && (/^[a-z]/.test(plain) || (numbered && before.length >= 45))) {
        // The rest of a long option. A new line under a short one is a heading.
        q.o[q.o.length - 1] += " " + plain;
        q.tail.push(plain);
      } else if (!numbered) start(null, plain);
      else if (q) {
        if (wasGap) loose = [];
        loose.push(plain);
        part = "loose";
      }
      if (q) q.raw.push(line);
    }
    rejoin(found);
    found.forEach(bareOptions);
    useKey(found, key);

    const questions = [], skipped = [], open = [];
    let cut = 0, keyed = 0;
    found.forEach((f, i) => {
      const words = tidy(f.q);
      let o = f.o.map(tidy);
      const answer = f.a || f.key?.a || "";
      const skip = (why) => skipped.push({ row: f.n ?? i + 1, why, raw: f.raw.join("\n") });
      if (!o.length && (/^(true|false|t|f)$/i.test(bare(answer)) || TRUE_FALSE.test(words))) o = ["True", "False"];
      if (!words) return o.length ? skip("has no question") : undefined;
      const w = tidy(f.w || f.key?.w);
      if (o.length < 2) {
        // "Answer: B" with no option B to be found.
        if (answer && !/^\(?[a-hj]\)?$/i.test(bare(answer)) && !f.o.length) return void open.push({ i, f, t: f.t, q: words, a: answer, w });
        // A title or a line of directions isn't a question.
        return f.n !== null || f.o.length || /\?$/.test(words) ? skip(f.o.length ? "has only one answer option" : "has no answer options") : undefined;
      }
      // Every sign of the right answer has to agree: a mark on the option, an
      // answer line, the key.
      const signs = f.right.length > 1 ? [-1] : [...f.right, ...[f.a, f.key?.a, ...f.signs].filter(Boolean).map((a) => pick(a, o, f.letters))];
      let c = signs.length && signs.every((v) => v === signs[0]) ? signs[0] : -1;
      if (o.length > 4) {
        if (c < 0) return skip("has more than 4 options and no answer marked");
        const keep = [0, 1, 2, 3].includes(c) ? [0, 1, 2, 3] : [0, 1, 2, c];
        o = keep.map((k) => o[k]);
        c = keep.indexOf(c);
        cut++;
      }
      if (c >= 0 && f.key) keyed++;
      questions.push({ i, t: f.t, q: words.replace(TRUE_FALSE, (m, at) => (o.length === 2 && words.length > m.length ? "True or false: " : m)), o, c, ...(w ? { w } : {}) });
    });
    const made = open.length ? borrow(open) : [];
    if (made) made.forEach((q, k) => questions.push({ i: open[k].i, ...q }));
    else for (const { f, i } of open) skipped.push({ row: f.n ?? i + 1, why: "has no wrong options", raw: f.raw.join("\n") });
    questions.sort((a, b) => a.i - b.i).forEach((q) => delete q.i);
    return { questions, skipped, borrowed: made ? made.length : 0, cut, keyed, of: "Question" };
  }

  // ---- Tables ----------------------------------------------------------------
  // A quiz site's template or a teacher's own sheet, read by its headings.
  function byHeadings(rows) {
    for (let h = 0; h < Math.min(rows.length, 12); h++) {
      const heads = rows[h].cells.map((c) => c.toLowerCase());
      const at = (re, not) => heads.findIndex((c) => re.test(c) && !(not && not.test(c)));
      const qAt = at(/^question( text)?\b/, /#|number|type|image|\bid\b/);
      const oAt = heads.flatMap((c, i) => (/^(answer|option|choice|incorrect answer|wrong answer)s?\s*[1-5a-e]\b|^[a-e]$/.test(c) ? [i] : []));
      const cAt = at(/^(correct|right)\b|^answer( key)?$|^answer \(/);
      // Some sheets give the right answer a column and list only wrong ones.
      const wrongOnly = oAt.every((i) => /^(incorrect|wrong)/.test(heads[i]));
      // "2" means the second option where the heading or the site says so.
      const byPlace = /1\s*[-–]\s*[45]|\(s\)|number|position/.test(heads[cAt] || "");
      if (qAt < 0 || oAt.length < 2 || cAt < 0) continue;
      const tAt = at(/^(topic|category|unit)/), wAt = at(/^(explanation|rationale|why|feedback)/);
      let cut = 0;
      const questions = [], skipped = [];
      for (let r = h + 1; r < rows.length; r++) {
        const { cells, raw } = rows[r];
        const q = tidy(cells[qAt]);
        const o = oAt.map((i) => tidy(cells[i]));
        while (o.length && !o.at(-1)) o.pop();
        if (wrongOnly && o.length) o.unshift(tidy(cells[cAt]));
        if (!q && !o.length) continue;
        const why = !q ? "has no question" : o.length < 2 ? "needs at least 2 options" : o.some((x) => !x) ? "has an empty option" : "";
        if (why) {
          skipped.push({ row: r + 1, why, raw });
          continue;
        }
        const cell = tidy(cells[cAt]);
        let c = wrongOnly ? 0 : pick(cell, o);
        if (!wrongOnly && /^[1-5]$/.test(cell)) {
          c = Number(cell) <= o.length ? Number(cell) - 1 : -1;
          // Place 3, or the option that says 3? The teacher picks.
          if (!byPlace && o.some((x, i) => holds(x, cell) && i !== c)) c = -1;
        }
        if (o.length > 4) {
          if (c < 0) {
            skipped.push({ row: r + 1, why: "has more than 4 options and no answer marked", raw });
            continue;
          }
          const keep = c < 4 ? [0, 1, 2, 3] : [0, 1, 2, c];
          const four = keep.map((k) => o[k]);
          c = keep.indexOf(c);
          o.splice(0, o.length, ...four);
          cut++;
        }
        const w = wAt >= 0 ? tidy(cells[wAt]) : "";
        questions.push({ t: tAt >= 0 ? tidy(cells[tAt]) : "", q, o, c, ...(w ? { w } : {}) });
      }
      return { questions, skipped, cut, head: rows[h].raw };
    }
    return null;
  }
  // Words and meanings, two to a line.
  function vocabulary(text) {
    const list = lines(text).filter(Boolean);
    const marks = [/\t+/, /\s+[–—-]\s+/, /\s*:\s+/, /\s*=\s*/];
    // A title over the list.
    if (list.length > 4 && !marks.some((m) => m.test(list[0]))) list.shift();
    if (list.length < 4) return null;
    for (const mark of marks) {
      const rows = list.map((l) => {
        const m = mark.exec(l);
        return m && m.index ? [tidy(l.slice(0, m.index)), tidy(l.slice(m.index + m[0].length))] : null;
      });
      if (rows.some((r) => !r || !r[0] || !r[1] || r[1].includes("\t"))) continue;
      const asked = /^(question|prompt|q)s?$/i.test(rows[0][0]);
      if (asked || /^(term|word|vocabulary|vocab|definition|meaning)s?$/i.test(rows[0][0])) rows.shift();
      if (asked || rows.every((r) => /\?$/.test(r[0]))) {
        const made = borrow(rows.map(([q, a]) => ({ q, a })));
        return made && { questions: made, skipped: [], borrowed: made.length };
      }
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

  // { questions: [{t,q,o,c,w?}], skipped: [{row,why,raw}], borrowed, and for
  // the message: cut (lost a fifth option), keyed (answered by the key), of
  // ("Question", or a sheet's rows), head (the sheet's headings) }
  return function readPasted(input) {
    let text = String(input).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").replace(/[\u00a0\u2007\u202f]/g, " ").replace(/[\u200b-\u200d\u2060\ufe0f\u0001]/g, "");
    if (!text.trim()) return { questions: [], skipped: [], borrowed: 0 };
    boxes = /^\s*(?:[-*•]\s*)?(?:\(?[A-Ha-h][.)]\s*)?\( ?\)\s*\S/m.test(text);
    // A table in Markdown.
    const bars = lines(text).filter((l) => /^\|.*\|$/.test(l));
    if (bars.length > 2) text = bars.filter((l) => !/^[|:\s-]+$/.test(l)).map((l) => l.slice(1, -1).split("|").map((c) => c.trim().replace(/\*\*/g, "")).join("\t")).join("\n");
    const table = byHeadings(csvRows(text));
    if (table) return { borrowed: 0, ...table };
    const plain = text.replace(/\t+/g, " ");
    const lettered = prepare(plain).filter((l) => OPTION.test(marked(l).text)).length;
    const told = prepare(plain).filter((l) => ANSWER.test(marked(l).text)).length;
    if (lettered >= 2 || told || lines(plain).some((l) => KEY_HEAD.exec(l)?.[1] === "")) {
      const quiz = readQuiz(plain);
      if (lettered >= 2 || told || quiz.questions.length) return quiz;
    }
    const words = vocabulary(text);
    if (words) return words;
    // Rows of question, four options and answer, with no topic in front.
    const cells = csvRows(text);
    if (cells.every((r) => r.cells.length === 6 && r.cells[0] && !r.torn)) {
      const made = cells.map((r) => ({ t: "", q: r.cells[0], o: r.cells.slice(1, 5).filter(Boolean), c: csvAnswer(r.cells[5], r.cells.slice(1, 5).filter(Boolean)) }));
      if (made.every((q) => q.o.length > 1 && (q.c >= 0 || q.c === -2))) return { questions: made.map((q) => ({ ...q, c: Math.max(-1, q.c) })), skipped: [], borrowed: 0 };
    }
    const csv = readQuestions(text);
    if (csv.questions.length) return { borrowed: 0, ...csv };
    const quiz = readQuiz(plain);
    return quiz.questions.length ? quiz : { borrowed: 0, ...csv };
  };
})();
