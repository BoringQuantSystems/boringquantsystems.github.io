import { Flow } from "./book.js";
import { Geo, rng } from "./gl.js";

/* The opening: an order book that trades while you watch. Each line is the whole book at one moment. */
export const HEROES = {};
const BV = `#version 300 es
precision highp float;precision highp sampler2D;uniform sampler2D H;uniform mat4 V;uniform vec4 G;uniform vec3 C;uniform vec3 eye;out float y,vol,gap,X,lev,Z,top;out vec3 W;
/* G: columns, rows, head, fraction. C: price at the centre, width of a price step, distance between lines */
void main(){int n=int(G.y),c=gl_VertexID>>1,age=gl_InstanceID;int row=(int(G.z)-age+2*n)%n;vec4 t=texelFetch(H,ivec2(c,row),0);lev=t.w+float(c);X=(lev-C.x)*C.y;Z=age==0?0.:-(float(age-1)+G.w)*C.z;float dn=float(gl_VertexID&1);
 top=t.x;vol=t.y;gap=t.z;y=dn*.62;W=vec3(X,t.x-y,Z);gl_Position=V*vec4(W,1.);}`;
const BF = `#version 300 es
precision highp float;in float y,vol,gap,X,lev,Z,top;in vec3 W;uniform float gain,px,far,wide;out vec4 o;
const vec3 ICE=vec3(.60,.83,.92),DEEP=vec3(.10,.25,.34);
void main(){float e=length(vec2(dFdx(y),dFdy(y)))+1e-6,d=y/e,fr=exp2(Z/far)*smoothstep(-far*3.2,-far*2.2,Z),side=1.-smoothstep(wide*.45,wide,abs(X)),now=smoothstep(-.12,0.,Z);
 float w=px*mix(1.,2.,now),ln=1.-smoothstep(w,w+1.1,d);
 float g=abs(fract(lev/10.+.5)-.5)*10.,ge=fwidth(lev),mesh=1.-smoothstep(.04+ge*.3,.12+ge*1.1,g);
 float v=vol*vol;vec3 c=mix(DEEP,ICE,clamp(.25+vol*.9+now,0.,1.));
 float k=ln*(.13+.95*v+1.*now)+(.012+.17*v+.05*mesh)*exp(-y*7.);
 c=c*k+vec3(.75,.93,1.)*gap*(ln*.55+.10*exp(-y*9.));
 o=vec4(c*fr*side*gain,1.);}`;
