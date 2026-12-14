// Two softer folds for browsers without WebGL 2.
const layout = { phase: .8, height: .62, slope: -.28 };
const layers = [
  { color: "150,182,218", phase: 0, speed: .95, offset: 0, strength: .072 },
  { color: "180,198,224", phase: 2.7, speed: -.66, offset: -.16, strength: .047 },
];

function paintLayer(ctx, layer, seconds) {
  const t = seconds * layer.speed + layout.phase + layer.phase;
  const highlight = .5 + .36 * Math.sin(t * .62);
  const ink = ctx.createLinearGradient(0, 0, 1, 0);
  ink.addColorStop(0, 'rgba(' + layer.color + ',.36)');
  ink.addColorStop(highlight, 'rgba(' + layer.color + ',1)');
  ink.addColorStop(1, 'rgba(' + layer.color + ',.45)');
  ctx.fillStyle = ink;

  const ridge = [];
  for (let i = 0; i <= 48; i++) {
    const x = i / 48;
    const angle = x * 6.1 - t;
    const y = layout.height + layer.offset + layout.slope * (x - .5)
      + .15 * Math.sin(angle) + .045 * Math.sin(x * 10.3 + t * .53);
    const width = .12 + .15 * (.5 + .5 * Math.cos(angle + t * .35));
    ridge.push({ x, y, width });
  }

  // Overlapping translucent contours give the bend a soft upper edge and a narrow crest.
  for (let i = 16; i > 0; i--) {
    const spread = (i / 16) ** 1.65;
    ctx.globalAlpha = layer.strength * (1 - i / 30);
    ctx.beginPath();
    ctx.moveTo(0, ridge[0].y - spread * ridge[0].width);
    for (const p of ridge) ctx.lineTo(p.x, p.y - spread * p.width);
    for (let j = ridge.length - 1; j >= 0; j--) {
      const p = ridge[j];
      ctx.lineTo(p.x, p.y + spread * p.width * .55);
    }
    ctx.closePath();
    ctx.fill();
  }
}

export function createLightCurrent(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  return seconds => {
    ctx.setTransform(canvas.width, 0, 0, canvas.height, 0, 0);
    ctx.clearRect(0, 0, 1, 1);
    for (const layer of layers) paintLayer(ctx, layer, seconds);
  };
}
