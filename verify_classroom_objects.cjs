// Inspect the cup using the keyboard, match a property slip, restore the
// ticket and examine the physical box on the floor under the hatch.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.argv[2] || "http://127.0.0.1:8081/";
(async () => {
  const { loan } = await import("./assets/js/lesson/ledger.js");
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const errors = [];
    const p = await browser.newPage({ viewport: { width: 960,height: 660 }, reducedMotion:"reduce" });
    p.on("pageerror", e => errors.push(String(e)));
    p.on("console", m => { if(m.type()==="error") errors.push(m.text()); });
    const choose = name => p.getByRole("button",{name,exact:true}).click();
    const shot = async name => {
      if (process.env.SHOTS) await p.screenshot({path:process.env.SHOTS+name+".jpg"});
    };
    const use = key => p.evaluate(k => lesson.interact(k, {}, { torch:true }),key);
    await p.goto(base+"lesson.html");
    await p.waitForFunction(()=>window.lesson,null,{ timeout:120000 });
    await p.click("#enter");
    await choose("Begin");
    const { seed,desk } = await p.evaluate(()=>({seed:lesson.case().seed,desk:lesson.case().deskOf(1)}));
    const file=loan({seed});
    await use("records");
    await choose("MCMXLVII");
    await choose("Turn the cup over");
    await shot("cup");
    await p.focus(".specimen canvas");
    for(let i=0;i<6;i++)await p.keyboard.press("ArrowUp");
    assert((await p.locator("dialog output").textContent()).includes(file.code));
    await choose("See underside");
    await shot("stamp");
    await choose("Put down");
    await p.click("#close");
    await use("drawer-9");
    await choose("Check the property slips");
    await choose(file.cards.find(c=>!c.match).label);
    assert(!(await p.evaluate(()=>lesson.state().seen.includes("voucher"))));
    await choose(file.cards.find(c=>c.match).label);
    await choose("Keep the ticket");
    await use("lid-"+desk);
    await use("lid-"+desk);
    await choose("Leave the trophy on Walter’s desk");
    assert(!(await p.evaluate(k=>lesson.state().lids.includes(k),desk)));
    await p.evaluate(()=>{
      Object.assign(lesson.state(),{bricksOut:true,capsuleDown:true,hatchOpen:true});
      lesson.room.teleport(3.02,-.52,0,2.98,-.84);
    });
    await p.waitForTimeout(1800);
    await shot("tin");
    await p.keyboard.press("e");
    await p.locator("#title").filter({hasText:"time capsule"}).waitFor({timeout:9000});
    await choose("Send Walter his library ticket");
    await p.click("#close");
    await p.waitForTimeout(1500);
    await shot("open");
    await use("capsule");
    await choose("Wait for first light");
    await choose("Wait for first light");
    assert.equal(await p.evaluate(()=>lesson.state().over),"library");
    assert.deepEqual(errors,[]);
    console.log("Inspection, property file, ticket, capsule and library ending passed");
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
