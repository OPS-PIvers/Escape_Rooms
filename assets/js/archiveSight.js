// A physical survey board. Looking through the rings from the compass
// rose brings three cells and the side crosshairs into alignment.
import * as T from "../vendor/three.module.min.js";

// `at` and `yaw` place the board in the frame; defaults fit Night Shift's gallery.
export function rangeBoard(frame, at = [1.338, 1.7, 6.91], yaw = -Math.PI / 2) {
  const canvas = document.createElement("canvas");
  canvas.width = 1400;
  canvas.height = 960;
  const ctx = canvas.getContext("2d");
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const board = new T.Mesh(
    new T.PlaneGeometry(1.4, 0.96),
    new T.MeshBasicMaterial({ map }),
  );
  board.name = "sight";
  board.position.set(...at);
  board.rotation.y = yaw;
  frame.add(board);
  return (scale) => {
    const shade = ctx.createRadialGradient(690, -70, 40, 690, 425, 836);
    shade.addColorStop(0, "#345046");
    shade.addColorStop(0.85, "#142925");
    shade.addColorStop(1, "#111718");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 1400, 960);
    // Fine ruled lines and an engraved index on a green enamel plate.
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 116px Georgia, serif";
    for (let i = 0; i < 35; i++) {
      const x = 700 + 185 * ((i % 7) - 3);
      const y = 480 + 176 * (Math.floor(i / 7) - 2);
      ctx.fillStyle = "#f6dfa9";
      ctx.strokeStyle = "#ebc48074";
      ctx.lineWidth = 2.8;
      ctx.strokeRect(x - 92.5, y - 88, 185, 176);
      if (i === 14 || i === 20) {
        ctx.fillStyle = "#f2bd68";
        ctx.fillRect(x - 75, y - 8, 150, 16);
        ctx.fillRect(x - 8, y - 75, 16, 150);
        ctx.beginPath();
        ctx.arc(x, y, 48, 0, Math.PI * 2);
        ctx.strokeStyle = "#f2bd68";
        ctx.lineWidth = 6;
        ctx.stroke();
      } else {
        ctx.shadowColor = "#010c0b";
        ctx.shadowOffsetY = 5;
        ctx.fillText(scale[i], x, y + 6);
        ctx.shadowOffsetY = 0;
      }
    }
    for (let i = 0; i < 5; i++) {
      const shadow = ctx.createLinearGradient(
        20,
        95 + i * 176,
        20,
        110 + i * 176,
      );
      shadow.addColorStop(0, "#150d0724");
      shadow.addColorStop(1, "#00000000");
      ctx.fillStyle = shadow;
      ctx.fillRect(52, 95 + i * 176, 1295, 15);
    }
    map.needsUpdate = true;
  };
}
