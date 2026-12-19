// A printed visitor guide with the player's current pencil mark. Ground
// coordinates are the walkable model's, with north (-z) at the top.
import { mapFootprint, READING } from "./walk.js";

const rooms = [
  ["counter", "Circulation", .2,-3.96, "The long split counter. Approach the short section from the carpet."],
  ["copier", "Copier", 1.68,-.94, "On the classroom side of the square pillar. The controls face east."],
  ["stacks", "Stacks", 1.39,-7.57, "Walk around either end of the counter. The range labels face the vinyl floor."],
  ["office", "Office", -7.35,-3.62, "The door closest to the circulation desk along the glass wall."],
  ["study-b", "Study B", -7.35,.3, "Between the office and the print lab. The door is ajar."],
  ["lab", "Print lab", -7.35,3.5, "Look for the blue door sign next to the games. The reader is on the door frame."],
  ["study-a", "Study A", -7.35,9.87, "At the south end of the glass wall, beside the café."],
  ["class", "Classroom", 9.75,-4.95, "Beyond the short wall with the clock. A display stands by the winter windows."],
  ["puzzle", "Jigsaw", -2.14,.1, "On the first long, high table south of the counter, surrounded by red chairs."],
  ["lounge", "Lounge", READING.x,READING.z, "Two blue sofas with low bookshelves, between the high tables and the patterned booths."],
  ["windows", "Windows", 11.80,3.18, "Follow the aisle between the booths and the window chairs."],
  ["lunch", "Low shelves", -1.92,10.96, "Three short bookcases form the entrance to the café."],
  ["caf", "Half Caf", -4.55,13.97, "Past the low shelves, at the double doors to the corridor."],
];
const recording = ["booth","Booth",-7.35,7.05,"Use the opening in the print lab, beside the light box."];
const compass = ["north","northeast","east","southeast","south","southwest","west","northwest"];
const bearing = a => compass[((Math.round(a*4/Math.PI)%8)+8)%8];
const num = n => Number(n.toFixed(2));
const translate = (x,z) => "translate("+num(x)+" "+num(z)+")";
const near = (a,b,x,z) => Math.hypot(a-x,b-z);

export function guide(s) {
  const sites = s.proof.booth ? [...rooms,recording] : rooms;
  const { x, z, yaw } = s.player;
  const facing = bearing(yaw);
  const closest = sites.reduce((prev,site)=> near(x,z,site[2],site[3]) < near(x,z,prev[2],prev[3]) ? site : prev);
  const map = mapFootprint(s.aisle);
  const tiles = map.boxes.map(b => {
    const {x0,x1,z0,z1} = b;
    return '<rect x="'+num(x0)+'" y="'+num(z0)+'" width="'+num(x1-x0)+'" height="'+num(z1-z0)+'" rx=".045"/>';
  }).join("");
  const seats = map.seats.map(c => '<circle cx="'+num(c.x)+'" cy="'+num(c.z)+'" r="'+c.r+'"/>').join("");
  const tags = sites.map(([id,name,a,b]) => {
    const width = Math.max(2.75,name.length*.395+.46);
    return '<g class="map-spot" data-place="'+id+'" transform="'+translate(a,b)+'"><rect x="'+(-width/2)+'" y="-.61" width="'+width+'" height="1.22" rx=".16"/><text y=".25">'+name+'</text></g>';
  }).join("");
  const where = "Near " + closest[1] + ", facing " + facing + ".";
  const html =
    '<div class="plan">' +
    '<svg viewBox="-10 -10 25.3 27" role="img" aria-label="Visitor map. '+where+' North is up.">' +
    '<defs><pattern id="squares" width="1" height="1" patternUnits="userSpaceOnUse">' +
    '<path d="M0 1V0H1" fill="none" stroke="#a1adac" stroke-width=".023"/></pattern>' +
    '<clipPath id="library"><path d="M-8.96 -9H14.29V9.71H11.95V11.15H1.61V16.15H-8.96Z"/></clipPath></defs>' +
    '<path fill="#fdfbf1" stroke="#334b53" stroke-width=".14" d="M-8.96 -9H14.29V9.71H11.95V11.15H1.61V16.15H-8.96Z"/>' +
    '<g clip-path="url(#library)"><rect x="-9" y="-9" width="24" height="26" fill="url(#squares)"/>' +
    '<g fill="#bac9c8">'+tiles+'</g><g fill="#9ab2b3">'+seats+'</g>' +
    '<path d="M-5.73 -9V-2.37M-5.73 -1.47V-1.1M-5.73 -.2V4.28M-5.73 5.18V8.95M-5.73 9.85V11.15M5.04 -9V-3.41" fill="none" stroke="#334b53" stroke-width=".15"/>' +
    (s.proof.booth ? '<path d="M-8.95 5.39H-8.44 M-7.35 5.39H-5.8" stroke="#33535b" stroke-width=".15"/>' :
      '<rect x="-8.87" y="5.35" width="3.05" height="3.35" fill="#9ab2b3"/>') +
    '<g stroke="#439bb0" stroke-width=".17"><path d="M9.65 -8.95H13.15M14.23 -.95V1.2M14.23 1.6V3.75M14.23 4.15V6.3"/></g></g>' +
    tags +
    '<g class="map-you" transform="'+translate(x,z)+'"><g transform="rotate('+num(yaw*180/Math.PI)+')">' +
    '<path d="M0 -.95L-.56 .48L0 .24L.56 .48Z" fill="#ca4729" stroke="#fff" stroke-width=".115" stroke-linejoin="round"/></g></g>' +
    '<g transform="translate(12.7 13.47)"><path d="M-.35 0L0 -1L.35 0L0 -.2Z" fill="#244455"/><text y=".59">N</text></g>' +
    '<path d="M5 14.65V14.92H10V14.65" fill="none" stroke="#244455" stroke-width=".08"/><text x="7.5" y="14.5">5 m</text></svg></div>' +
    '<p class="you">'+where+'</p>' +
    '<label for="place">Locate</label> <select id="place">'+sites.map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join("")+
    '</select><p class="directions" aria-live="polite"></p>';
  function bind(article) {
    const select = article.querySelector("#place");
    function point(id) {
      const [,name,a,b,info] = sites.find(site=>site[0]===id);
      select.value = id;
      for (const spot of article.querySelectorAll("[data-place]")) spot.classList.toggle("marked",spot.dataset.place===id);
      const d = Math.round(near(x,z,a,b));
      article.querySelector(".directions").textContent = name + (d<2 ? " is close by. " :
        " is about " + d + " m " + bearing(Math.atan2(a-x,z-b)) + " of here. ") + info;
    }
    for (const spot of article.querySelectorAll("[data-place]")) spot.onclick = () => point(spot.dataset.place);
    select.onchange = () => point(select.value);
    point("counter");
  }
  return {html,bind};
}
