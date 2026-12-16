// The children in the room this winter have their own idea of a capsule.
export const pictures = [
  {
    title: "The red school",
    alt: "A red schoolhouse in the snow with smoke curling over the pines.",
    back: "Miss Avery says paint what you see. I know it’s white. It was red when Dad was here and I wanted him to know which school it was. — Kit",
    after:
      "Kit’s father laughs when you unfold the red school. He shows you a line on his thumbnail where the paint used to settle. His first summer job was turning those boards white.",
  },
  {
    title: "Monday’s bus",
    alt: "A yellow school bus rounding a bend between bare trees.",
    back: "On Monday the big bus comes at seven. What if you can’t see our house from the road? I’ve drawn the bend right. — Daniel",
    after:
      "You take Daniel’s picture to the driver. On Monday, at the bend where the house disappears, the big bus slows down. Daniel is there a full half hour early.",
  },
  {
    title: "Two left mittens",
    alt: "Two red wool mittens with their thumbs pointing the same way.",
    back: "Mr Olsen says the left mitten on the board has no mate. I made it one. Only I traced my own hand both times. — Nell",
    after:
      "At the new school Mr Olsen pins Nell’s picture over the lost property bin. Every winter he puts a piece of string there for children who are down to their last pair.",
  },
  {
    title: "The spare valentine",
    alt: "Red paper hearts pasted on a circle of white lace.",
    back: "Please save this for whoever comes last. I counted all the names on the pegs and then I remembered the man who takes our school down. — Elsie",
    after:
      "You catch Walter by his lorry and give him Elsie’s valentine. He slips it beneath the little spring clip that holds his work orders. It covers the address of the next school.",
  },
];

export function pictureDialog(i, s, { show, action, sound, save, dismiss }, flip = false, fromBag = false) {
  const p = pictures[i];
  const current = pictures[s.picture];
  const front =
    '<span role="img" aria-label="' +
    p.alt +
    '" class="exposure frame-' +
    i +
    '"><img alt="" src="assets/lesson/farewell.webp"></span>';
  const back = '<div class="sketch-back"><p>' + p.back + "</p></div>";
  show(
    p.title,
    (flip ? back : front) +
      "<p>" +
      (s.picture === i
        ? "Safe between the covers of your notebook."
        : "Your notebook will keep one drawing flat." +
          (current ? " Taking this one puts “" + current.title + "” back on the wall." : "")) +
      "</p>",
    "lightbox sketch",
    "Farewell supper   ·   Room 4, 1957",
  );
  action(flip ? "See the drawing" : "Turn it over", () => {
    sound("paper");
    pictureDialog(i, s, { show, action, sound, save, dismiss }, !flip, fromBag);
  });
  if (!fromBag)
    action(current ? "Exchange drawings" : "Keep this drawing", () => {
      s.picture = i;
      sound("take");
      save();
      dismiss();
    });
  action(fromBag ? "Put away" : "Leave on the wall", dismiss);
}

export function afterword(s) {
  const p = pictures[s.picture];
  return p ? '<aside class="kept-picture"><small>From your notebook</small><p>' + p.after + "</p></aside>" : "";
}
