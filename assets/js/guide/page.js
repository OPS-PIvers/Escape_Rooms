// The teacher guide page. The words are in guides.js.
{
  const $ = (id) => document.getElementById(id);
  const make = (tag, text, more = {}) => Object.assign(document.createElement(tag), { textContent: text }, more);
  const asked = new URLSearchParams(location.search).get("room");
  const page = Object.hasOwn(GUIDES, asked) ? asked : asked === "classroom.html" ? "lesson.html" : "archive.html";
  const guide = GUIDES[page];

  document.title = "Teacher Guide: " + guide.name;
  document.querySelector("h1").textContent = "Teacher Guide: " + guide.name;
  $("roomPicture").src = guide.picture;
  for (const [file, g] of Object.entries(GUIDES)) $("roomSelect").add(new Option(g.name, file, false, file === page));
  $("roomSelect").onchange = (e) => (location.search = "?room=" + e.target.value);
  $("playLink").href = page;
  $("builderLink").href = "builder.html?room=" + page;
  $("resultsLink").href = "builder.html?room=" + page + "#classResults";
  $("printButton").onclick = () => print();

  $("launch").textContent = guide.launch;
  $("varies").textContent = guide.varies;
  for (const [name, text] of guide.facts) $("facts").append(make("dt", name), make("dd", text));
  guide.steps.forEach(([, title, where, what, answer], i) => {
    const row = $("steps").insertRow();
    row.append(make("th", i + 1 + ". " + title, { scope: "row" }), make("td", where), make("td", what));
    if (answer) row.lastChild.append(make("p", "Same for everyone: " + answer, { className: "same" }));
  });
  $("moreSection").hidden = !guide.more.length;
  for (const item of guide.more) $("more").append(make("dt", item.at(-2)), make("dd", item.at(-1)));
  for (const [title, how] of guide.endings) $("endings").insertRow().append(make("th", title, { scope: "row" }), make("td", how));
  for (const question of guide.talk) $("talk").append(make("li", question));
}
