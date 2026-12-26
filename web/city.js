/* FlarePoint's fictional Central Market. All coordinates are in diagram units.
   One street graph drives the footprints, route trace, and screen anchors. */
(function () {
  'use strict';
  const cache = new WeakMap();
  const mix = (a, b, t) => a + (b - a) * t;
  const at = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
  const clip = (v, a, b) => Math.max(a, Math.min(v, b));
  // The same buildings and trees survive panning, zoom and changes of mode.
  function noise(a, b, i = 0) {
    let n =
      Math.imul(a + 3104, 374761393) + Math.imul(b + 2807, 668265263) + Math.imul(i, 19990303);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  const streetBends = [-35, -26, -7, 19, 14, 2, -7, -5, -9, 0, 10, 19, 19, 8, 3, 17, 28];
  const crossingY = [7, 69, 130, 188, 241, 293, 346, 410, 462, 522, 581, 646, 711, 767, 827];
  const columns = [-98, -34, 33, 85, 144, 200, 259, 320, 376, 444, 502];
  const nodes = new Map();
  function node(c, r) {
    const key = r * 10000 + c;
    let v = nodes.get(key);
    if (v) return v;
    const x = columns[c + 5] ?? 200 + c * 60;
    const y = crossingY[r + 8] ?? 460 + r * 60;
    const dx = streetBends[r + 9] ?? 15 * Math.sin(r * 0.84);
    const bias = Math.min(1, Math.abs(c) * 0.45);
    const inset = Math.max(0, 1 - Math.abs(c - 2) * 0.5) * Math.max(0, 1 - Math.abs(r - 2) * 0.5);
    const hill = Math.max(0, 1 - Math.abs(c + 2) * 0.5);
    const x1 =
      x + dx + bias * (Math.sin(c * 0.7 + r * 1.23) * 10 + (noise(c, r) - 0.5) * 7) - inset * 29;
    const y1 =
      y +
      c * (-3 + Math.sin(r * 1.1 - 0.8) * 4.2) +
      bias * (Math.sin(c + 0.8 * r) * 8 + (noise(c, r, 1) - 0.5) * 8) +
      hill *
        (18 * Math.max(0, 1 - Math.abs(r - 1) * 0.5) -
          23 * Math.max(0, 1 - Math.abs(r + 2) * 0.5)) -
      inset * 14;
    v = [x1, y1];
    nodes.set(key, v);
    return v;
  }
  const riverStops = [
    [-620, 12],
    [-260, 115],
    [-70, 108],
    [46, 35],
    [140, 52],
    [220, 38],
    [327, 9],
    [419, -15],
    [491, 10],
    [546, 22],
    [598, 4],
    [676, 23],
    [760, 137],
    [850, 188],
    [918, 184],
    [1080, 59],
    [2800, 70],
  ];
  function river(y) {
    let j = 1;
    while (j < riverStops.length - 1 && riverStops[j][0] < y) j++;
    const a = riverStops[j - 1],
      b = riverStops[j],
      p = riverStops[j - 2] || a,
      q = riverStops[j + 1] || b;
    const t = clip((y - a[0]) / (b[0] - a[0]), 0, 1);
    return (
      a[1] +
      (b[1] - a[1]) * (3 - 2 * t) * t * t +
      (b[0] - a[0]) *
        t *
        (1 - t) *
        (((1 - t) * (b[1] - p[1])) / (b[0] - p[0]) - (t * (q[1] - a[1])) / (q[0] - a[0]))
    );
  }
  const radius = (y) => 18 + 4 * Math.sin(y * 0.014) + 2 * Math.cos(y * 0.037);
  const routeSpec = {
    school: [
      [1, -4],
      [0, -2],
      [
        [0, -1],
        [0, -2],
        [0, -3],
        [1, -3],
      ],
      [
        [-1, 0],
        [-1, -1],
        [-1, -2],
        [-1, -3],
        [-1, -4],
        [0, -4],
      ],
    ],
    hospital: [
      [2, -1],
      [1, -1],
      [
        [0, -1],
        [1, -1],
      ],
      [
        [1, 0],
        [2, 0],
      ],
    ],
    hall: [
      [-2, -2],
      [0, -2],
      [
        [0, -1],
        [0, -2],
        [-1, -2],
      ],
      [
        [-1, 0],
        [-2, 0],
        [-2, -1],
      ],
    ],
    park: [
      [-2, 1],
      [-1, 1],
      [
        [0, 1],
        [-1, 1],
      ],
      [
        [-1, 0],
        [-2, 0],
      ],
    ],
    cafe: [
      [2, 2],
      [1, 1],
      [
        [0, 1],
        [1, 1],
        [1, 2],
      ],
      [
        [1, 0],
        [2, 0],
        [2, 1],
      ],
    ],
  };
  const walk = (vertices) => vertices.map(([a, b]) => node(a, b));
  function trace(path, t) {
    let len = 0;
    const dist = path.slice(1).map(([x, y], i) => {
      const step = Math.hypot(x - path[i][0], y - path[i][1]);
      len += step;
      return step;
    });
    let d = t * len;
    for (let j = 0; j < dist.length; j++) {
      if (d <= dist[j] || j === dist.length - 1) {
        const me = at(path[j], path[j + 1], d / dist[j]);
        return { me, done: [...path.slice(0, j + 1), me], next: [me, ...path.slice(j + 1)] };
      }
      d -= dist[j];
    }
  }
  function paint(ctx, list, fill, stroke, thick = 1, close = false) {
    ctx.beginPath();
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (i) ctx.lineTo(p.x, p.y);
      else ctx.moveTo(p.x, p.y);
    }
    if (close || fill) ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = thick;
      ctx.stroke();
    }
  }
  function build(ctx, project, width, height, x0, y0, three, zoom, risk, sat) {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const sky = '#edf0f6';
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    const ground = sat ? '#909783' : three ? '#e4e6e6' : '#f1f3f5';
    const pavement = three ? '#f1f1f0' : '#f6f6f7';
    const shade = sat ? '#a7a58d' : three ? '#ced1cf' : '#e8ebef';
    const buildings = [],
      trees = [],
      lanes = [],
      lines = [],
      plots = [];
    const line = (p, col, w) => paint(ctx, p, null, col, w);
    const round = (x, y, r, c) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
    };
    const street = (c, r, horiz) => {
      const main = horiz
        ? r === -4 || r === 0 || r === 3 || r === -7
        : c === 0 || c === -2 || c === 3;
      const sub = horiz ? r === -2 || r === 1 || r === 5 : c === 1 || c === -4;
      const a = project(node(c, r)),
        b = project(node(c + Number(horiz), r + Number(!horiz)));
      const size = (a.s + b.s) / 2;
      lines.push({ a, b, s: size, w: (main ? 13.4 : sub ? 8.8 : 6.3) * size, main, sub });
    };
    const parkBlocks = new Set([
      '-3,1',
      '-2,1',
      '-3,2',
      '2,-6',
      '3,-6',
      '3,-4',
      '-2,-5',
      '3,2',
      '0,4',
      '-4,-1',
      '1,-4',
      '1,-5',
      '-1,5',
      '-1,-7',
      '4,1',
    ]);
    function plot(c, r, verts) {
      const [nw, ne, se, sw] = verts;
      const [a, b, d, e] = verts.map((p) => project(p));
      if (
        Math.max(a.x, b.x, d.x, e.x) < -60 ||
        Math.min(a.x, b.x, d.x, e.x) > width + 60 ||
        Math.max(d.y, e.y) < -30 ||
        Math.min(a.y, b.y) > height + 160
      )
        return;
      const seed = (n) => noise(c, r, n);
      const pos = (u, v) => at(at(nw, ne, u), at(sw, se, u), v);
      const quad = (u, v, w, h) => [pos(u, v), pos(u + w, v), pos(u + w, v + h), pos(u, v + h)];
      const key = c + ',' + r;
      const isPark = parkBlocks.has(key) || (Math.abs(c) > 3 && seed(0) > 0.9);
      const civic = (c === -3 && r === -2) || (c === 2 && r === -1) || (c === 1 && r === -5);
      const detailed = d.s > 0.45;
      let color = isPark
        ? sat
          ? '#557648'
          : '#b3e3c3'
        : civic
          ? sat
            ? '#a59684'
            : c === 2
              ? '#f9dedf'
              : '#e6e4f3'
          : sat
            ? seed(12) > 0.5
              ? '#9a9885'
              : '#94937f'
            : ground;
      if (isPark && three) color = '#b6d6ad';
      plots.push({ c, r, polygon: [a, b, d, e], color });
      street(c, r, true);
      street(c, r, false);
      if (isPark) {
        const trail = [
          [0, 0.24],
          [0.25, 0.35],
          [0.41, 0.68],
          [0.71, 0.64],
          [1, 0.8],
        ];
        lanes.push({
          ps: trail.map(([u, v]) => project(pos(u, v))),
          w: 1.95 * d.s,
          color: '#edf6df',
        });
        lanes.push({
          ps: [
            [0.64, 0],
            [0.6, 0.34],
            [0.71, 0.64],
            [0.67, 1],
          ].map(([u, v]) => project(pos(u, v))),
          w: 1.55 * d.s,
          color: '#eef5da',
        });
        for (let j = 0; j < (detailed ? 12 : 3); j++) {
          const t = pos(0.14 + seed(13 + j * 2) * 0.72, 0.13 + seed(14 + j * 2) * 0.74);
          trees.push({ p: t, n: seed(j + 40), big: true });
        }
        if (!civic) return;
      }
      if (civic) {
        buildings.push({ pts: quad(0.2, 0.23, 0.6, 0.48), h: three ? 20 : 0, n: 0.8, civic: true });
        buildings.push({ pts: quad(0.2, 0.7, 0.26, 0.15), h: three ? 13 : 0, n: 0.6, civic: true });
        return;
      }
      const A = c === 0 || c === -2 || c === 3 ? 0.19 : 0.126,
        B = r === -4 || r === 0 || r === 3 ? 0.19 : 0.126;
      const C = c === -1 || c === -3 || c === 2 ? 0.19 : 0.126,
        D = r === -5 || r === -1 || r === 2 ? 0.19 : 0.126;
      const ux = 0.41 + 0.18 * seed(7),
        uy = 0.42 + 0.21 * seed(8);
      const many = seed(11) > 0.48 && detailed;
      const columns = many ? [A, ux, 0.66 + seed(20) * 0.08, 1 - C] : [A, ux, 1 - C];
      if (!detailed) columns.splice(1, columns.length - 2);
      const rows = seed(35) < 0.19 || !detailed ? [B, 1 - D] : [B, uy, 1 - D];
      if (rows.length > 2 && seed(9) > 0.4)
        lanes.push({
          ps: [project(pos(0, uy)), project(pos(1, uy))],
          color: three ? '#eaeceb' : '#fbfbfc',
          w: 2.35 * d.s,
        });
      for (let j = 1; j < rows.length; j++)
        for (let i = 1; i < columns.length; i++) {
          const n = seed(22 + i + j * 5),
            q = seed(85 + i + j * 5);
          if (n < 0.07) continue;
          const u = columns[i - 1] + 0.02,
            v = rows[j - 1] + 0.02;
          const w = columns[i] - u - 0.02,
            h = rows[j] - v - 0.025;
          const pts = quad(u, v, w, h);
          if (
            w < 0.05 ||
            h < 0.08 ||
            pts.some((t) => Math.abs(t[0] - river(t[1])) < radius(t[1]) + 7)
          )
            continue;
          // Low frontage along the principal east-west streets keeps them readable at pitch.
          const rise = j === 1 && B > 0.18 ? 6 + q * 7 : 8 + q * 20 + (n > 0.88 ? 16 : 0);
          buildings.push({ pts, h: three ? rise : 0, n });
        }
      if (detailed && (three || seed(5) > 0.64)) {
        for (let i = 0; i < (three ? 3 : 2); i++)
          trees.push({ p: pos(0.05 + seed(55 + i) * 0.9, B - 0.02), n: seed(12 + i) });
      }
    }
    const Ytop = clip(y0(-height * 0.06), -2800, 2200),
      Ybottom = clip(y0(height + 180), -2800, 2200);
    const r0 = Math.floor((Ytop - 460) / 60) - 2,
      r1 = Math.ceil((Ybottom - 460) / 60) + 2;
    for (let r = r0; r <= r1; r++) {
      const y = node(0, r)[1],
        l = Math.floor((x0(-40, y) - 200) / 60) - 2,
        h = Math.ceil((x0(width + 40, y) - 200) / 60) + 2;
      for (let c = l; c <= h; c++)
        plot(c, r, [node(c, r), node(c + 1, r), node(c + 1, r + 1), node(c, r + 1)]);
    }
    for (let b of plots) paint(ctx, b.polygon, b.color, b.color, 0.8, true);
    for (let p of lanes) line(p.ps, p.color, p.w);
    for (let l of lines)
      line(
        [l.a, l.b],
        three ? pavement : l.main && !sat ? '#f1d897' : shade,
        l.w + (three ? 3.5 : 1.3) * l.s,
      );
    for (let l of lines)
      line(
        [l.a, l.b],
        sat
          ? l.main
            ? '#5f6261'
            : '#898983'
          : three
            ? l.main
              ? '#aeb5bb'
              : '#c1c6c9'
            : l.main
              ? '#fff3c9'
              : '#fff',
        l.w,
      );
    if (three || sat)
      for (let l of lines)
        if (l.main) {
          ctx.setLineDash([4 * l.s, 3.3 * l.s]);
          line([l.a, l.b], '#f9fafa', 0.65 * l.s);
          ctx.setLineDash([]);
          if (l.s > 0.65) {
            let dx = l.b.x - l.a.x,
              dy = l.b.y - l.a.y,
              ln = Math.hypot(dx, dy) || 1;
            dx /= ln;
            dy /= ln;
            for (let i = -2; i <= 2; i++) {
              const q = {
                x: l.a.x + (dx * 10 + dy * i * 1.65) * l.s,
                y: l.a.y + (dy * 10 - dx * i * 1.65) * l.s,
              };
              line(
                [q, { x: q.x + dx * 3.8 * l.s, y: q.y + dy * 3.8 * l.s }],
                '#edf0f2',
                0.85 * l.s,
              );
            }
          }
        }
    // Painted banks separate the river from crossings, with a riverside walk.
    const riverSamples = [];
    for (let y = Ytop - 60; y < Ybottom + 100; y += 9) {
      const x = river(y),
        w = radius(y);
      riverSamples.push({ x, y, w });
      if ((y - Ytop + 60) % 18 < 1)
        trees.push({ p: [x + w + 9, y], n: noise(1, Math.round(y / 18)), bank: true });
    }
    const bank = (side, w) => riverSamples.map((p) => project([p.x + side * (p.w + w), p.y]));
    const stream = (w, color) => paint(ctx, [...bank(1, w), ...bank(-1, w).reverse()], color);
    stream(10, sat ? '#4a713c' : '#a5dcb6');
    stream(3, sat ? '#7c955e' : '#d4edd9');
    line(bank(1, 6), '#f8fcf0', 2.1 * zoom);
    stream(0.8, '#74bbe1');
    stream(0, sat ? '#436e7a' : '#a4d2fb');
    line(bank(-1, -3), '#aee3fb', 1.45 * zoom);
    for (let r of [-7, -3, 0, 3, 5, 6]) {
      let y = node(-3, r)[1];
      let x = river(y),
        c = Math.floor((x - 200) / 60);
      while (node(c, r)[0] > x - radius(y) - 8) c--;
      const bridge = [project(node(c, r))];
      while (node(c, r)[0] < x + radius(y) + 8 && bridge.length < 7)
        bridge.push(project(node(++c, r)));
      const w = (r === 0 || r === 3 ? 13.4 : 7.5) * bridge[0].s;
      line(bridge, '#c6d0d2', w + 2.7);
      line(bridge, three ? '#a9b2b8' : '#fff', w);
    }

    const streetSafe = (t) => Math.abs(t[0] - river(t[1])) > radius(t[1]) + 4;
    if (three) {
      for (const b of buildings) {
        const footprint = b.pts.map((p) => project(p)),
          shift = footprint[0].s * b.h;
        paint(
          ctx,
          footprint.map((p) => ({ x: p.x + shift * 0.25, y: p.y + shift * 0.13 })),
          'rgba(46,59,78,.15)',
        );
      }
    }
    function drawTree(t) {
      if (!t.bank && !streetSafe(t.p)) return;
      const a = project(t.p),
        b = project(t.p, three ? 5 + t.n * 4 : 0);
      const size = b.s * (t.big ? 2.5 + t.n * 2.2 : 1.85 + t.n * 1.2);
      if (size < 0.4) return;
      if (three) {
        round(a.x + size * 0.85, a.y + size * 0.2, size, '#4855452c');
        line([a, b], '#938f7c', 1.18 * a.s);
        round(b.x, b.y, size, '#6c966b');
        round(b.x - size * 0.19, b.y - size * 0.3, size * 0.9, t.n > 0.5 ? '#a0c893' : '#92bd88');
      } else
        round(
          b.x,
          b.y,
          size,
          sat ? (t.n > 0.38 ? '#344d30' : '#586a34') : t.big ? '#97cfaa' : '#a7daba',
        );
    }
    function drawBlock(b) {
      const roof = b.pts.map((p) => project(p, b.h));
      if (three) {
        const base = b.pts.map((p) => project(p));
        for (let i = 0; i < 4; i++) {
          let j = (i + 1) % 4;
          if (
            (base[j].x - base[i].x) * (roof[i].y - base[i].y) -
              (base[j].y - base[i].y) * (roof[i].x - base[i].x) <=
            0
          )
            continue;
          const f = i === 2 ? '#d5d6d7' : i === 3 ? '#c5c9cd' : '#c2c7c9';
          paint(ctx, [base[i], base[j], roof[j], roof[i]], f, f, 0.4);
        }
        const top = b.civic
          ? '#d9d9ed'
          : b.n > 0.65
            ? '#eeeae7'
            : b.n > 0.24
              ? '#f6f5f3'
              : '#e7e6e5';
        paint(ctx, roof, top, '#ffffff9c', 0.6);
        if (b.n > 0.62 && roof[0].s > 0.57) {
          const p = at(b.pts[0], b.pts[2], 0.3),
            q = at(b.pts[0], b.pts[2], 0.6);
          paint(
            ctx,
            [p, [q[0], p[1]], q, [p[0], q[1]]].map((t) => project(t, b.h + 1)),
            '#dadbdf',
            '#fcfcfd',
            0.6,
            true,
          );
        }
      } else {
        const fill = sat
          ? b.n > 0.7
            ? '#c8bdab'
            : b.n > 0.51
              ? '#a8aea1'
              : b.n > 0.39
                ? '#bc9379'
                : b.n > 0.13
                  ? '#d5d2ba'
                  : '#9a958a'
          : b.civic
            ? b.pts[0][0] > 294
              ? '#f6d3d7'
              : '#cbc9e2'
            : b.n > 0.63
              ? '#e2e6eb'
              : b.n > 0.26
                ? '#e6eaee'
                : '#e9edf0';
        if (sat)
          paint(
            ctx,
            roof.map((q) => ({ x: q.x + 3 * q.s, y: q.y + 4 * q.s })),
            '#303528aa',
          );
        paint(ctx, roof, fill, sat ? '#7d776c' : fill, 0.55, true);
        if (sat) {
          line(
            [at(b.pts[0], b.pts[1], 0.5), at(b.pts[3], b.pts[2], 0.5)].map((t) => project(t)),
            '#4a453840',
            0.9,
          );
        }
      }
    }
    if (three) {
      const zList = [
        ...buildings.map((b) => ({ y: b.pts[2][1], b })),
        ...trees.map((t) => ({ y: t.p[1], t })),
      ];
      zList.sort((a, b) => a.y - b.y);
      for (let item of zList)
        if (item.b) drawBlock(item.b);
        else drawTree(item.t);

      const haze = ctx.createLinearGradient(0, 0, 0, height * 0.56);
      haze.addColorStop(0, '#f5fbff9c');
      haze.addColorStop(1, '#f5fbff00');
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, width, height);
    } else {
      for (let b of buildings) drawBlock(b);
      for (let t of trees) drawTree(t);
    }
  }

  // Screen-independent contour geometry so the same report stays fixed to its street.

  // One set of swatches is shared by map extents, sample pins and bar fills.
  window.reportShade = function (ink, value) {
    const t = clip(0.12 + 0.88 * value, 0, 1);
    const mixChannel = (pos) =>
      Math.round(248 + (parseInt(ink.slice(pos, pos + 2), 16) - 248) * t)
        .toString(16)
        .padStart(2, '0');
    return '#' + [1, 3, 5].map(mixChannel).join('');
  };
  function paintReport(ctx, project, z, three) {
    const [cx, cy] = z.pt,
      [rx, ry] = z.size;
    const wet = z.id === 'flood' || z.id === 'water',
      major = z.id === 'flood';
    const a = project(z.pt),
      ink = z.color;
    const atHeight = three && wet ? (major ? 6 : 3) : 0;
    const rim = Array.from({ length: 96 }, (_, j) => {
      const t = (Math.PI * 2 * j) / 96,
        s = Math.sin(t),
        c = Math.cos(t);
      const edge =
        0.92 +
        0.039 * Math.cos(t * 5) +
        0.052 * Math.sin(t * 8) +
        0.024 * Math.sin(t * 17) +
        0.012 * Math.sin(t * 31);
      let x = rx * c * edge,
        y = ry * s * edge;
      if (major) {
        const gutter =
          0.49 +
          0.33 * Math.pow(Math.abs(c), 1.1) +
          0.25 * Math.exp(-c * c * 38) +
          0.08 * Math.sin(t * 13);
        y = ry * s * gutter;
        x = rx * c * (0.958 + 0.02 * Math.cos(t * 9) + 0.018 * Math.cos(t * 16));
      }
      if (wet) {
        y += ry * (-0.19 * c + 0.047 * Math.sin(9 * c) + 0.024 * Math.sin(c * 19));
        x += rx * (0.09 * s - 0.035 * Math.cos(s * 9));
      }
      return [x, y];
    });
    const contour = (f) => rim.map(([x, y]) => project([cx + x * f, cy + y * f], atHeight));
    ctx.save();
    const outer = contour(1);
    if (three && wet) {
      const floor = rim.slice(0, 49).map(([x, y]) => project([cx + x, cy + y]));
      paint(ctx, [...floor, ...outer.slice(0, 49).reverse()], ink + '69');
    }
    ctx.lineJoin = 'round';
    paint(
      ctx,
      outer,
      ink + (wet ? '15' : '0d'),
      ink + (wet ? '8a' : '45'),
      wet ? 1.15 : 0.85,
      true,
    );
    ctx.clip();
    const center = project(z.pt, atHeight),
      u = project([cx + rx, cy]),
      v = project([cx, cy + ry]);
    ctx.save();
    ctx.translate(center.x, center.y);
    ctx.scale(Math.max(1, Math.abs(u.x - a.x)), Math.max(1, Math.abs(v.y - a.y)));
    const g = ctx.createRadialGradient(0.04, -0.08, 0.02, 0, 0, 1.08);
    const shade = (t) => window.reportShade(ink, t);
    g.addColorStop(0, shade(1) + 'd9');
    g.addColorStop(0.43, shade(0.68) + 'ba');
    g.addColorStop(0.72, shade(0.36) + 'a0');
    g.addColorStop(1, shade(0.16) + '42');
    ctx.fillStyle = g;
    ctx.fillRect(-1.4, -1.5, 2.8, 3);
    ctx.restore();
    // The east–west readings use the same 40 m spacing and scale as the detail chart.
    if (z.values) {
      const left = project([cx - 50, cy], atHeight),
        right = project([cx + 50, cy], atHeight);
      const line = ctx.createLinearGradient(left.x, left.y, right.x, right.y);
      const peak = Math.max(...z.values),
        low = Math.min(...z.values);
      z.values.forEach((v, i) =>
        line.addColorStop(i / 4, shade(z.inverse ? low / Math.max(0.01, v) : v / peak)),
      );
      ctx.globalAlpha = 0.48;
      for (let n = 1; n <= 4; n++) {
        paint(ctx, contour(1 - n * 0.14), line);
        ctx.globalAlpha *= 0.7;
      }
      ctx.globalAlpha = 1;
    }
    if (wet || rx > 28)
      for (const f of [0.72, 0.46]) {
        paint(ctx, contour(f), ink + '09', ink + (wet ? '37' : '30'), 0.8, true);
      }
    if (major || z.id === 'water') {
      const reach = [-1, -0.8, -0.53, -0.2, 0.12, 0.48, 0.67, 0.83, 1].map((s, i) =>
        project([cx + rx * s, cy + ry * (Math.sin(i * 1.8) * 0.15 - s * 0.18)], atHeight),
      );
      paint(ctx, reach, null, '#cde7ff99', 1.4);
    }
    ctx.restore();
  }
  function renderLabels(ctx, project, zoom, three, w, h, route, occupied) {
    const areas = occupied.map((p) => ({ ...p, dx: 16, dy: 15 }));
    function tag(str, pt, angle, style = 'street', size = 10) {
      const p = project(pt);
      if (p.x < -80 || p.y < -25 || p.x > w + 80 || p.y > h + 25) return;
      const district = style === 'district',
        green = style === 'park';
      const fontSize = clip(size * Math.sqrt(zoom), size * 0.94, size * 1.28);
      ctx.font =
        (district ? '650 ' : green ? '600 ' : '500 ') +
        fontSize +
        'px "DM Sans", system-ui, sans-serif';
      const tw = ctx.measureText(str).width / 2,
        th = fontSize / 2 + 3;
      const dx = Math.abs(Math.cos(angle)) * tw + Math.abs(Math.sin(angle)) * th,
        dy = Math.abs(Math.sin(angle)) * tw + Math.abs(Math.cos(angle)) * th;
      const overlaps = (x, y) =>
        route.some((b, i) => {
          if (!i) return false;
          const a = route[i - 1],
            mx = b.x - a.x,
            my = b.y - a.y;
          const t = clip(((x - a.x) * mx + (y - a.y) * my) / (mx * mx + my * my || 1), 0, 1);
          return Math.abs(x - a.x - t * mx) < dx + 5 && Math.abs(y - a.y - t * my) < dy + 5;
        });
      if (overlaps(p.x, p.y)) {
        const ox = p.x,
          oy = p.y;
        for (const amount of [-17, 17, -23, 23]) {
          p.x = ox + Math.sin(angle) * amount;
          p.y = oy - Math.cos(angle) * amount;
          if (!overlaps(p.x, p.y)) break;
        }
        if (overlaps(p.x, p.y)) return;
      }
      if (
        areas.some(
          (q) => Math.abs(q.x - p.x) < q.dx + dx + 6 && Math.abs(q.y - p.y) < q.dy + dy + 6,
        )
      )
        return;
      areas.push({ x: p.x, y: p.y, dx, dy });
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(angle);
      ctx.lineJoin = 'round';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = district ? '#f8f9fdf2' : green ? '#dcf4dba6' : '#fffffff5';
      ctx.lineWidth = three ? 3 : 2.4;
      ctx.strokeText(str, 0, 0);
      ctx.fillStyle = district ? '#686e88' : green ? '#438361' : three ? '#565f6e' : '#74798c';
      ctx.fillText(str, 0, 0);
      ctx.restore();
    }
    function street(str, c, r, goV = false, along = 0.5) {
      const a = node(c, r),
        b = node(c + !goV, r + Number(goV)),
        A = project(a),
        B = project(b);
      let angle = Math.atan2(B.y - A.y, B.x - A.x);
      if (angle > 1.55) angle -= Math.PI;
      tag(str, at(a, b, along), angle, 'street', 10.5);
    }
    tag('Central Market', [235, 386], -0.05, 'district', 13);
    tag('Garden District', [151, 211], 0.01, 'district', 13);
    tag('Civic Square', [251, 682], 0.03, 'district', 13);
    tag('Riverside Park', [105, 567], -0.15, 'park', 11);
    street('Market Street', 1, 0, false, 0.57);
    street('School Road', -1, -4, false, 0.35);
    street('Hill Road', -2, -1, true, 0.65);
    street('Canal Walk', -2, 3);
    street('Garden Ave', 3, -4, true, 0.78);
    street('North Street', 1, -6);
    street('Mill Lane', 0, 2, true, 0.64);
    street('Lake Street', 2, 4);
    street('Church Road', 1, -2);
    tag('WEST END', [-106, 369], 0, 'district', 12);
    street('Grove Road', -1, 3);
    street('Church St', 2, 1, true, 0.5);
    street('Avenue Road', 1, 4);
    street('Orchard Way', -1, -5);
    if (zoom > 1.04) {
      street('Post Office Rd', -2, -3);
      street('Chapel Row', 1, -3, true, 0.52);
      street('Station Rd', 1, 1);
      street('Museum Lane', -1, -1);
      street('Library Rd', -1, 0, true, 0.5);
      street('Temple Street', 2, 2);
    }
  }
  window.blockAt = node;
  window.landmarks = Object.fromEntries(Object.entries(routeSpec).map(([k, s]) => [k, s[0]]));
  window.drawCity = function (canvas, opt = {}) {
    const w = canvas.clientWidth || 400,
      h = canvas.clientHeight || 840;
    const dpr = clip(Math.min(window.devicePixelRatio || 1, Math.sqrt(3400000 / (w * h))), 1, 3);
    const zoom = clip(+opt.zoom || 1, 0.31, 4),
      three = !!opt.three;
    const px = +opt.panX || 0,
      py = +opt.panY || 0;
    const sx = Math.min(1.52, w / 400),
      sy = Math.max(0.62, h / 840);
    const k = three ? 0.00076 : 0,
      v = three ? 0.89 : 1;
    function projection(cx, cy) {
      return function project(pt, z = 0) {
        const q = (pt[1] - 462) * zoom;
        const depth = 1 / Math.max(0.18, 1 - q * k - (three ? z * 0.00058 * zoom : 0));
        return {
          x: cx + (pt[0] - 200) * sx * zoom * depth,
          y: cy + (q * v - z * zoom * 0.87) * sy * depth,
          s: zoom * depth * Math.sqrt(sx * sy),
        };
      };
    }
    const cw = Math.round(w * dpr),
      ch = Math.round(h * dpr);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    const ctx = canvas.getContext('2d'),
      project = projection(w / 2 + px, h * 0.55 + py);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pad = opt.rotate ? Math.ceil(h * 0.29) : 68;
    let layer = cache.get(canvas);
    if (
      !layer ||
      layer.sat !== opt.sat ||
      layer.pad !== pad ||
      layer.risk !== opt.risk ||
      layer.zoom !== zoom ||
      layer.three !== three ||
      layer.dpr !== dpr ||
      layer.w !== w ||
      layer.h !== h ||
      Math.abs(layer.px - px) >= pad - 2 ||
      Math.abs(layer.py - py) >= pad - 2
    ) {
      const buffer = layer?.buffer || document.createElement('canvas');
      buffer.width = Math.ceil((w + 2 * pad) * dpr);
      buffer.height = Math.ceil((h + 2 * pad) * dpr);
      const bg = buffer.getContext('2d');
      bg.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cx = w / 2 + pad + px,
        cy = h * 0.55 + pad + py;
      const worldX = (x, y) =>
        200 + ((x - cx) * Math.max(0.18, 1 - k * (y - 462) * zoom)) / (sx * zoom);
      const worldY = (y) => 462 + (y - cy) / Math.max(0.083, sy * v + (y - cy) * k) / zoom;
      build(
        bg,
        projection(cx, cy),
        w + 2 * pad,
        h + 2 * pad,
        worldX,
        worldY,
        three,
        zoom,
        opt.risk,
        opt.sat,
      );
      if (opt.sat) {
        const tw = buffer.width,
          th = buffer.height,
          im = bg.getImageData(0, 0, tw, th);
        for (let i = 0; i < im.data.length; i += 4) {
          let n = (Math.random() - 0.5) * 26;
          for (let j = 0; j < 3; j++) im.data[i + j] += n;
        }
        bg.putImageData(im, 0, 0);
      }
      layer = { sat: opt.sat, pad, risk: opt.risk, w, h, px, py, dpr, zoom, three, buffer };
      cache.set(canvas, layer);
    }
    const bearing = opt.rotate ? -0.38 : 0,
      rr = (x, y, t) => ({
        x: w / 2 + (x - w / 2) * Math.cos(t) - (y - h / 2) * Math.sin(t),
        y: h / 2 + (y - h / 2) * Math.cos(t) + (x - w / 2) * Math.sin(t),
      });
    if (bearing) {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(bearing);
      ctx.translate(-w / 2, -h / 2);
    }
    ctx.drawImage(
      layer.buffer,
      px - layer.px - pad,
      py - layer.py - pad,
      layer.buffer.width / dpr,
      layer.buffer.height / dpr,
    );
    const mapPoint = (p) => {
      const { x, y } = project(p);
      return { x, y };
    };
    const result = {
      world: (x, y) => {
        const dy = y - (h * 0.55 + py);
        let Y = 462 + dy / Math.max(0.083, sy * v + dy * k) / zoom;
        return [
          200 + ((x - w / 2 - px) * Math.max(0.18, 1 - k * (Y - 462) * zoom)) / (sx * zoom),
          Y,
        ];
      },
      project: mapPoint,
      center: mapPoint([210, 345]),
      me: mapPoint(node(0, 0)),
      hazard: mapPoint(node(0, -2)),
    };
    for (let [id, spec] of Object.entries(routeSpec)) result[id] = mapPoint(node(...spec[0]));
    const dest = opt.route && Object.hasOwn(routeSpec, opt.route) ? routeSpec[opt.route] : null;
    const alt =
      opt.route === 'school'
        ? [
            [-1, 0],
            [-1, -1],
            [-1, -2],
            [-1, -3],
            [0, -3],
            [1, -3],
          ]
        : [
            [-1, 0],
            [-1, -1],
            [-2, -1],
          ];
    const points =
      opt.path ||
      (dest
        ? walk([[0, 0], ...(opt.avoid && !opt.detour ? alt : dest[opt.detour ? 3 : 2]), dest[0]])
        : []);
    result.anchor = (a, b) => node(a, b);
    if (opt.traffic) {
      const trail = (pairs, col, wide = 3, dot = false) => {
        let ps = walk(pairs).map(mapPoint);
        paint(ctx, ps, null, '#ffffffda', wide + 2);
        if (dot) ctx.setLineDash([6, 4]);
        paint(ctx, ps, null, col, wide);
        ctx.setLineDash([]);
      };
      trail(
        [
          [-3, 0],
          [-2, 0],
          [-1, 0],
        ],
        '#72c98c',
        3,
      );
      trail(
        [
          [1, 0],
          [2, 0],
          [3, 0],
        ],
        '#eead44',
        3.6,
      );
      trail(
        [
          [2, 0],
          [2, 1],
          [2, 2],
          [2, 3],
        ],
        '#7fca8c',
      );
      trail(
        [
          [1, -3],
          [2, -3],
          [3, -3],
        ],
        '#e28067',
        4,
      );
      trail(
        [
          [-2, 2],
          [-1, 2],
          [0, 2],
          [1, 2],
        ],
        '#72c98c',
      );
      trail(
        [
          [0, 3],
          [1, 3],
          [2, 3],
        ],
        '#f6b84c',
        3,
      );
      if (opt.areas?.some((z) => z.id === 'closure'))
        trail(
          [
            [-1, -1],
            [-1, -2],
          ],
          '#cf5960',
          4,
          true,
        );
      trail(
        [
          [0, -5],
          [1, -5],
          [2, -5],
          [3, -5],
        ],
        '#8dd59f',
      );
    }
    if (opt.areas) for (const zone of opt.areas) paintReport(ctx, project, zone, three);

    if (!opt.traffic && opt.areas?.some((z) => z.id === 'closure')) {
      ctx.setLineDash([4, 5]);
      paint(
        ctx,
        walk([
          [-1, -1],
          [-1, -2],
        ]).map(mapPoint),
        null,
        '#cf5960',
        3.8,
      );
      ctx.setLineDash([]);
    }
    const occupied = [
      ...(opt.areas || []).map((z) => mapPoint(z.pt)),
      result.me,
      ...Object.keys(routeSpec).map((k) => result[k]),
    ];
    if (!opt.tiny) renderLabels(ctx, project, zoom, three, w, h, points.map(mapPoint), occupied);

    if (dest || opt.path) {
      const progress = clip(Number(opt.progress) || 0, 0, 1),
        leg = trace(points, progress);
      result.me = mapPoint(leg.me);
      if (dest) result.hazard = mapPoint(node(...dest[1]));
      result.leg = leg;
      const st = clip(zoom ** 0.4, 0.9, 1.35);
      const next = leg.next.map(mapPoint),
        done = leg.done.map(mapPoint);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (progress > 0) {
        paint(ctx, done, null, '#ffffffdd', 7 * st);
        paint(ctx, done, null, '#959fb9', 4.5 * st);
      }
      if (progress < 1) {
        paint(ctx, next, null, '#ffffffed', 10.4 * st);
        paint(ctx, next, null, '#195acc', 7.4 * st);
        paint(ctx, next, null, '#3681fa', 4.8 * st);
        for (let i = 1; i < next.length; i++) {
          const a = next[i - 1],
            b = next[i],
            dx = b.x - a.x,
            dy = b.y - a.y;
          const hit = opt.hits?.[points.length - next.length + i - 1];
          if (hit) {
            const col = ['traffic', 'dust', 'animal'].includes(hit) ? '#e99b28' : '#df5249';
            paint(ctx, [a, b], null, col, 7 * st);
          }
          if (Math.hypot(dx, dy) < 36) continue;
          ctx.save();
          ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
          ctx.rotate(Math.atan2(dy, dx));
          ctx.scale(st, st);
          paint(
            ctx,
            [
              { x: -2, y: -2.3 },
              { x: 0.8, y: 0 },
              { x: -2, y: 2.3 },
            ],
            null,
            '#fff',
            1.7,
          );
          ctx.restore();
        }
      }
    }
    if (bearing) {
      ctx.restore();
      const flat = result.world;
      result.world = (x, y) => {
        let pt = rr(x, y, -bearing);
        return flat(pt.x, pt.y);
      };
      result.project = (p) => {
        let a = mapPoint(p);
        return rr(a.x, a.y, bearing);
      };
      for (let k of ['center', 'me', 'hazard', ...Object.keys(routeSpec)])
        result[k] = rr(result[k].x, result[k].y, bearing);
    }
    return result;
  };
})();
