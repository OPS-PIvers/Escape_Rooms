const { chromium } = require("playwright");
(async () => {
  let browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  try {
    for (let width of [960, 390]) {
      let p = await browser.newPage({
        viewport: { width, height: width === 960 ? 600 : 844 },
        reducedMotion: "reduce",
      });
      p.on("pageerror", console.error);
      p.setDefaultTimeout(12000);
      await p.goto("http://127.0.0.1:3000/archive.html");
      await p.locator("canvas").waitFor();
      for (let name of [
        "Letter",
        "Continue",
        "Voyage logs",
        "Lisbon · 1914",
        "Malta · 1917",
        "Dover · 1922",
        "Continue",
        "Turn left",
        "Records",
        "4",
        "7",
        "2",
        "Continue",
        "Turn right",
        "Turn right",
        "Safe",
        "5",
        "2",
        "9",
        "Continue",
        "Turn right",
        "Door",
        "Unlock and leave",
        "Play again",
      ]) {
        if (name === "Turn left") await p.reload();
        await p.getByRole("button", { name, exact: true }).click();
      }
      await p.getByText("Journal 0/4").waitFor();
      console.log(width, "won");
    }
  } finally {
    await browser.close();
  }
})();
