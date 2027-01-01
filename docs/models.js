import { add, rng, sub } from "./gl.js";

export const MODELS = {
  /* queues of orders at each price; the first in the queue trades */
  nanobook(g) {
    for (let s = -1; s <= 1; s += 2)
      for (let k = 0; k < 6; k++) {
        const n = [2, 4, 3, 6, 4, 5][(k + (s > 0 ? 2 : 0)) % 6],
          x = s * (0.17 + k * 0.215);
        for (let j = 0; j < n; j++) {
          const H = 0.12 + 0.1 * ((k * 7 + j * 5 + (s > 0 ? 3 : 0)) % 4),
            h = k == 0 && j == 0 ? 1 : 0;
          g.box(
            [x, -0.62 + H / 2, 0.72 - j * 0.27],
            [0.16, H, 0.22],
            h ? 2.2 : 0.55,
            h,
            h ? 0 : 6,
          );
        }
        g.line([x, -0.62, 0.9], [x, -0.62, -0.95], 0.5);
      }
    g.path(
      [
        [-1.4, -0.62, 0.9],
        [1.4, -0.62, 0.9],
        [1.4, -0.62, -0.95],
        [-1.4, -0.62, -0.95],
      ],
      0.7,
      0,
      true,
    );
    for (const s of [-1, 1]) {
      const p = [];
      let c = 0;
      for (let k = 0; k < 6; k++) {
        const y = -0.45 + c * 0.052;
        p.push([s * (0.08 + k * 0.215), y, -0.95]);
        c += [2, 4, 3, 6, 4, 5][(k + (s > 0 ? 2 : 0)) % 6];
        const z = -0.45 + c * 0.052;
        p.push([s * (0.08 + k * 0.215), z, -0.95]);
        p.push([s * (0.08 + (k + 1) * 0.215), z, -0.95]);
      }
      g.path(p, 1.1);
      for (const q of p) g.line([q[0], -0.62, -0.95], q, 0.3);
    }
    const a = [];
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      a.push([-0.17 + 0.34 * t, -0.3 + 0.42 * Math.sin(t * 3.1416), 0.72]);
    }
    g.path(a, 1.7, 1);
  },
  /* eleven rules rest on three axioms */
  proofs(g) {
    const T = [],
      A = [];
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * 6.2832;
      T.push([1.12 * Math.cos(a), 0.82, 1.12 * Math.sin(a)]);
    }
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * 6.2832 + 0.5;
      A.push([0.3 * Math.cos(a), -0.98, 0.3 * Math.sin(a)]);
    }
    const lay = [T];
    for (let l = 1; l < 5; l++) {
      const n = [11, 16, 13, 8, 5][l],
        R = [1.12, 1, 0.78, 0.55, 0.4][l],
        L = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.2832 + l * 0.37 + g.r() * 0.15;
        L.push([R * Math.cos(a), 0.82 - l * 0.37, R * Math.sin(a)]);
      }
      lay.push(L);
    }
    lay.push(A);
    const near = (p, L) =>
      [...L].sort(
        (a, b) => Math.hypot(...sub(a, p)) - Math.hypot(...sub(b, p)),
      );
    for (let l = 0; l < 5; l++)
      for (const p of lay[l])
        for (const q of near(p, lay[l + 1]).slice(0, 2)) g.line(p, q, 0.75);
    for (let l = 1; l < 5; l++) for (const p of lay[l]) g.pt(p, 2.2);
    for (const p of T) {
      g.box(p, [0.15, 0.15, 0.15], 1.1);
      g.pt(p, 3);
    }
    for (const p of A) g.box(p, [0.2, 0.1, 0.2], 1.5);
    g.ring([0, 0.82, 0], 1.12, 1, 80, 0.6).ring(
      [0, -1.03, 0],
      0.52,
      1,
      60,
      0.8,
    );
    let p = T[2];
    const c = [];
    for (let l = 0; l < 5; l++) {
      const q = near(p, lay[l + 1])[0];
      for (let i = 0; i < 9; i++) c.push(add(p, sub(q, p), i / 9));
      p = q;
    }
    c.push(p);
    g.path(c, 1.9, 1);
    g.pt(T[2], 5, 1);
  },
  /* weights that change with time, and the value of the account above them */
  "nanobook-python"(g) {
    const N = 15,
      K = 4,
      W = [];
    for (let i = 0; i < N; i++) {
      const w = [];
      for (let k = 0; k < K; k++)
        w.push(0.35 + Math.sin(i * 0.42 + k * 1.9) * 0.24 + 0.1 * g.r());
      const s = w.reduce((a, b) => a + b);
      W.push(w.map((v) => v / s));
    }
    for (let i = 0; i < N; i++) {
      let y = -0.95;
      const x = -1.25 + (2.5 * i) / (N - 1);
      for (let k = 0; k < K; k++) {
        const h = W[i][k] * 0.85;
        g.box(
          [x, y + h / 2, 0],
          [0.12, h - 0.025, 0.5],
          [0.95, 0.6, 0.4, 0.25][k],
        );
        y += h;
      }
    }
    const p = [];
    let v = 0.12;
    const r = rng(9);
    for (let i = 0; i <= 140; i++) {
      v += (r() - 0.46) * 0.05;
      p.push([-1.25 + (2.5 * i) / 140, v, 0]);
    }
    for (let i = 0; i < 140; i += 2) g.line(p[i], [p[i][0], -0.06, 0], 0.17);
    g.path(p, 1.8, 1);
    g.pt(p[140], 5, 1);
    g.line([-1.35, -0.06, 0], [1.35, -0.06, 0], 0.6).line(
      [-1.35, -0.97, 0.25],
      [1.35, -0.97, 0.25],
      0.7,
    );
  },
  /* three gates; one order goes through, one stops */
  "nanobook-risk"(g) {
    [
      [-0.55, 0.92],
      [0.1, 0.7],
      [0.75, 0.48],
    ].forEach(([z, s]) => {
      const f = (q, Z) => [
        [-q, -q, Z],
        [q, -q, Z],
        [q, q, Z],
        [-q, q, Z],
      ];
      for (const Z of [z - 0.06, z + 0.06]) {
        g.path(f(s, Z), 1.2, 0, true);
        g.path(f(s - 0.13, Z), 0.8, 0, true);
      }
      const a = f(s, z),
        b = f(s - 0.13, z);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        g.quad(a[i], a[j], b[j], b[i], 2.2);
        g.line(f(s, z - 0.06)[i], f(s, z + 0.06)[i], 1);
        for (let t = 1; t < 14; t++) {
          const u = t / 14;
          g.line(
            add(a[i], sub(a[j], a[i]), u),
            add(b[i], sub(b[j], b[i]), u),
            0.35,
          );
        }
      }
    });
    const p = [];
    for (let i = 0; i <= 40; i++) p.push([0.04, 0.02, -1.35 + (2.7 * i) / 40]);
    g.path(p, 1.8, 1);
    g.box([0.04, 0.02, 1.35], [0.13, 0.13, 0.13], 2.2, 1);
    for (const [x, y, z] of [
      [-0.44, 0.4, 0.03],
      [0.62, -0.55, -0.62],
      [-0.7, -0.3, -0.62],
    ]) {
      g.path(
        [
          [x, y, -1.35],
          [x, y, z],
        ],
        0.9,
      );
      g.box([x, y, z], [0.12, 0.12, 0.12], 1.1);
      g.path(
        [
          [x - 0.12, y - 0.12, z + 0.07],
          [x + 0.12, y + 0.12, z + 0.07],
        ],
        1,
      ).path(
        [
          [x - 0.12, y + 0.12, z + 0.07],
          [x + 0.12, y - 0.12, z + 0.07],
        ],
        1,
      );
    }
  },
  /* one plug, two sockets */
  "nanobook-broker"(g) {
    g.lathe(
      [-1.2, 0, 0],
      [
        [0.0, -0.18],
        [0.34, -0.18],
        [0.38, -0.1],
        [0.38, 0.14],
        [0.3, 0.2],
        [0.12, 0.24],
        [0.12, 0.42],
      ],
      0,
      36,
      0.8,
      0,
      1,
    );
    for (const s of [-1, 1]) {
      const c = [1, s * 0.56, 0];
      g.box(c, [0.5, 0.62, 0.62], 0.7, 0, 30);
      g.box([0.74, s * 0.56, 0], [0.05, 0.3, 0.3], 1.3);
      for (let i = 0; i < 4; i++)
        g.line(
          [0.76, s * 0.56 - 0.21 + i * 0.14, 0.31],
          [1.24, s * 0.56 - 0.21 + i * 0.14, 0.31],
          0.6,
        );
      for (let m = 0; m < 7; m++) {
        const a = (m / 7) * 6.2832,
          p = [];
        for (let i = 0; i <= 40; i++) {
          const t = i / 40,
            e = t * t * (3 - 2 * t),
            q = 0.075 * (1 + 0.5 * Math.sin(t * 3.14));
          p.push([
            -0.78 + 1.5 * t,
            s * 0.56 * e + q * Math.cos(a + t * 4),
            q * Math.sin(a + t * 4),
          ]);
        }
        g.path(p, m == 0 && s > 0 ? 1.8 : 0.6, m == 0 && s > 0 ? 1 : 0);
      }
    }
  },
  /* what you hold, what you want, and the order that closes the gap */
  "nanobook-rebalancer"(g) {
    const a = [0.9, 0.45, 0.7, 0.3, 0.6],
      b = [0.55, 0.75, 0.7, 0.62, 0.35];
    for (let i = 0; i < 5; i++) {
      const x = -1 + i * 0.5,
        A = a[i] * 1.35,
        B = b[i] * 1.35;
      g.box([x, -0.85 + A / 2, -0.5], [0.24, A, 0.24], 0.45, 0, 10);
      g.box([x, -0.85 + B / 2, 0.5], [0.24, B, 0.24], 1, 0, 10);
      const h = Math.abs(a[i] - b[i]) > 0.33 ? 1 : 0,
        p = [];
      for (let k = 0; k <= 24; k++) {
        const t = k / 24;
        p.push([
          x,
          -0.85 + A + (B - A) * t + 0.32 * Math.sin(t * 3.1416),
          -0.5 + t,
        ]);
      }
      g.path(p, h ? 1.8 : 1, h);
      g.pt(p[24], h ? 4 : 2.4, h);
    }
    for (const z of [-0.5, 0.5])
      g.path(
        [
          [-1.25, -0.86, z - 0.2],
          [1.25, -0.86, z - 0.2],
          [1.25, -0.86, z + 0.2],
          [-1.25, -0.86, z + 0.2],
        ],
        0.7,
        0,
        true,
      );
  },
};
/* IBM card code: rows 0..11 are 12, 11, 0, 1..9 */
export function hollerith(c) {
  c = c.toUpperCase();
  const n = "ABCDEFGHI".indexOf(c),
    m = "JKLMNOPQR".indexOf(c),
    s = "STUVWXYZ".indexOf(c);
  if (n >= 0) return [0, 3 + n];
  if (m >= 0) return [1, 3 + m];
  if (s >= 0) return [2, 4 + s];
  if (c >= "0" && c <= "9") return [2 + +c];
  if (c == "-") return [1];
  if (c == ";") return [1, 5 + 3, 8 + 2];
  return [];
}
