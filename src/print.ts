// All the artwork is drawn locally. Only the alpha channel stores the print.
export type Print = 'question' | 'back' | 'note' | 'blank';
export const width = 500;
export const height = 390;
export const scale = 2;
export const stride = width * scale;

export function createCanvas(w: number, h: number) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  return el;
}

function engraving(c: CanvasRenderingContext2D) {
  c.lineWidth = 3;
  for (const d of [10, 17, 26]) {
    c.strokeRect(d, d, width - d * 2, height - d * 2);
  }
  c.translate(250, 195);
  // Two mirrored fans of engraved leaves flank a guilloché rosette.
  for (let half = 0; half < 2; half++) {
    c.rotate(Math.PI);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(1, side);
      c.beginPath();
      c.moveTo(12, 127);
      c.bezierCurveTo(122, 49, 222, 145, 161, 151);
      c.bezierCurveTo(114, 151, 159, 74, 207, 37);
      c.stroke();
      for (let i = 0; i < 8; i++) {
        const x = 42 + i * 23,
          y = 143 - 35 * Math.sin(i * 0.75);
        c.save();
        c.translate(x, y);
        c.rotate(i * 0.49);
        c.beginPath();
        c.ellipse(0, 0, 17, 6, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
      for (let i = 0; i < 13; i++) {
        c.beginPath();
        c.arc(124 + 80 * Math.cos(i * 0.19), 70 * Math.sin(i * 0.19), 6, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
    c.beginPath();
    c.arc(134, 0, 51, 0, Math.PI * 2);
    c.lineWidth = 7;
    c.stroke();
    c.beginPath();
    c.arc(134, 0, 37, 0, Math.PI * 2);
    c.lineWidth = 3;
    c.stroke();
    c.beginPath();
    c.moveTo(172, 0);
    c.bezierCurveTo(141, -18, 111, -44, 111, -19);
    c.bezierCurveTo(111, 0, 133, 0, 135, 0);
    c.bezierCurveTo(105, 2, 98, 47, 142, 21);
    c.closePath();
    c.fill();
  }
  for (let i = 0; i < 16; i++) {
    c.rotate(Math.PI / 8);
    c.beginPath();
    c.ellipse(0, 44, 18, 44, 0, 0, Math.PI * 2);
    c.stroke();
  }
  c.lineWidth = 12;
  c.beginPath();
  c.arc(0, 0, 92, 0, Math.PI * 2);
  c.stroke();
}

export function makePrint(kind: Print, lines: string[]) {
  const c = createCanvas(stride, height * scale).getContext('2d')!;
  c.scale(scale, scale);
  c.fillStyle = '#000';
  c.strokeStyle = '#000';
  if (kind === 'back') engraving(c);
  if (kind === 'question' || kind === 'note') {
    c.font = '700 32px Montserrat, sans-serif';
    c.textAlign = 'center';
    const sizes = [276, 320, 267];
    lines.forEach((s, i) => {
      c.save();
      c.translate(250, 177 + i * 32);
      const w = c.measureText(s).width;
      c.scale(Math.min(1.18, sizes[i] / Math.max(1, w)), 1);
      c.fillText(s, 0, 0);
      // Compensate for ink gain after the face is brought into focus.
      c.globalCompositeOperation = 'destination-out';
      c.lineWidth = 0.57;
      c.strokeText(s, 0, 0);
      c.restore();
    });
    for (let i = 0; i < 2; i++) {
      c.save();
      c.translate(250, 195);
      c.rotate(i * Math.PI);
      c.translate(218, -195);
      c.rotate(Math.PI / 2);
      c.globalAlpha = 0.32;
      c.font = '700 7px Montserrat, sans-serif';
      c.fillText('IDOL', 41, 2);
      c.beginPath();
      c.moveTo(25, 0);
      c.lineTo(30, -5);
      c.lineTo(30, 5);
      c.fill();
      c.restore();
    }
  }
  const pixels = c.getImageData(0, 0, stride, height * scale).data;
  const ink = new Uint8Array(pixels.length / 4);
  for (let i = 0; i < ink.length; i++) ink[i] = pixels[4 * i + 3];
  return ink;
}
