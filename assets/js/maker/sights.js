// What students can really see in each room, for puzzles that send them to
// look.
//
//   facts   things that can be read or counted there, each checked in a
//           picture of the room. ask, answer, spot, and also: other spellings
//   walls   places where painted words work well, each looked at by eye.
//           round: which part of a mission made from a quiz can use it
//
// If a room's own signs change, look at its facts again.
const PI = 3.142;
const eye = 1.475;

export const SIGHTS = {
  "archive.html": {
    facts: [
      { ask: "What extension reaches the cable room?", answer: "313", spot: "directory" },
      { ask: "What extension reaches the port?", answer: "647", spot: "directory" },
      { ask: "What time is high water on November 19?", answer: "5:25", spot: "tide" },
      { ask: "What year is the tide table for?", answer: "1936", spot: "tide" },
      { ask: "By what hour must the lamps be out?", answer: "ten", also: ["10", "10 pm", "ten o’clock", "10:00"], spot: "orders" },
      { ask: "What is the only place where smoking is allowed?", answer: "quay", also: ["on the quay", "quayside"], spot: "orders" },
      { ask: "Which company made the safe?", answer: "Sterling", also: ["Sterling Safe & Lock Co.", "Sterling Safe and Lock"], spot: "safe" },
    ],
    walls: [
      { id: "panel", area: "main", round: 1, look: "ink", p: [1.75, 1.95, 3.15], n: [0, 0, -1], say: "the green wall above the table lamp" },
      { id: "carpet", area: "hall", round: 2, look: "ink", p: [0, 0.012, 7.3], n: [0, 1, 0], turn: PI, say: "the red carpet in the corridor" },
      { id: "deck", area: "quay", round: 3, look: "ink", p: [0.9, 0.005, 13.6], n: [0, 1, 0], turn: PI, say: "the boards in front of the signal bell" },
      { id: "coats", area: "main", round: 1, look: "sight", eye: [1.12, eye, 0.85], p: [-1.6, 1.35, 2.35], n: [0.8, 0, -0.6], say: "the corner with the coat stand" },
    ],
  },
  "lesson.html": {
    facts: [
      { ask: "In what year did Betty Nakamura win the spelling bee?", answer: "1949", spot: "honour" },
      { ask: "One champion’s name has been scratched out. What year is it?", answer: "1947", spot: "honour" },
      { ask: "Who was spelling champion in 1951?", answer: "Rose Petrakis", also: ["Petrakis", "Rose"], spot: "honour" },
      { ask: "Which day in February is circled?", answer: "15", spot: "calendar" },
      { ask: "Class rule 3 says what must stay on paper?", answer: "ink", spot: "rules" },
      { ask: "How many rings mean it is time to go home?", answer: "five", also: ["5", "five rings", "5 rings"], spot: "bulletin" },
      { ask: "The chalkboard says goodbye to which room?", answer: "4", also: ["Room 4", "four", "Room four"], spot: "chalkboard" },
      { ask: "What year is written on the chalkboard?", answer: "1957", spot: "chalkboard" },
    ],
    walls: [
      { id: "champions", area: "main", round: 1, look: "ink", p: [-3.985, 1.75, 0.35], n: [1, 0, 0], say: "the wall beside the spelling champions board" },
      { id: "loft", area: "library", round: 2, look: "ink", p: [-5.6, 0.006, -2.35], n: [0, 1, 0], turn: 0.52, say: "the library floor by the ladder" },
      { id: "teacher", area: "main", round: 3, look: "ink", p: [0.95, 0.62, -2.165], n: [0, 0, 1], say: "the front of the teacher’s desk" },
      { id: "desks", area: "main", round: 1, look: "sight", eye: [2.8, eye, -1.6], p: [-0.6, 0.66, 0.6], n: [0, 1, 0], say: "the rows of desks" },
    ],
  },
  "media.html": {
    facts: [
      { ask: "What number do the literature shelves start at?", answer: "800", spot: "range" },
      { ask: "What number do the literature shelves end at?", answer: "899", spot: "range" },
      { ask: "Which game sits on top of the game shelf?", answer: "Wordsmith", spot: "games" },
      { ask: "Whose adventures are on the poster beside the office computer?", answer: "Don Quixote", also: ["Quixote"], spot: "office-notes" },
      { ask: "What time does the clock by the laptop cart show?", answer: "12:00", spot: "clock" },
    ],
    walls: [
      { id: "sill", area: "main", round: 1, look: "ink", p: [-5.655, 0.62, 1.55], n: [1, 0, 0], say: "the wall beside the game shelf, under the window" },
      { id: "bench", area: "lab", round: 2, look: "ink", p: [-8.955, 1.32, 3.35], n: [1, 0, 0], say: "the wall over the workbench" },
      { id: "backpack", area: "office", round: 3, look: "ink", p: [-8.955, 1.55, -2.35], n: [1, 0, 0], say: "the bare wall over the backpack" },
      { id: "desk", area: "main", round: 1, look: "sight", eye: [3.9, eye, 1.8], p: [1.2, 0.8, -2.6], n: [0, 0, 1], say: "the copier and the front desk behind it" },
    ],
  },
  "science_lab.html": {
    facts: [
      { ask: "On the sea chart, which square is where Chapel meets Stack?", answer: "K8", spot: "chart" },
      { ask: "On the sea chart, which square is where Quarry meets Arch?", answer: "K3", spot: "chart" },
      { ask: "What time does the station clock show?", answer: "4:20", spot: "clock" },
      { ask: "What year is on the photograph pinned to the locker?", answer: "1964", spot: "locker" },
      { ask: "Whose locker has the photograph on it?", answer: "K. Ross", also: ["Ross", "K Ross"], spot: "locker" },
      { ask: "What does Standing Order 2 say to wear?", answer: "wet gear", also: ["oilskins"], spot: "notice" },
      { ask: "Who signed the standing orders?", answer: "D. Vale", also: ["Vale", "D Vale"], spot: "notice" },
    ],
    walls: [
      { id: "lockers", area: "main", round: 1, look: "ink", p: [-1.335, 1.45, 2.99], n: [1, 0, 0], wide: 0.45, say: "the side of the lockers" },
      { id: "threshold", area: "main", round: 2, look: "ink", p: [0, 0.008, 2.55], n: [0, 1, 0], turn: PI, say: "the floor in front of the lamp room door" },
      { id: "rope", area: "lamp", round: 3, look: "ink", p: [1.22, 1.5, 3.565], n: [0, 0, 1], say: "the green wall under the coil of rope" },
      { id: "bench", area: "main", round: 2, look: "sight", eye: [0.13, 1.658, -1.7], p: [1.55, 0.68, 0.94], n: [0, 1, 0], say: "the workbench, past the red lamp" },
    ],
  },
  "second_copy.html": {
    facts: [
      { ask: "Which gallery tells the story of the railroads? Use its Roman numeral.", answer: "V", also: ["5", "Gallery V", "five"], spot: "wing-map" },
      { ask: "Which gallery covers the 20th century? Use its Roman numeral.", answer: "VI", also: ["6", "Gallery VI", "six"], spot: "wing-map" },
      { ask: "At the trading post, how many beaver skins did a copper kettle cost?", answer: "6", also: ["six", "six beaver", "6 beaver"], spot: "counter" },
      { ask: "At the trading post, how many beaver skins did a wool blanket cost?", answer: "4", also: ["four", "four beaver", "4 beaver"], spot: "counter" },
      { ask: "What is the soft red ore in the glass case called?", answer: "hematite", spot: "ore" },
      { ask: "What must you push to open the front doors?", answer: "bar", also: ["the push bar", "push bar"], spot: "fire-doors" },
    ],
    walls: [
      { id: "wet", area: "main", round: 1, look: "ink", p: [0.55, 0.005, -3.4], n: [0, 1, 0], turn: 0, say: "the hall floor beside the wet floor sign" },
      { id: "rotunda", area: "main", round: 2, look: "ink", p: [0, 0.005, -35.4], n: [0, 1, 0], turn: 0, say: "the rotunda floor in front of the storage room door" },
      { id: "files", area: "storage", round: 3, look: "ink", p: [-0.7, 1.7, -45.67], n: [0, 0, 1], say: "the grey wall over the flat files" },
      { id: "hall", area: "main", round: 1, look: "sight", eye: [2.33, eye, -10.44], p: [-0.01, 1.42, -12.31], n: [0.7, 0, 0.7], say: "the wall and doorways behind the glass case, by the fur trade gallery" },
      { id: "storage", area: "storage", round: 3, look: "sight", eye: [0.2, eye, -39.9], p: [-0.7, 0.75, -44.7], n: [0, 0, 1], say: "the back of the storage room, past the cart" },
    ],
  },
};
export const wallAt = ({ p, n, look, eye: from, turn, wide }) => ({ p, n, look, ...(wide ? { wide } : {}), ...(from ? { eye: from } : {}), ...(turn ? { turn } : {}) });
