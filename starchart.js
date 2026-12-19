'use strict';

// Painted once per visit to the campaign, outside the combat simulation.
const starChart = (() => {
  // Horizontal and vertical position in percent, apparent diameter, axial tilt.
  const positions = [
    [19, 18, 0.86, -22],
    [48, 12, 0.78, 15],
    [80, 20, 1, -12],
    [12, 48, 0.92, 18],
    [46, 46, 1.22, -14],
    [86, 49, 0.87, 28],
    [23, 78, 1, -23],
    [54, 81, 0.85, 16],
    [78, 76, 0.82, -28],
  ];
  // Sea, lowlands, highlands, atmosphere.
  const palettes = [
    [0x256890, 0xa0d6e6, 0xf1fcff, 0x87dcff],
    [0x443865, 0x9c7bb1, 0xffccaa, 0xffc2ad],
    [0x813933, 0xe78846, 0xffdd8c, 0xff9849],
    [0x04467b, 0x23c4bc, 0x9aca8a, 0x69d3ff],
    [0x08426e, 0x37a578, 0xe6db8b, 0x71e7f3],
    [0x2f2834, 0xa43b25, 0xffad49, 0xff7545],
    [0x1d467b, 0x508cc3, 0xc1ffed, 0x65e8ff],
    [0x5c2e64, 0xa35577, 0xe8b9b1, 0xeaacff],
    [0x54462e, 0xcb984b, 0xffefb6, 0xffd98f],
  ];
  const bitmaps = [];
  let sky, grain;
  function random(x) {
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }
  function noise(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y);
    let a = x - i,
      b = y - j;
    a *= a * (3 - 2 * a);
    b *= b * (3 - 2 * b);
    const k = (i + j * 193) & 65535;
    return (grain[k] * (1 - a) + grain[k + 1] * a) * (1 - b) + (grain[k + 193] * (1 - a) + grain[k + 194] * a) * b;
  }
  function cloud(x, y) {
    return (
      noise(x, y) * 0.48 +
      noise(x * 2.1, y * 2.1) * 0.26 +
      noise(x * 4.5, y * 4.5) * 0.15 +
      noise(x * 9, y * 9) * 0.075 +
      noise(x * 20, y * 20) * 0.035
    );
  }
  function firmament() {
    const w = 960,
      h = 720,
      c = surface(w, h),
      ctx = c.getContext('2d');
    const pixels = ctx.createImageData(w, h),
      data = pixels.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const u = x / w,
          v = y / h,
          p = (y * w + x) * 4;
        const drift = cloud(u * 4 + 49, v * 4);
        const mist = cloud(8 * u + drift, 7 * v + drift * 2);
        const d = v - 0.82 + u * 0.71 + (drift - 0.5) * 0.42;
        const dust = Math.max(0, 0.72 - Math.abs(d) * 2) * Math.pow(mist, 3);
        const star = random(p) * 4 - 1 + (drift - 0.5) * 10;
        data[p] = 6 + star + dust * (58 + 105 * u);
        data[p + 1] = 16 + star + dust * (208 - 120 * u);
        data[p + 2] = 28 + star + dust * (218 - 60 * u);
        data[p + 3] = 255;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    for (let i = 1; i < 3450; i++) {
      const x = random(i) * w,
        y = random(i + 4517) * h;
      const size = random(i + 7502) ** 7;
      ctx.fillStyle = i % 6 ? '#d4ebff' : '#ffe0a8';
      ctx.globalAlpha = 0.12 + 0.78 * random(i + 2294);
      ctx.fillRect(x, y, 0.62 + size, 0.62 + size);
      if (size > 0.94) {
        ctx.globalAlpha = 0.35;
        ctx.fillRect(x - 4, y, 9, 1);
        ctx.fillRect(x, y - 4, 1, 9);
      }
    }
    return c;
  }
  function planet(i) {
    const size = 180,
      c = surface(size, size),
      ctx = c.getContext('2d');
    const pixels = ctx.createImageData(size, size),
      data = pixels.data;
    const [oceans, land, rock, air] = palettes[i].map(color => [color >> 16, (color >> 8) & 255, color & 255]);
    const tilt = (positions[i][3] * Math.PI) / 180,
      axisX = Math.sin(tilt),
      axisY = Math.cos(tilt);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = (x + 0.5) / 90 - 1,
          v = (y + 0.5) / 90 - 1,
          r = u * u + v * v;
        if (r > 1) continue;
        const z = Math.sqrt(1 - r),
          p = (y * size + x) * 4;
        const lon = Math.atan2(u * axisY - v * axisX, z) + 12 * i;
        const lat = Math.asin(u * axisX + v * axisY);
        const sun = -u * 0.76 - v * 0.57 + z * 0.22,
          light = Math.max(0, sun);
        const terrain = cloud(lon * 3.6, lat * 3.6);
        const height = i === 1 || i === 8 ? cloud(lon, lat * 13 + terrain) : terrain;
        const vapor = Math.max(0, cloud(lon * 5 + terrain * 2, lat * 8) - 0.52) * 2.95;
        const coast = i === 4 ? 0.49 : i === 3 ? 0.61 : 0.52;
        const high = Math.min(1, Math.abs(height - coast) * 3);
        const base = height > coast ? land : oceans;
        const cities = sun < 0.06 && Math.abs(height - coast) < 0.031 && random(p + i) > 0.84;
        const glow = i === 5 && Math.abs(terrain - 0.51) < 0.017;
        for (let j = 0; j < 3; j++) {
          const surfaceColor = base[j] + ((height > coast ? rock[j] : base[j] * 0.45) - base[j]) * high;
          const cloudColor = surfaceColor + (255 - surfaceColor) * vapor * (i === 5 ? 0.21 : 0.8);
          const edge = (1 - z) ** 2 * (0.54 + light);
          const luminous = cities || glow ? (j === 0 ? 205 : j === 1 ? 119 : 44) : 0;
          data[p + j] = cloudColor * (0.13 + 0.99 * light) + air[j] * (edge + 0.12 * light) + luminous;
        }
        data[p + 3] = Math.min(255, (1 - r) * 15000);
      }
    }
    ctx.putImageData(pixels, 0, 0);
    return c;
  }
  function paint() {
    const bg = $('starfield');
    if (!bg) return;
    grain ??= Float32Array.from({ length: 65536 + 194 }, (_, i) => random(i + 21));
    sky ??= firmament();
    bg.getContext('2d').drawImage(sky, 0, 0);
    for (const canvas of screenEl.querySelectorAll('canvas[data-globe]')) {
      const i = +canvas.dataset.globe;
      bitmaps[i] ??= planet(i);
      canvas.getContext('2d').drawImage(bitmaps[i], 0, 0);
    }
  }
  return { positions, paint };
})();
