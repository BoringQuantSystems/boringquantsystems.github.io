/* checks the matching against a slow, independent list-based reference */
import { Book, Flow } from "../docs/book.js";
let s = 7;
const r = () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const b = new Book();
let ref = [],
  trades = 0,
  N = 2e5,
  A = (c, m) => {
    if (!c) throw Error(m);
  };
for (let i = 0; i < N; i++) {
  if (r() < 0.42 && b.live.length) {
    const o = b.live[Math.floor(r() * b.live.length)];
    ref = ref.filter((x) => x.id != o.id);
    b.cancel(o);
  } else {
    const side = r() < 0.5 ? 1 : -1,
      mk = r() < 0.15,
      p = mk ? side * 1e9 : Math.floor((r() - 0.5) * 60) - side * 6,
      q = 1 + Math.floor(r() * 20);
    const x = b.submit(side, p, q, !mk);
    let left = q;
    const T = [];
    while (left) {
      const c = ref
        .filter((o) => o.side == -side && (side > 0 ? o.p <= p : o.p >= p))
        .sort((u, v) => side * (u.p - v.p) || u.id - v.id)[0];
      if (!c) break;
      const n = Math.min(left, c.q);
      c.q -= n;
      left -= n;
      T.push({ p: c.p, q: n, maker: c.id });
      if (!c.q) ref = ref.filter((o) => o != c);
    }
    if (left && !mk) ref.push({ id: x.id, side, p, q: left });
    A(JSON.stringify(T) == JSON.stringify(x.T), "trades differ at " + i);
    trades += T.length;
  }
  A(b.bid < b.ask, "crossed");
  A(b.live.length == ref.length, "count");
  const bb = Math.max(...ref.filter((o) => o.side > 0).map((o) => o.p)),
    ba = Math.min(...ref.filter((o) => o.side < 0).map((o) => o.p));
  A(bb == b.bid && ba == b.ask, "best " + i);
  if (i % 50 == 0 || i == N - 1) {
    const S = (L) =>
      JSON.stringify(
        L.map((o) => [o.id, o.side, o.p, o.q]).sort((u, v) => u[0] - v[0]),
      );
    A(S(b.live) == S(ref), "resting orders differ at " + i);
  }
}
const rest = b.live.reduce((a, o) => a + o.q, 0);
A(b.added == 2 * b.traded + rest + b.cancelled + b.dropped, "quantity");
console.log(
  "PASS",
  N,
  "events",
  trades,
  "trades identical, never crossed, quantity conserved",
);
const f = new Flow(r);
const m = [],
  sp = [];
let n = 0,
  t0 = Date.now();
for (let i = 0; i < 60 * 600; i++) {
  const e = f.step(1 / 60);
  n += e.length;
  A(f.b.bid < f.b.ask);
  if (i % 60 == 0) {
    m.push(f.mid);
    sp.push(f.b.ask - f.b.bid);
  }
}
A(n > 0 && isFinite(f.mid), "the flow stopped");
console.log(
  "10 min flow, events",
  n,
  "ms",
  Date.now() - t0,
  "mid range",
  Math.min(...m),
  Math.max(...m),
  "mean spread",
  sp.reduce((a, b) => a + b) / sp.length,
  "orders",
  f.b.live.length,
);
