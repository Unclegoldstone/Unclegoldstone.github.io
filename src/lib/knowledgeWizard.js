// Approved knowledge-home artwork. Kept separate from page and theme logic.
export function createKnowledgeWizard(canvas, images, drawScenery = () => {}) {
  const context = canvas.getContext('2d');
  const TAU = Math.PI * 2;
  let assets;
  let running = false;
  let disposed = false;
  let request = 0;
  let elapsed = 0;
  let lastTime = null;
  let lastDraw = -Infinity;

  function offscreen(width, height) {
    const target = document.createElement('canvas');
    target.width = width;
    target.height = height;
    return target;
  }

  function bounds(image) {
    const target = offscreen(image.width, image.height);
    const ctx = target.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);
    const { data } = ctx.getImageData(0, 0, image.width, image.height);
    let left = image.width, top = image.height, right = 0, bottom = 0;
    for (let y = 0; y < image.height; y++) {
      for (let x = 0; x < image.width; x++) {
        if (data[(y * image.width + x) * 4 + 3] > 100) {
          left = Math.min(left, x); top = Math.min(top, y);
          right = Math.max(right, x); bottom = Math.max(bottom, y);
        }
      }
    }
    return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
  }

  // Small inverse deformation moves the two existing hands, without adding limbs.
  function prepareWizard(image) {
    const crop = bounds(image);
    const width = 96;
    const height = Math.round(width * crop.height / crop.width);
    const target = offscreen(width, height);
    const ctx = target.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
    const original = ctx.getImageData(0, 0, width, height);
    const frame = ctx.createImageData(width, height);
    const field = new Float32Array(width * height * 2);
    const handCenters = [
      [.3583815029, .7180114099],
      [.6618497110, .7180114099],
    ].map(([u, v]) => [u * width, v * height]);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        handCenters.forEach(([hx, hy], side) => {
          const radius = Math.hypot((x - hx) / 11.5, (y - hy) / 12);
          field[(y * width + x) * 2 + side] = radius < 1 ? (1 - radius * radius) ** 2 : 0;
        });
      }
    }
    return { target, ctx, original, frame, width, height, field };
  }

  function drawWizard(time, breath) {
    const sprite = assets.sprite;
    const { width, height, original, frame, field } = sprite;
    const leftWave = Math.sin(time * TAU / 3.2);
    const rightWave = Math.sin(time * TAU / 3.2 + Math.PI * .8);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const pixel = y * width + x;
        const left = field[pixel * 2], right = field[pixel * 2 + 1];
        const shiftY = 2.3 * (left * leftWave + right * rightWave);
        const shiftX = 1.35 * (left * Math.cos(time * TAU / 3.2) - right * Math.cos(time * TAU / 3.2 + Math.PI * .8));
        const sx = Math.round(x - shiftX), sy = Math.round(y - shiftY);
        const source = (sy * width + sx) * 4;
        const dest = pixel * 4;
        if (sx < 0 || sx >= width || sy < 0 || sy >= height) {
          frame.data[dest + 3] = 0;
        } else {
          frame.data[dest] = original.data[source];
          frame.data[dest + 1] = original.data[source + 1];
          frame.data[dest + 2] = original.data[source + 2];
          frame.data[dest + 3] = original.data[source + 3];
        }
      }
    }
    sprite.ctx.putImageData(frame, 0, 0);
    const drawHeight = 256 + breath;
    const drawWidth = drawHeight * width / height;
    context.drawImage(sprite.target, Math.round(300 - drawWidth / 2), 299 - drawHeight, Math.round(drawWidth), Math.round(drawHeight));
  }

  const runePositions = [
    // x, y, size, phase, period (seconds), vertical amplitude (canvas pixels).
    [220, 51, 28, 0, 3.1, 15], [379, 51, 28, .55, 3.6, 15],
    [424, 99, 30, 1.1, 4.2, 18], [446, 154, 28, 1.65, 3.3, 16],
    [425, 210, 30, 2.2, 3.9, 17], [400, 268, 29, 2.75, 2.8, 15],
    [370, 295, 26, 3.3, 4.4, 14], [228, 295, 26, 3.85, 3.5, 14],
    [198, 266, 30, 4.4, 3.8, 16], [173, 210, 29, 4.95, 3.0, 18],
    [153, 151, 28, 5.5, 4.1, 16], [179, 97, 30, 6.05, 3.2, 17],
  ];

  function runeState([x, y, size, phase, period, amplitude], time) {
    const cycle = time * TAU / period + phase;
    return {
      x: Math.round(x - size / 2 + Math.cos(cycle / 2 + phase) * 2),
      y: Math.round(y - size / 2 + Math.sin(cycle) * amplitude),
      size,
      opacity: .8 + .15 * (1 + Math.sin(cycle)) / 2,
    };
  }

  function drawRunes(time) {
    const columns = 4, rows = 3;
    const cellWidth = assets.runes.width / columns;
    const cellHeight = assets.runes.height / rows;
    runePositions.forEach((rune, index) => {
      const { x, y, size, opacity } = runeState(rune, time);
      context.globalAlpha = opacity;
      const col = index % columns, row = Math.floor(index / columns);
      context.drawImage(assets.runes, col * cellWidth, row * cellHeight, cellWidth, cellHeight,
        x, y, size, size);
    });
    context.globalAlpha = 1;
  }

  function draw(time) {
    if (!assets) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    drawScenery(context, time);
    context.imageSmoothingEnabled = false;
    context.fillStyle = '#00000033';
    context.fillRect(270, 301, 60, 3);
    context.fillRect(281, 304, 38, 2);
    drawRunes(time);
    const breath = Math.round(Math.sin(time * TAU / 4.8));
    drawWizard(time, breath);
    const orbY = 226 + Math.round(Math.sin(time * TAU / 3.2 + .3) * 1.5) - breath * .3;
    const pulse = (1 + Math.sin(time * TAU / 3.2)) / 2;
    context.save();
    context.globalAlpha = .13 + pulse * .1;
    context.fillStyle = '#9bc9ed';
    // Stepped halo preserves the pixel silhouette; no full-screen flashing.
    context.fillRect(282, orbY - 17, 36, 37);
    context.fillRect(278, orbY - 9, 44, 21);
    context.restore();
    const crop = assets.orbBounds;
    const orbWidth = 40;
    const orbHeight = Math.round(orbWidth * crop.height / crop.width);
    context.drawImage(assets.orb, crop.x, crop.y, crop.width, crop.height,
      300 - orbWidth / 2, Math.round(orbY - 21), orbWidth, orbHeight);
    // Two quiet glints move between the palms and the crystal.
    for (let index = 0; index < 2; index++) {
      const phase = time * TAU / 3.2 + index * Math.PI;
      const x = Math.round(300 + Math.cos(phase) * 27);
      const y = Math.round(orbY + Math.sin(phase) * 14);
      context.globalAlpha = .25 + .5 * (1 + Math.sin(phase)) / 2;
      context.fillStyle = index ? '#e5c782' : '#c5e4ee';
      context.fillRect(x, y, 2, 2);
    }
    context.globalAlpha = 1;
  }


  assets = {
    sprite: prepareWizard(images.wizard),
    orb: images.orb,
    orbBounds: bounds(images.orb),
    runes: images.runes,
  };
  draw(0);

  function frame(timestamp) {
    if (!running || disposed) return;
    if (lastTime !== null) elapsed += Math.min((timestamp - lastTime) / 1000, .1);
    lastTime = timestamp;
    if (timestamp - lastDraw >= 1000 / 24) {
      draw(elapsed);
      lastDraw = timestamp;
    }
    request = requestAnimationFrame(frame);
  }

  function setRunning(value) {
    if (disposed || running === value) return;
    running = value;
    lastTime = null;
    if (running) request = requestAnimationFrame(frame);
    else { cancelAnimationFrame(request); request = 0; }
  }

  function dispose() {
    setRunning(false);
    disposed = true;
    assets = null;
  }

  return { setRunning, dispose };
}
