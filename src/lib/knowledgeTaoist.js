// Approved light-theme illustration; page mounting controls when it loads.
export function createKnowledgeTaoist(canvas, images, drawScenery = () => {}) {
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
    target.width = width; target.height = height;
    return target;
  }

  function imagePixels(image) {
    const target = offscreen(image.width, image.height);
    const ctx = target.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);
    return ctx.getImageData(0, 0, image.width, image.height);
  }

  function bounds(pixels, region = { x: 0, y: 0, width: pixels.width, height: pixels.height }) {
    let left = pixels.width, top = pixels.height, right = -1, bottom = -1;
    for (let y = Math.floor(region.y); y < Math.floor(region.y + region.height); y++) {
      for (let x = Math.floor(region.x); x < Math.floor(region.x + region.width); x++) {
        if (pixels.data[(y * pixels.width + x) * 4 + 3] > 100) {
          left = Math.min(left, x); top = Math.min(top, y);
          right = Math.max(right, x); bottom = Math.max(bottom, y);
        }
      }
    }
    if (right < left) throw new Error('素材中有空白图格。');
    return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
  }

  function prepareActor(image) {
    const crop = bounds(imagePixels(image));
    const width = 96, height = Math.round(width * crop.height / crop.width);
    const target = offscreen(width, height);
    const ctx = target.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
    const original = ctx.getImageData(0, 0, width, height);
    const frame = ctx.createImageData(width, height);
    const field = new Float32Array(width * height);
    const hx = width * .380, hy = height * .627;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const radius = Math.hypot((x - hx) / 11, (y - hy) / 16);
        field[y * width + x] = radius < 1 ? (1 - radius * radius) ** 2 : 0;
      }
    }
    return { target, ctx, original, frame, width, height, field };
  }

  function actorPose(time) {
    const height = 256 + Math.round(Math.sin(time * TAU / 4.8));
    const width = height * assets.actor.width / assets.actor.height;
    const x = Math.round(300 - width / 2), y = 299 - height;
    return { x, y, width: Math.round(width), height,
      gripX: x + Math.round(width * .817), gripY: y + Math.round(height * .713) };
  }

  function drawActor(time, pose) {
    const { width, height, original, frame, field, target, ctx } = assets.actor;
    const wave = Math.sin(time * TAU / 3.8);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const pixel = y * width + x;
        const sx = Math.round(x - .6 * wave * field[pixel]);
        const sy = Math.round(y - 1.7 * wave * field[pixel]);
        const source = (sy * width + sx) * 4, dest = pixel * 4;
        if (sx < 0 || sx >= width || sy < 0 || sy >= height) {
          frame.data[dest + 3] = 0;
        } else {
          for (let channel = 0; channel < 4; channel++) frame.data[dest + channel] = original.data[source + channel];
        }
      }
    }
    ctx.putImageData(frame, 0, 0);
    context.drawImage(target, pose.x, pose.y, pose.width, pose.height);
  }

  function drawSword(time, pose) {
    const crop = assets.swordBounds;
    const height = 122, width = height * crop.width / crop.height;
    context.save();
    context.translate(pose.gripX, pose.gripY);
    context.rotate(.36 + Math.sin(time * TAU / 5.6) * .022);
    // The original palm is drawn over this fixed grip point.
    context.drawImage(assets.sword, crop.x, crop.y, crop.width, crop.height,
      -width * .5, -height * .864, width, height);
    context.restore();
  }

  const paperPositions = [
    // Fixed x/y, height, vertical amplitude, period and phase.
    [220, 75, 34, 10, 3.2, 0], [387, 72, 34, 9, 4.1, .8],
    [171, 138, 36, 12, 3.8, 1.6], [428, 151, 35, 11, 4.6, 2.4],
    [184, 222, 37, 10, 4.3, 3.2], [423, 238, 35, 12, 3.5, 4.0],
    [222, 288, 33, 9, 4.8, 4.8], [376, 291, 33, 8, 3.9, 5.6],
  ];

  function paperPose(index, time) {
    const [x, y, height, amplitude, period, phase] = paperPositions[index];
    const wave = Math.sin(time * TAU / period + phase);
    return {
      x,
      y: Math.round(y + wave * amplitude),
      height: Math.round(height * 1.2),
      opacity: .90 + .10 * (1 + wave) / 2,
    };
  }

  function drawPapers(time) {
    for (let index = 0; index < 8; index++) {
      const pose = paperPose(index, time);
      const crop = assets.paperBounds[index];
      const width = pose.height * crop.width / crop.height;
      context.save();
      context.translate(Math.round(pose.x), Math.round(pose.y));
      context.globalAlpha = pose.opacity;
      context.drawImage(assets.papers, crop.x, crop.y, crop.width, crop.height,
        -width / 2, -pose.height / 2, width, pose.height);
      context.restore();
    }
  }

  function draw(time) {
    if (!assets) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.save();
    context.translate(canvas.width / 2, canvas.height / 2);
    context.scale(.9, .9);
    context.translate(-canvas.width / 2, -canvas.height / 2);
    drawScenery(context, time);
    context.imageSmoothingEnabled = false;
    context.fillStyle = '#65785b22';
    context.fillRect(271, 301, 58, 3);
    context.fillRect(281, 304, 38, 2);
    // Upright papers hover in place, leaving the face, hand seal and sword clear.
    drawPapers(time);
    const pose = actorPose(time);
    drawSword(time, pose);
    drawActor(time, pose);
    context.restore();
  }


  const paperPixels = imagePixels(images.papers);
  const paperBounds = Array.from({ length: 8 }, (_, index) => bounds(paperPixels, {
    x: (index % 4) * images.papers.width / 4,
    y: Math.floor(index / 4) * images.papers.height / 2,
    width: images.papers.width / 4, height: images.papers.height / 2,
  }));
  assets = {
    actor: prepareActor(images.taoist),
    sword: images.sword,
    swordBounds: bounds(imagePixels(images.sword)),
    papers: images.papers,
    paperBounds,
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
