'use strict';

// Local portrait coordinates face +X. Pitch the finished head slightly up so
// the eyes and chin read from the battlefield camera, especially at small sizes.
function heroHead(r) {
  const { legend: id, parts, ellipsoid, tube, brass, sway } = r;
  const first = parts.length,
    sides = [-1, 1];
  const [skin, cheek, width, jaw, smile, arch] = [
    [0xffc287, 0xca8256, 1, 0.97, 0.35, 18.4],
    [0xf3b281, 0xc5754a, 1, 0.94, 0, 18.9],
    [0xe6a666, 0xb16b43, 1.08, 1.1, 1.1, 18.4],
    [0xffc698, 0xc98666, 0.95, 0.84, -0.25, 19.2],
    [0xf0af79, 0xbc7046, 0.91, 0.94, -0.15, 18.8],
    [0xffc895, 0xda875d, 0.98, 0.99, 0.8, 18.4],
    [0xd8925a, 0x9e5732, 1.08, 1.12, 1, 18.5],
    [0xffc7a1, 0xdd906e, 0.97, 0.84, 0.1, 19.2],
    [0xd99764, 0x9c5434, 1.02, 1.09, -0.4, 18.8],
  ][id];
  const ink = 0x211c22,
    hair = id === 2 || id === 8 ? 0x393336 : id === 5 ? 0x37272a : 0x251f26,
    sheen = id === 2 || id === 8 ? 0x746c65 : 0x554039,
    pearl = 0xffedc9,
    jade = 0x5fffe0,
    gold = 0xffca60;
  const dot = (x, y, z, a, b, c, color) => ellipsoid(x, y, z, a, b, c, color, 6, 4);
  const line = (a, b, radius, color, end = radius) => tube(a, b, radius, end, color, 5);
  const quad = (color, a, b, c, d) => parts.push([color, a, b, c], [color, a, c, d]);
  // Tapered curved ribbons give locks of hair a lit ridge and a dark underside.
  function lock(a, b, c, radius, color = hair, highlight = sheen) {
    const dx = c[0] - a[0],
      dy = c[1] - a[1];
    const k = radius / Math.hypot(dx, dy);
    const left = [b[0] - dy * k, b[1] + dx * k, b[2]];
    const right = [b[0] + dy * k, b[1] - dx * k, b[2]];
    const top = [b[0], b[1], b[2] + radius * 0.66];
    const bottom = [b[0], b[1], b[2] - radius];
    quad(highlight, left, a, top, c);
    quad(color, top, a, right, c);
    quad(color, right, a, bottom, c);
    quad(color, bottom, a, left, c);
  }

  tube([0, 0, -2], [0, 0, 11], 4.7 * jaw, 4.5, cheek, 8);
  const beard = id === 2 || id === 8;
  const fade = id === 4 || id === 6;
  const brow = id === 2 ? 0x635045 : ink;
  for (const s of sides) {
    // Each strip crosses the bridge of the nose, cheek, temple and occiput.
    // Recess the eye sockets and taper the cheeks towards an offset chin.
    const w = s * width;
    let last;
    function strip(color, ...row) {
      if (last) for (let i = 1; i < row.length; i++) quad(color, last[i - 1], last[i], row[i], row[i - 1]);
      last = row;
    }
    strip(
      null,
      [7, 0, 5],
      [5, 3 * s * jaw, 5.4],
      [1, 4 * s * jaw, 6],
      [-1, 4 * s * jaw, 6],
      [-4, 3 * s, 8],
      [-6, 0, 9]
    );
    strip(
      cheek,
      [8.4, 0, 7],
      [7.5, 3 * s * jaw, 7],
      [3, 6.2 * s * jaw, 8],
      [-1, 6.8 * s * jaw, 9],
      [-6, 5 * w, 10],
      [-9, 0, 11]
    );
    strip(skin, [8.6, 0, 10], [8, 3.5 * w, 10], [5.3, 6.3 * w, 11], [0, 8.2 * w, 11], [-7, 6 * w, 12], [-10, 0, 13]);
    strip(skin, [8.6, 0, 13], [8.5, 3.7 * w, 13.5], [6, 7 * w, 14], [0, 9 * w, 15], [-7, 7 * w, 16], [-10.5, 0, 17]);
    strip(skin, [8.6, 0, 16], [7.8, 3.7 * w, 16], [6, 6.8 * w, 16], [-1, 9 * w, 17], [-7, 7 * w, 19], [-10, 0, 20]);
    strip(skin, [8.8, 0, 18], [8.5, 3.8 * w, 18], [6, 7 * w, 18], [0, 9.1 * w, 19], [-6, 7.5 * w, 20], [-9, 0, 21]);
    strip(skin, [8.1, 0, 22], [7.6, 3.8 * w, 22], [5, 6.8 * w, 21], [-1, 9 * w, 21], [-6, 7 * w, 22], [-9, 0, 22]);
    const nape = fade ? 15 : 9;
    last = null;
    strip(
      null,
      [8.6, 0, 22],
      [7.6, 4 * w, 22],
      [5.3, 7 * w, 20],
      [2, 9.2 * w, 16],
      [-2, 9 * w, nape],
      [-7, 6 * w, nape],
      [-9, 0, nape]
    );
    strip(
      fade ? sheen : hair,
      [7, 0, 25],
      [6.4, 4 * w, 25],
      [3, 8 * w, 24],
      [-1, 9.7 * w, 21],
      [-5, 8.7 * w, 19],
      [-9, 6 * w, 17],
      [-11, 0, 16]
    );
    strip(
      hair,
      [3, 0, 27],
      [3, 4 * w, 27],
      [0, 7 * w, 26],
      [-3, 8 * w, 25],
      [-7, 7 * w, 24],
      [-9, 5 * w, 23],
      [-10, 0, 22]
    );
    for (let i = 1; i < last.length; i++) parts.push([hair, last[i - 1], last[i], [-3, 0, 28]]);
    dot(0.8, 8.6 * w, 13.5, 2, 1.6, 3, cheek);
    // Nose, almond eye, expressive brow and the corner of the mouth.
    const tip = [10.8, 0, 12.8];
    parts.push([skin, [8.9, 0, 17.9], [8.6, 1.7 * w, 12], tip], [cheek, tip, [8.6, 1.7 * w, 12], [8.6, 0, 11.9]]);
    const eye = [8.65, 3.6 * w, 15.65];
    quad(pearl, [8.7, 1.5 * w, 15.4], [8.65, 3.6 * w, 16.25], [7.1, 6 * w, 16], [8.6, 3.8 * w, 15.1 + smile * 0.2]);
    dot(...eye, 0.54, 1.05, 0.89 - smile * 0.15, ink);
    const lift = id === 4 && s < 0 ? 1.15 : smile * 0.45;
    const thick = beard || id === 6 ? 1.75 : 1.04;
    quad(
      brow,
      [9.2, 1.25 * w, 17.4 + lift],
      [9.2, 1.25 * w, 17.4 + lift + thick],
      [8.25, 4.7 * w, arch + lift + 0.3],
      [8.3, 4.7 * w, arch + lift + 0.3 - thick]
    );
    parts.push([
      brow,
      [8.25, 4.7 * w, arch + lift + 0.3],
      [8.3, 4.7 * w, arch + lift + 0.3 - thick],
      [6.9, 6.6 * w, 17.7 + lift],
    ]);
    const corner = [8.3, 3.3 * w, 9.6 + smile * (id === 6 && s > 0 ? 1.6 : 1)];
    parts.push([0x833632, [9, 0, 10.1], [9, 0, 8.88], corner]);
    if (smile >= 1) parts.push([pearl, [9.35, 0, 10.2], [9.35, 0, 9.28], [8.5, 3 * w, 10.5]]);
    if (beard || id === 6 || id === 0) {
      const whiskers = beard ? sheen : 0x704732;
      lock([8.9, 0, 11.6], [9.1, 2.8 * w, 11.5], [7.6, 5 * w, 9.6], beard ? 1.3 : 0.65, whiskers, brow);
      lock([2, 6.4 * w, 9], [5, 5 * w, 6.8], [8, 0, 5], beard ? 2.7 : 1, whiskers, whiskers);
    }
  }

  switch (id) {
    case 0: // Shen Zhao · loose side part and round wire frames
      for (const s of sides) {
        lock([0, s, 26], [6, 4 * s, 27], [8, 8 * s, 18], 4);
        lock([-5, 0, 26], [-4, 8 * s, 25], [-6, 12 * s, 17], 3);
        lock([5, 5 * s, 24], [3, 9 * s, 20], [3, 9 * s, 14], 2);
        lock([2, s, 26], [-5, 5 * s, 26], [-11, 6 * s, 23], 3);
        line([8.45, s * 6.8, 16.6], [1, s * 9.3, 15.7], 0.42, ink);
        const rim = (i, d) => [
          9.1 - 0.6 * Math.cos((i * Math.PI) / 5),
          s * (3.8 + (2.55 + d) * Math.cos((i * Math.PI) / 5)),
          15.7 + (2.2 + d) * Math.sin((i * Math.PI) / 5),
        ];
        for (let i = 0; i < 10; i++) quad(ink, rim(i, 0), rim(i + 1, 0), rim(i + 1, 0.66), rim(i, 0.66));
      }
      line([9.6, -1.4, 16], [9.6, 1.4, 16], 0.44, ink);
      lock([2, -4, 26], [8, 1, 25], [8.8, 4, 19], 3.3);
      lock([1, -1, 25], [7, -4, 27], [8, -8, 19], 2.2);
      break;
    case 1: // Lin Yue · braided bun with a horizontal pin and jade optic
      ellipsoid(-8, 0, 25, 7, 7, 6, hair, 8, 4);
      for (const s of sides) {
        lock([7, 0, 22], [1, 7 * s, 24], [-12, 2 * s, 26], 3.5);
        lock([4, 6 * s, 19], [-4, 9 * s, 22], [-13, 4 * s, 25], 2.4);
        lock([6, 3 * s, 24], [-3, 3 * s, 27.5], [-12, 0, 26], 2.6);
        line([-7, 8 * s, 23], [-12, 4 * s, 28], 1.5, brass, 0.7);
      }
      line([-8, -10, 25], [-9, 12, 29], 0.65, gold);
      dot(-9, 12, 29, 1.7, 1.7, 1.7, jade);
      dot(2, 9.4, 14, 3, 1.7, 3, brass);
      line([1, 10, 15], [6.8, 8.5, 17], 1.4, brass);
      dot(7.4, 8.4, 17, 1.4, 2, 1.6, jade);
      break;
    case 2: // Shen Bo · salt-and-pepper beard and a folded bronze monocular
      dot(-4, 0, 29, 4.3, 5, 4.2, hair);
      line([-4, -6, 28], [-4, 6, 28], 0.8, brass);
      dot(6.4, 0, 5.7, 4.1, 6.9, 3.5, sheen);
      for (const s of sides) {
        lock([7, 4 * s, 22], [-2, 8 * s, 23], [-9, 3 * s, 19], 2, hair, 0xb3a295);
        lock([3, 8 * s, 14], [5, 6 * s, 7], [8, 0, 3], 3.1, sheen, 0xc4b39f);
        lock([9, 0, 7], [9, 2 * s, 5.7], [7, 0, 2], 1.7, sheen, 0xb7a793);
      }
      line([-1, 10, 16], [6, 10, 18], 2.7, brass, 3.4);
      line([6, 10, 18], [7, 10, 18], 2.5, ink);
      break;
    case 3: // Wei Lan · lacquer comb and a silver wave swept into a low knot
      ellipsoid(-11, 0, 15, 6.7, 8.2, 7, hair, 8, 5);
      for (const s of sides) {
        lock([8, 0, 22], [2, 7 * s, 25], [-13, 3 * s, 17], 3.4);
        lock([6, 6 * s, 20], [-3, 9 * s, 22], [-12, 4 * s, 16], 2, 0xbcb7aa, pearl);
        line([-10, 8 * s, 17], [-12, 6 * s, 22], 1.1, brass);
        line([0.7, 9 * s, 12], [0.8, 9 * s, 7], 0.65, gold);
        dot(0.8, 9 * s, 7, 1, 1, 1.8, jade);
      }
      lock([8, -4, 22], [4, 2, 27.2], [-8, 7, 22], 2.2, 0xf3e4d3, pearl);
      lock([9, -1, 22], [3, 5, 28], [-9, 7, 19], 1.65, 0xd0ccbf, pearl);
      break;
    case 4: // Guo Min · close fade with a high angular hairline
      for (const s of sides) {
        lock([8, 0, 22], [5, 4 * s, 24], [2, 7 * s, 20], 2.1, hair, hair);
        lock([3, 7 * s, 21], [-2, 8 * s, 22], [-7, 6 * s, 18], 1.8, hair, hair);
        lock([6, 2 * s, 24], [0, 4 * s, 27], [-7, 3 * s, 25], 2.2, hair, hair);
      }
      break;
    case 5: // Lu Yan · choppy bob, red headset and headset microphone
      for (const s of sides) {
        lock([4, 0, 26], [-4, 8 * s, 24], [-10, 11 * s, 7], 5);
        lock([3, 2 * s, 25], [-9, 5 * s, 22], [-12, 2 * s, 6], 4.8);
        lock([1, 7 * s, 22], [-6, 9 * s, 15], [-4, 10 * s, 6], 3.3);
        lock([3, 2 * s, 26], [7, 5 * s, 23], [6, 9 * s, 15], 3);
        line([0, 0, 28], [-2, 9 * s, 23], 1.2, ink);
        line([-2, 9 * s, 23], [-1, 11 * s, 16], 1.2, brass);
        dot(-1, 10 * s, 15, 5.6, 3.2, 6, 0xaa271d);
        dot(-1, 12 * s, 15, 3.9, 1.8, 4.5, 0xfb5131);
        line([1, 13 * s, 13], [1, 13 * s, 17], 0.68, brass);
      }
      lock([5, -4, 26], [8.2, -1, 23], [8.3, 3, 18], 3);
      line([1, 11, 12], [9.5, 4.6, 10], 0.55, ink);
      dot(9.5, 4.6, 10, 1.2, 1.2, 1, brass);
      break;
    case 6: // Meng Qi · swept crest, goggles above the brow, oil on one cheek
      for (const s of sides) {
        lock([6, 4 * s, 24], [0, 4 * s, 28], [-10, 7 * s, 23], 3.9);
        line([-8, 7 * s, 18], [2, 10 * s, 20], 1.5, ink);
        line([2, 10 * s, 20], [7, 6 * s, 22], 1.5, brass);
        line([6, 4.8 * s, 22.5], [9.8, 4.8 * s, 23.6], 4.5, brass, 4.2);
        line([9.8, 4.8 * s, 23.6], [10.7, 4.8 * s, 24], 3.3, 0x17444a);
        line([10.9, 4 * s, 25], [10.9, 6 * s, 25], 0.56, 0x92f8e7);
      }
      lock([8, 0, 25], [0, 0, 30], [-10, 2, 26], 4);
      line([6.8, -6.6, 14], [6, -6.7, 10], 0.88, 0x382b28, 0.3);
      break;
    case 7: {
      // Bai Ning · asymmetrical pearl bob, jade temple tracing and pendant
      const white = 0xede0d5;
      ellipsoid(-6, 3, 17, 6.8, 8.2, 10.6, hair, 8, 5);
      ellipsoid(-3, 7, 18, 9.5, 5, 10, white, 8, 5);
      lock([2, -4, 26], [1, 5, 28], [-6, 10, 11], 5.4, white, pearl);
      lock([7, -3, 25], [8, 6, 24], [5, 10, 8], 4.5, white, pearl);
      lock([7, 6, 22], [4, 10, 17], [3, 10, 5 + sway], 3.8, white, pearl);
      lock([0, 9, 20], [-4, 11, 14], [-10, 12, 4 - sway], 3.8, white, pearl);
      lock([-9, 1, 26], [-12, 5, 17], [-10, 8, 7], 4, 0xaa9894, white);
      lock([7, -4, 22], [1, -8, 24], [-10, -8, 11], 2.7);
      line([5, -7, 20], [3, -8.6, 17], 0.58, jade);
      line([3, -8.6, 17], [4.6, -8, 14], 0.58, jade);
      line([1, -9, 12], [1, -10, 6], 0.4, gold);
      dot(1, -10, 5, 1.5, 1.5, 2, jade);
      break;
    }
    case 8: // Du Heng · bronze-bound beard, black eyepatch and high topknot
      dot(-3, 0, 31.6, 6, 6, 5, hair);
      line([-3, 0, 26], [-3, 0, 29], 5, brass);
      dot(2.3, 0, 28, 1.1, 1.6, 1.6, jade);
      for (const s of sides) {
        lock([7, 4 * s, 21], [2, 7 * s, 26], [-5, 2 * s, 28], 3.3);
        lock([5, 7 * s, 17], [-2, 10 * s, 20], [-12, 7 * s, 12], 2, hair, 0x99918c);
        lock([3, 8 * s, 12], [6, 6 * s, 7], [8, 5 * s, 2], 2.8);
        const end = [10 + s * sway, 5 * s, -4];
        line([7, 5 * s, 6], end, 1.8, hair, 0.7);
        line([8, 5 * s, 3], [8.5, 5 * s, 1], 1.7, brass);
        lock([8, 0, 8], [8, 2 * s, 5], [9, 0, -1], 2, sheen, 0xc4b39f);
      }
      line([1, -9, 22], [9.3, -1, 18], 0.75, ink);
      line([9.3, -1, 18], [9.6, 4, 15.7], 0.75, ink);
      line([9.6, 4, 15.7], [1, 9.2, 15.7], 0.75, ink);
      dot(8.2, 4, 15.8, 2.3, 4.4, 3.5, brass);
      dot(8.9, 4, 15.8, 2.3, 4, 3.1, ink);
      dot(11.2, 4, 15.8, 0.6, 1, 1, brass);
      break;
  }

  // Neighboring triangles share corners. Tilt each point exactly once.
  const vertices = new Set();
  for (let i = first; i < parts.length; i++) for (let j = 1; j < 4; j++) vertices.add(parts[i][j]);
  for (const v of vertices) {
    const dx = v[0],
      dz = v[2] - 16;
    v[0] = r.x + 1 + 0.98 * dx - 0.2 * dz;
    v[1] += r.y;
    v[2] = r.z + 16 + 0.2 * dx + 0.98 * dz;
  }
}
