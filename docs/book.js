/* A limit order book: price first, then time. Whole-number prices and sizes.
   Order flow: random limit orders, market orders and cancels (Smith, Farmer, Gillemot, Krishnamurthy 2003),
   with large orders split into runs of small ones on the same side (Lillo, Mike, Farmer 2005). */
export class Book {
  constructor() {
    this.lv = new Map();
    this.bid = -Infinity;
    this.ask = Infinity;
    this.live = [];
    this.id = 0;
    this.added = this.traded = this.cancelled = this.dropped = 0;
  }
  size(p) {
    const l = this.lv.get(p);
    return l ? l.s : 0;
  }
  /* side 1 buys, -1 sells. rest=false: what does not trade at once is dropped. */
  submit(side, p, q, rest = true) {
    const T = [];
    let left = q;
    this.added += q;
    while (left > 0) {
      const b = side > 0 ? this.ask : this.bid;
      if (!isFinite(b) || (side > 0 ? b > p : b < p)) break;
      const l = this.lv.get(b),
        o = l.o[0],
        n = Math.min(left, o.q);
      o.q -= n;
      l.s -= n;
      left -= n;
      this.traded += n;
      T.push({ p: b, q: n, maker: o.id });
      if (!o.q) {
        l.o.shift();
        this.drop(o);
        if (!l.o.length) {
          this.lv.delete(b);
          this.next(-side, b);
        }
      }
    }
    const id = ++this.id;
    if (left && rest) {
      let l = this.lv.get(p);
      if (!l) this.lv.set(p, (l = { o: [], s: 0, side }));
      const o = { id, side, p, q: left, i: this.live.length };
      l.o.push(o);
      l.s += left;
      this.live.push(o);
      if (side > 0) this.bid = Math.max(this.bid, p);
      else this.ask = Math.min(this.ask, p);
    } else this.dropped += left;
    return { id, T, left };
  }
  drop(o) {
    const e = this.live.pop();
    if (e !== o) {
      this.live[o.i] = e;
      e.i = o.i;
    }
  }
  next(side, p) {
    let b = side > 0 ? -Infinity : Infinity;
    for (let k = 1; k < 400; k++) {
      const l = this.lv.get(p - side * k);
      if (l && l.side == side) {
        b = p - side * k;
        break;
      }
    }
    if (!isFinite(b))
      for (const [q, l] of this.lv)
        if (l.side == side) b = side > 0 ? Math.max(b, q) : Math.min(b, q);
    if (side > 0) this.bid = b;
    else this.ask = b;
  }
  cancel(o) {
    const l = this.lv.get(o.p);
    l.o.splice(l.o.indexOf(o), 1);
    l.s -= o.q;
    this.cancelled += o.q;
    this.drop(o);
    if (!l.o.length) {
      this.lv.delete(o.p);
      if (o.p == (o.side > 0 ? this.bid : this.ask)) this.next(o.side, o.p);
    }
  }
}
export class Flow {
  constructor(r, W = 130) {
    this.r = r;
    this.W = W;
    this.b = new Book();
    this.mid = 0;
    this.run = [0, 1];
    this.out = [];
    const b = this.b;
    for (let k = 1; k <= W; k++)
      for (const s of [1, -1])
        for (let j = 0; j < 3; j++) b.submit(s, -s * k, this.q(-s * k));
  }
  q(p) {
    const u = this.r();
    return Math.max(
      1,
      Math.min(90, Math.round(1.6 * u ** -0.72 * (p % 10 == 0 ? 2.4 : 1))),
    );
  }
  step(dt) {
    const r = this.r,
      b = this.b,
      W = this.W,
      poi = (l) => {
        let n = 0,
          p = Math.exp(-l),
          s = p,
          u = r();
        while (u > s && n < 200) {
          n++;
          p *= l / n;
          s += p;
        }
        return n;
      },
      ev = [];
    const L = poi(300 * dt),
      C = poi(0.42 * b.live.length * dt),
      M = poi(17 * dt);
    const add = (n) => {
      for (let i = 0; i < n; i++) {
        const s = r() < 0.5 ? 1 : -1;
        let k = 1 + Math.floor(r() ** 1.15 * W);
        let p = s > 0 ? b.ask - k : b.bid + k;
        if (r() < 0.22) p = Math.round(p / 10) * 10;
        if (s > 0 ? p >= b.ask : p <= b.bid) continue;
        const q = this.q(p);
        b.submit(s, p, q);
        ev.push({ k: 0, s, p, q });
      }
    };
    const can = (n) => {
      for (let i = 0; i < n && b.live.length > 200; i++) {
        const o = b.live[Math.floor(r() * b.live.length)];
        if (b.size(o.p) == o.q && (o.p == b.bid || o.p == b.ask) && r() < 0.5)
          continue;
        b.cancel(o);
        ev.push({ k: 1, s: o.side, p: o.p, q: o.q });
      }
    };
    add(L);
    can(C);
    for (let i = 0; i < M; i++) {
      if (this.run[0]-- <= 0) {
        this.run[0] = Math.min(90, Math.round(3 * r() ** -0.7));
        this.run[1] = r() < 0.5 - this.mid * 0.012 ? 1 : -1;
      }
      this.market(
        r() < 0.86 ? this.run[1] : -this.run[1],
        2 + Math.floor(4 * r() ** -0.45),
        ev,
      );
    }
    if (isFinite(b.bid) && isFinite(b.ask)) this.mid = (b.bid + b.ask) / 2;
    return ev;
  }
  market(s, q, ev = []) {
    const x = this.b.submit(s, s * 1e9, q, false);
    for (const t of x.T) ev.push({ k: 2, s, p: t.p, q: t.q });
    return ev;
  }
}
