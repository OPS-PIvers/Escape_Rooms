# Escape_Rooms
## Night Shift

Serve the repository with `python3 -m http.server 3000` and visit
http://localhost:3000/archive.html in a WebGL browser. Turn with arrows or
swipes, select diamonds to investigate, and open the journal with J.
Progress saves in local storage. Use Journal → Restart to clear it.
The original office and builder remain available from the menu.

With Playwright installed and Chromium at /usr/bin/chromium, run
`node verify_archive.cjs` against that server for the desktop and mobile walkthrough.
The mission bundles Three.js r160 under its MIT license in assets/vendor.

### Investigating the office

Select objects directly or use the diamond markers. Turn on sound for rainfall
and dial feedback. To read a torn file, drag across the paper or use
**Shade a strip** repeatedly. The safe dial starts at twelve. Use **Forward**
and **Back** to move one position at a time and **Set** to record each stop.
