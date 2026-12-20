// Inspect the title, pace picker and illustrated controls on both input
// paths. The inherited single-line title and 3-column guide used to
// crop the name of the mission and hide all three captions on phones.
const {chromium} = require("playwright");
const assert = require("node:assert/strict");
const base = process.argv[2] || "http://127.0.0.1:8081/";

(async () => {
  const browser = await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH, args:["--enable-unsafe-swiftshader"],
  });
  try {
    for (const hasTouch of [true,false]) {
      const page = await browser.newPage({hasTouch, reducedMotion:"reduce"});
      const errors = [];
      page.on("pageerror",e=>errors.push(e.message));
      page.setDefaultTimeout(90000);
      await page.goto(base+"media.html");
      await page.waitForSelector("#pace button");
      await page.evaluate(()=>document.fonts.ready);
      const snap = suffix => process.env.MEDIA_SNAPSHOTS ?
        page.screenshot({path:process.env.MEDIA_SNAPSHOTS+"/menu-"+suffix+".png"}) : Promise.resolve();
      for (const [width,height] of [[320,520],[360,740],[412,915],[568,320],[703,532],[768,1024],[1366,768]]) {
        await page.setViewportSize({width,height});
        const label = (hasTouch?"touch-":"keys-")+width;
        const menu = await page.evaluate(()=>{
          const welcome=document.querySelector("#welcome");
          return {
            fit:welcome.scrollWidth<=innerWidth && welcome.scrollHeight<=innerHeight,
            visible:[...document.querySelectorAll("#name span,.start-actions button,#pace button")].every(el=>{
              const b=el.getBoundingClientRect();
              return b.left>=0 && b.right<=innerWidth && b.top>=0 && b.bottom<=innerHeight && el.scrollWidth<=el.clientWidth+1;
            }),
          };
        });
        assert.deepEqual(menu,{fit:true,visible:true},label);
        if (hasTouch && [320,360,568,1366].includes(width)) await snap(width);
        await page.getByRole("button",{name:"How to play",exact:true}).focus();
        await page.keyboard.press("Enter");
        await page.waitForSelector("#brief:not([hidden])");
        assert(await page.locator("#brief").evaluate(el=>el.scrollWidth<=el.clientWidth),label+" horizontal guide overflow");
        const controls = page.locator("#brief .rigs."+(hasTouch?"touch":"mouse")+" .rig figcaption");
        assert.equal(await controls.count(),3);
        assert(await controls.evaluateAll(items=>items.every(item=>{
          const a=item.getBoundingClientRect(), b=item.parentElement.getBoundingClientRect();
          return a.width>0 && a.left>=b.left-1 && a.right<=b.right+1;
        })),label+" control captions");
        if (width===360) await snap(label);
        await page.keyboard.press("Tab");
        assert(await page.evaluate(()=>document.activeElement.closest("#brief")!==null));
        await page.keyboard.press("Escape");
        assert.equal(await page.evaluate(()=>document.activeElement.id),"guide");
      }
      await page.getByRole("button",{name:"No bell",exact:true}).click();
      assert.equal(await page.locator("#pace [aria-pressed=true]").textContent(),"No bell");
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(hasTouch?"Touch":"Keyboard","title and guide fit at seven sizes. Focus returns to How to play.");
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e); process.exitCode=1;});
