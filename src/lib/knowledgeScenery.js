const TAU = Math.PI * 2;

function atlasBounds(image, columns = 2) {
  const buffer = document.createElement('canvas');
  buffer.width = image.width; buffer.height = image.height;
  const ctx = buffer.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, image.width, image.height);
  return Array.from({ length: columns }, (_, index) => {
    const start = Math.floor(index * image.width / columns), end = Math.floor((index + 1) * image.width / columns);
    let left = end, right = start, top = image.height, bottom = 0;
    for (let y = 0; y < image.height; y++) for (let x = start; x < end; x++) {
      if (data[(y * image.width + x) * 4 + 3] > 100) {
        left = Math.min(left, x); right = Math.max(right, x);
        top = Math.min(top, y); bottom = Math.max(bottom, y);
      }
    }
    return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
  });
}

function pixelLine(ctx, x0, y0, x1, y1, size = 2) {
  const steps = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / size);
  for (let step = 0; step <= steps; step++) {
    const t = steps ? step / steps : 0;
    ctx.fillRect(Math.round((x0 + (x1 - x0) * t) / size) * size,
      Math.round((y0 + (y1 - y0) * t) / size) * size, size, size);
  }
}

function ground(ctx, light) {
  ctx.save();
  ctx.globalAlpha = light ? .26 : .29;
  ctx.fillStyle = light ? '#9c895f' : '#7686a9';
  for (const [rx, ry] of [[118, 19], [85, 13]]) {
    for (let angle = 0; angle < TAU; angle += .035) {
      ctx.fillRect(Math.round((300 + Math.cos(angle) * rx) / 2) * 2,
        Math.round((298 + Math.sin(angle) * ry) / 2) * 2, 2, 2);
    }
  }
  for (let index = 0; index < 8; index++) {
    const a = index * TAU / 8;
    pixelLine(ctx, 300 + Math.cos(a) * 92, 298 + Math.sin(a) * 14,
      300 + Math.cos(a) * 112, 298 + Math.sin(a) * 18);
  }
  ctx.globalAlpha = .65;
  const stones = [[38, 303, 20, 7], [148, 306, 17, 6], [445, 307, 20, 7], [552, 302, 16, 7]];
  for (const [x, y, w, h] of stones) {
    ctx.fillStyle = light ? '#b8c0ae' : '#30413b';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = light ? '#d6daca' : '#43544a';
    ctx.fillRect(x + 2, y, w - 4, 2);
  }
  ctx.restore();
}

function prop(ctx, image, crop, x, floor, dimension, byHeight = false) {
  const width = byHeight ? dimension * crop.width / crop.height : dimension;
  const height = byHeight ? dimension : dimension * crop.height / crop.width;
  const rect = { x, y: floor - height, width, height };
  ctx.drawImage(image, crop.x, crop.y, crop.width, crop.height, x, rect.y, width, height);
  return rect;
}

function candleFlame(ctx, x, y, time, phase) {
  x = Math.round(x / 2) * 2; y = Math.round(y / 2) * 2;
  const sway = Math.round(Math.sin(time * 5 + phase));
  const height = 9 + Math.round(Math.sin(time * 7.1 + phase));
  ctx.save();
  ctx.globalAlpha = .10 + (1 + Math.sin(time * 5 + phase)) * .025;
  ctx.fillStyle = '#e9bd6a';
  ctx.fillRect(x - 9, y - 13, 18, 17);
  ctx.globalAlpha = .94;
  ctx.fillStyle = '#d68d47';
  ctx.fillRect(x - 3, y - 5, 6, 5);
  ctx.fillStyle = '#e9bd6a';
  ctx.fillRect(x - 2 + sway, y - height, 4, height - 2);
  ctx.fillStyle = '#fff0b9';
  ctx.fillRect(x - 1, y - 5, 2, 4);
  ctx.restore();
}

function incenseSmoke(ctx, x, y, time, phase) {
  ctx.save();
  ctx.fillStyle = '#88947f';
  for (let index = 0; index < 12; index++) {
    const rise = (index * 2 + time * 4 + phase * 9) % 25;
    const bend = Math.sin(rise * .23 - time * .9 + phase) * 3;
    ctx.globalAlpha = (1 - rise / 25) * .30;
    ctx.fillRect(Math.round(x + bend), Math.round(y - rise - 2), 2, 3);
  }
  ctx.restore();
}

export function createKnowledgeScenery(image, light, ritualProps = {}) {
  const [left, right] = atlasBounds(image);
  const { mirror, banner, whisk, bell, broom, staff } = ritualProps;
  const crops = Object.fromEntries(Object.entries(ritualProps)
    .map(([name, sprite]) => [name, atlasBounds(sprite, 1)[0]]));
  return (ctx, time) => {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ground(ctx, light);
    ctx.globalAlpha = light ? .91 : .87;
    if (light) {
      // The pole sits behind the scrolls; all props stay outside the papers' path.
      prop(ctx, banner, crops.banner, 60, 248, 180, true);
      const scrolls = prop(ctx, image, left, 37, 297, 131);
      const mirrorHeight = 94;
      const mirrorWidth = mirrorHeight * crops.mirror.width / crops.mirror.height;
      const mirrorBottom = 205 + Math.round(Math.sin(time * TAU / 4.4) * 3);
      prop(ctx, mirror, crops.mirror, 518 - mirrorWidth / 2, mirrorBottom, mirrorHeight, true);
      prop(ctx, whisk, crops.whisk, 447, 293, 90);
      prop(ctx, bell, crops.bell, 547, 294, 43, true);
      incenseSmoke(ctx, scrolls.x + scrolls.width * .68, scrolls.y + 2, time, 0);
      incenseSmoke(ctx, scrolls.x + scrolls.width * .78, scrolls.y + 2, time, 1.7);
    } else {
      // Tall tools frame the scene behind the existing books and candles.
      prop(ctx, broom, crops.broom, 56, 218, 170, true);
      prop(ctx, staff, crops.staff, 507, 251, 208, true);
      prop(ctx, image, left, 34, 297, 128);
      const candles = prop(ctx, image, right, 476, 297, 146, true);
      candleFlame(ctx, candles.x + candles.width * .715, candles.y + 2, time, 0);
      candleFlame(ctx, candles.x + candles.width * .258, candles.y + candles.height * .282, time, 2.1);
    }
    ctx.restore();
  };
}