HEROES.book = (R) => {
  const gl = R.gl,
    P = R.prog(BV, BF),
    NX = 260,
    NT = 230,
    DX = 0.052,
    DZ = 0.082,
    RATE = 17,
    r = rng(20),
    F = new Flow(r),
    SP = DZ * RATE;
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, NX, NT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const vao = gl.createVertexArray(),
    row = new Float32Array(NX * 4),
    h = new Map(),
    vv = new Map();
  const past = Array.from({ length: NT }, () => new Float32Array(NX * 4));
  let head = 0,
    frac = 0,
    cx = 0,
    T = 0,
    heat = 0;
  const lift = (c) => 0.0105 * c ** 0.68;
  const MAXP = 2600,
    MAXL = 900,
    bp = new Float32Array(MAXP * 8),
    bl = new Float32Array(MAXL * 16),
    mp = R.buf(bp, true),
    ml = R.buf(bl, true);
  let tr = [],
    fall = [];
  const at = (p) => h.get(p) || 0;
  function shape(dt) {
    const b = F.b,
      m = F.mid;
    cx += (m - cx) * Math.min(1, dt * 0.55);
    const base = Math.round(cx) - NX / 2,
      a = Math.min(1, dt * 9),
      av = Math.min(1, dt * 7);
    let c = 0;
    const set = (p, H) => {
      const o = h.get(p),
        v = Math.min(1, Math.sqrt(b.size(p) / 75)),
        w = vv.get(p) || 0;
      h.set(p, o == null ? H : o + (H - o) * a);
      vv.set(p, w + (v - w) * av);
    };
    for (let p = Math.floor(b.bid); p >= base - 2; p--) {
      c += b.size(p);
      set(p, lift(c));
    }
    c = 0;
    for (let p = b.ask; p <= base + NX + 2; p++) {
      c += b.size(p);
      set(p, lift(c));
    }
    /* a burst can empty one side: the best price is then infinite */ for (
      let p = Math.max(b.bid + 1, base - 2), e = Math.min(b.ask, base + NX + 3);
      p < e;
      p++
    )
      set(p, 0);
    for (let i = 0; i < NX; i++) {
      const p = base + i;
      row[i * 4] = at(p);
      row[i * 4 + 1] = vv.get(p) || 0;
      row[i * 4 + 2] = p >= b.bid && p <= b.ask ? 1 : 0;
      row[i * 4 + 3] = base;
    }
    if (h.size > 1600)
      for (const p of h.keys())
        if (Math.abs(p - cx) > 400) {
          h.delete(p);
          vv.delete(p);
        }
  }
  const put = () => {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, head, NX, 1, gl.RGBA, gl.FLOAT, row);
    past[head].set(row);
  };
  function events(ev) {
    for (const e of ev) {
      if (e.k == 2) tr.push({ p: e.p, t: T, q: e.q, j: r() });
      if (e.k == 0 && Math.abs(e.p - cx) < NX * 0.42 && fall.length < 230)
        fall.push({
          k: 0,
          p: e.p,
          t: T,
          q: e.q,
          l: 0.55 + 0.4 * r(),
          z: -r() * r() * 1.2,
        });
      if (e.k == 1 && r() < 0.35 && fall.length < 300)
        fall.push({ k: 1, p: e.p, t: T, q: e.q, l: 0.7, z: 0 });
      if (e.k == 2 && e.q > 5 && fall.length < 330)
        fall.push({ k: 2, p: e.p, s: e.s, t: T, q: e.q, l: 0.9, z: 0 });
    }
  }
  function step(dt) {
    T += dt;
    events(F.step(dt));
    if (heat > 0) {
      heat -= dt;
      events(F.market(hs, 26));
    }
    shape(dt);
    frac += dt * RATE;
    put();
    if (frac >= 1) {
      frac -= 1;
      head = (head + 1) % NT;
      put();
    }
    const o = T - NT / RATE;
    while (tr.length && (tr[0].t < o || tr.length > MAXP - 400)) tr.shift();
    fall = fall.filter((f) => T - f.t < f.l);
  }
  let hs = 1;
  for (let i = 0; i < 900; i++) F.step(0.03);
  F.mid = (F.b.bid + F.b.ask) / 2;
  cx = F.mid;
  for (let i = 0; i < NT * 3; i++) step(1 / RATE / 3);
  const line = (j, a, b, k0, k1, H) => {
    bl.set(
      [a[0], a[1], a[2], 0, 0, 1, k0, H, b[0], b[1], b[2], 0, 0, 1, k1, H],
      j,
    );
    return j + 16;
  };
  function up() {
    let j = 0,
      n = 0;
    const X = (p) => (p - cx) * DX;
    for (const e of tr) {
      const a = T - e.t,
        s = Math.min(1, Math.sqrt(e.q) / 6);
      bp.set(
        [
          X(e.p),
          0.03 + 0.5 * Math.exp(-a * 5) * s * e.j,
          -a * SP,
          0,
          0,
          1,
          (1.5 + 3.4 * s) * (1 + 1.2 * Math.exp(-a * 4)),
          1,
        ],
        n,
      );
      n += 8;
    }
    for (const f of fall) {
      const u = (T - f.t) / f.l,
        x = X(f.p),
        y = at(f.p);
      if (f.k == 0) {
        const q = Math.min(1, 0.25 + f.q / 26),
          e = u * u,
          Y = y + 1.7 * (1 - e);
        j = line(
          j,
          [x, Y + 0.5 * u, f.z],
          [x, Y, f.z],
          0,
          q * Math.min(1, u * 5),
          0,
        );
        bp.set([x, Y, f.z, 0, 0, 1, 1 + 2 * q, 0], n);
        n += 8;
      } else if (f.k == 1) {
        bp.set([x, y + 0.7 * u, 0, 0, 0, 1, 1.7 * (1 - u), 0], n);
        n += 8;
      } else {
        const z = -(T - f.t) * SP,
          H = (0.35 + Math.min(1.5, f.q * 0.05)) * (1 - (1 - u) ** 3);
        j = line(j, [x, 0.03, z], [x, H, z], 1.3 * (1 - u), 0, 1);
        bp.set([x, H, z, 0, 0, 1, 2.4 * (1 - u), 1], n);
        n += 8;
      }
    }
    R.update(ml, bl, j);
    R.update(mp, bp, n);
  }
  const sky = new Geo(5);
  for (let i = 0; i < 700; i++) {
    const a = sky.r() * 6.28,
      y = 0.05 + sky.r() ** 1.5 * 0.9,
      q = 30 + sky.r() * 14;
    sky.pt(
      [
        q * Math.cos(a) * Math.sqrt(1 - y * y),
        q * y,
        q * Math.sin(a) * Math.sqrt(1 - y * y),
      ],
      (0.4 + sky.r() ** 6 * 2) * 4.2,
    );
  }
  const mS = R.mesh(sky);
  /* front lines first, with a depth test: what a nearer line hides is never shaded */
  const land = {
    deep: 1,
    run(gl, V, cam, w, hh, gain) {
      const u = P.u;
      gl.useProgram(P.p);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(u.H, 0);
      gl.uniformMatrix4fv(u.V, false, V);
      gl.uniform4f(u.G, NX, NT, head, frac);
      gl.uniform3f(u.C, cx, DX, DZ);
      gl.uniform1f(u.gain, gain);
      gl.uniform1f(u.px, Math.max(0.35, hh / 2200));
      gl.uniform1f(u.far, 5.6);
      gl.uniform1f(u.wide, 6.4);
      gl.bindVertexArray(vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, NX * 2, NT);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
    },
  };
  /* a point on the surface, k lines back */
  const back = (x, k) => {
    const o = past[(head - k + NT) % NT],
      i = Math.max(0, Math.min(NX - 1, Math.round(cx + x / DX - o[3])));
    return [x, o[i * 4] + 0.03, -(k - 1 + frac) * DZ];
  };
  up();
  const X = (p) => (p - cx) * DX;
  return {
    cap: 2.6e6,
    F,
    step(dt) {
      step(dt);
      up();
    },
    settle() {},
    hit() {
      heat = 0.55;
      hs = F.mid > cx ? -1 : 1;
    },
    items: () => [
      { m: mS, gain: 0.6 },
      land,
      { m: { L: ml }, gain: 0.8 },
      { m: { P: mp }, gain: 1 },
    ],
    view: {
      sway: 0.12,
      yaw: 0.3,
      pit: 0.31,
      D: 9.6,
      at: [0, 0.62, -2.4],
      sx: 0.14,
      eye2: [0.2, 2.2, 3.2],
      at2: [0, 0.2, -6],
      nar: 11,
      sy: 0.3,
      pmin: 0.16,
      ky: 0.25,
    },
    marks: [
      {
        t: "Buyers wait here",
        s: "each line is the whole book at one moment",
        a: () => back(-2.5, 58),
        lx: 0.3,
        ly: 0.14,
      },
      {
        t: "Trades",
        s: "red, where a buyer meets a seller",
        a: () => [X(F.mid), 0.03, 0],
        h: 1,
        lx: 0.62,
        ly: 0.88,
      },
      {
        t: "Sellers wait here",
        s: "brighter where more orders rest",
        a: () => back(2.9, 40),
        lx: 0.76,
        ly: 0.14,
      },
    ],
  };
};
