// Every spoken line in Night Shift, once. The documents print these words as
// the transcript and art/night_shift/voices.py reads the same table to record
// the clips, so what is heard always matches what is on the page. A bar in
// the spoken text is a pause.
import { cities, aheadText, lights, routes } from "./archiveCase.js";

export const lines = {};
const add = (id, who, how, text, spoken = text) => {
  lines[id] = { who, how, text, spoken };
};

// Ada, on the private line.
add("ada-hello", "Ada", "line", "Ada Ward speaking. You got through.");
add(
  "ada-safe",
  "Ada",
  "line",
  "Hale resets the Sterling for every crossing. Three legs, three courses. His false log has the Argosy passing these lights, in this order.",
);
routes.forEach((route, i) => {
  const [first, second, third, last] = route.map((n) => lights[n][0]);
  add(
    "ada-route-" + i,
    "Ada",
    "line",
    "First " + first + ". Then " + second + ". Then " + third + ". Last of all, " + last + ".",
    "First, " + first + ", then, " + second + ", then, " + third + ", and last of all, " + last + ".",
  );
});
add(
  "ada-chart",
  "Ada",
  "line",
  "The pilots left their charts in the gallery. When you find a register, check the year. I signed this one in green ink.",
);
// Ada, at the launch.
add("ada-book", "Ada", "quay", "Mind the step. Is that it? Is that the book?");
add("ada-none", "Ada", "quay", "Mind the step. You’ve come without it, haven’t you?");
add("ada-proof", "Ada", "quay", "Twelve signatures. We can prove it now.");
add("ada-sent", "Ada", "quay", "Both wires have been answered. The union has our names, and the evening press has the figures.");
add("ada-empty", "Ada", "quay", "Get in. There’s nothing left to wait for.");
add(
  "ada-names",
  "Ada",
  "quay",
  "Tom Keating. Walter Hobbs. Elsie Nash. Samuel Okafor. Billy Shaw. Frank Doran. Patrick Kemp. Maggie Rourke. Harry Brooks. Lev Abramsky. Joe Simmonds. Ada Ward.",
  "Tom Keating. Walter Hobbs. Elsie Nash. | Samuel Oh-kahfor. Billy Shaw. Frank Doran. | Patrick Kemp. Maggie Rourke. Harry Brooks. | Lev Abramsky. Joe Simmonds. | Ada Ward.",
);
// Mr Hale, at dawn.
add("hale-empty", "Hale", "room", "You’re up early. Do sit down.");
add("hale-caught", "Hale", "room", "I’ll take that. Thank you. You’ve saved me the trouble of looking for it.");
add("hale-wired", "Hale", "room", "I’ll take that. Whatever you were promised, it won’t be paid now.");
// The company exchange.
add("line-100", "Exchange", "line", "Night switchboard. The director retired at eight. No calls.");
cities.forEach((city, i) =>
  add(
    "line-261-" + i,
    "Exchange",
    "line",
    "Greenwich time signal. " + city.city + " is " + aheadText(city) + " London tonight.",
  ),
);
add("line-313", "Exchange", "line", "Cable room. Press and union circuits are down. Engineer requested.");
add("line-647", "Port", "line", "Port authority. All bearings are taken from true north, clockwise.");
// What each of them says when you ring and put it to them. None of it is an
// answer, and it is the same whether they did it or not.
[
  ["Pryce", "Twenty-five years I’ve given this firm. I won’t be questioned by a night clerk."],
  ["Bellamy", "I type what I’m given. I don’t read it. Is Ada all right?"],
  ["Doyle", "I lock the doors I’m told to lock. That’s all I do."],
  ["Marsh", "If this is about August, I’ve put it back."],
  ["Quill", "Somebody had to take over her ledgers. That isn’t a crime, is it?"],
  ["Fenn", "I’ve been expecting you to ring. I expect everybody to ring."],
  ["Lumb", "Am I in trouble? He only ever asks me to carry things."],
  ["Crane", "I add up the figures, dear. I don’t ask where they’ve been."],
].forEach(([who, text], i) => add("staff-" + i, who, "line", text));

export const said = (...ids) =>
  "“" + ids.map((id) => lines[id].text).join(" ") + "”";
export const clipPath = (id) => "assets/archive/voice/" + id + ".mp3";
export const clips = Object.keys(lines);
