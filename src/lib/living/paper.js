/* The order slip: one sheet of paper that lives on the whole lively page. It hangs from a strip of tape and moves in the air.
   <div data-paper></div>                                 once on the page
   <i data-slip="order" data-rows="6" data-flat="0"></i>  where it should hang, which side of it to show, how many lines are filled in
   data-rows="scroll" fills the lines in as you scroll: data-at="0.14,0.18,…" says when each one is written.
   The words come from P.opt.slips. Every slip is also described in the page's own text, so the drawing is hidden from screen readers. */
import { clamp, mix, smooth, spring, pull, program } from "./core.js";
import { formation } from "./index.js";

const TW = 768, TH = 1160, H = TH / TW;               // the drawing on the paper, and the paper's height when its width is 1
const C = 5, R = 14, UC = 13, UR = 40;                // threads that are simulated, and points that are drawn
const VS = `#version 300 es
in vec3 p;in vec3 n;in vec2 t;uniform vec2 S;uniform float cam,pad,k;uniform vec2 off;out vec2 u;out vec3 nn;
void main(){vec3 q=p;u=t;nn=n;if(k>1.5&&k<2.5){u=(t-.5)*(1.+pad)+.5;q.xy+=off+(t-.5)*vec2(1.,-1.)*pad*off.y*-9.;q.z-=40.;}float w=max(.1,1.-q.z/cam);gl_Position=vec4(q.xy/S*2.,-q.z/6000.*w,w);}`;
const FS = `#version 300 es
precision highp float;in vec2 u;in vec3 nn;uniform sampler2D tx;uniform float k,pad,al;uniform vec3 paper;out vec4 o;
float teeth(vec2 v){float s=1./22.,y=min(v.y,1.-v.y)*${H.toFixed(4)};return length(vec2(mod(v.x,s)-s*.5,y))-s*.3;}
void main(){
 if(k>2.5){float e=min(u.x,1.-u.x),z=.02*abs(fract(u.y*7.)-.5);float a=smoothstep(z,z+.012,e);float l=.94+.1*sin(u.y*9.+u.x*3.);o=vec4(vec3(1.,.353,.122)*l,1.)*a*.9*al;return;}
 if(k>1.5){vec2 d=max(abs(u-.5)-(.5-pad*.22),0.)*vec2(1.,${H.toFixed(4)});float a=1.-smoothstep(0.,pad*.62,length(d));o=vec4(.09,.05,.03,1.)*a*a*.26*al;return;}
 float d=teeth(u),a=smoothstep(0.,max(fwidth(d),1e-4),d);if(a<.02)discard;
 vec3 n=normalize(nn);bool front=n.z>0.;vec4 ink=texture(tx,u);vec3 c=front?paper*(1.-ink.a)+ink.rgb:paper*.96;
 if(!front)n=-n;float l=.80+.27*dot(n,normalize(vec3(-.42,.5,.76)));c*=l;c+=vec3(1.,.95,.85)*.05*smoothstep(.2,.9,-n.x);
 o=vec4(min(c,1.)*a*al,a*al);}`;
const TAPE = [[-0.17, 0.045, 0, 0], [0.17, 0.065, 1, 0], [-0.165, -0.065, 0, 1], [0.175, -0.045, 1, 1]];
const SHEET = { white: [1, 0.998, 0.985], yellow: [1, 0.9, 0.48], pink: [1, 0.775, 0.83] };
const INK = "#27318f", GREY = "#77736a", RED = "#d3301f";

/* where the slip is right now, for the messages that fly into it */
export const slip = { x: 0, y: 0, w: 300, h: 450, on: 0 };

export function paper(P, el) {
  const doc = el.ownerDocument, cv = doc.createElement("canvas"), gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true });
  const api = { name: "paper", el, stop() { cv.remove(); gl?.getExtension("WEBGL_lose_context")?.loseContext(); } };
  if (!gl) return api;
  cv.className = "paper-canvas"; cv.setAttribute("aria-hidden", "true"); el.append(cv);
  const faces = P.opt.slips, css = P.win.getComputedStyle(doc.documentElement), family = (v) => css.getPropertyValue(v).trim() || "sans-serif";
  const display = `${family("--font-bricolage")}, ${family("--font-geist")}, sans-serif`, plain = `${family("--font-geist")}, sans-serif`;

  /* ---- the drawing on the paper ---- */
  const art = doc.createElement("canvas"); art.width = TW; art.height = TH;
  const x = art.getContext("2d"), logo = new Path2D("M4 2h12a14 14 0 0 1 0 28H4v-2a3 3 0 0 0 0-6v-3a3 3 0 0 0 0-6v-3a3 3 0 0 0 0-6Zm9 8v12h3a6 6 0 0 0 0-12Z");
  const text = (s, px, py, size, weight, fam, color, max, right) => {
    x.font = `${weight} ${size}px ${fam}`; const w = x.measureText(s).width; if (w > max) x.font = `${weight} ${Math.max(18, (size * max) / w)}px ${fam}`;
    x.fillStyle = color; x.textAlign = right ? "right" : "left"; x.fillText(s, px, py); return Math.min(w, max);
  };
  const paint = (face, written) => {
    x.clearRect(0, 0, TW, TH); x.textBaseline = "alphabetic";
    x.save(); x.translate(56, 66); x.scale(2, 2); x.fillStyle = "#ff5a1f"; x.fill(logo, "evenodd"); x.restore();
    text(face.title, 136, 116, 46, 600, display, "#1a1a18", 400); if (face.no) text(face.no, TW - 58, 116, 38, 600, plain, RED, 170, true);
    x.fillStyle = "#1a1a18"; x.fillRect(56, 156, TW - 112, 3);
    const top = 160, rows = face.rows, step = Math.min(210, (TH - top - 96) / rows.length), big = Math.min(1.25, step / 150);
    rows.forEach((r, i) => {
      const y = top + step * (i + 1), k = clamp(written - i); x.fillStyle = "rgba(39,49,143,.28)"; x.fillRect(56, y, TW - 112, 2);
      text(r[0], 58, y - step + 30 + 14 * big, 29, 500, plain, GREY, TW - 116);
      if (k <= 0) { if (r[3] && written > i - 0.99) text("?", 58, y - 20, 62, 700, display, RED, 200); return; }
      /* the pen moves from left to right */
      x.save(); x.beginPath(); x.rect(50, y - step, (TW - 90) * k, step + 12); x.clip();
      let px = 58; if (r[2]) { const w = text(r[2], px, y - 22, 44, 500, display, GREY, 240); x.fillStyle = RED; x.fillRect(px - 6, y - 40, w + 12, 5); px += w + 30; }
      const room = TW - 58 - px, words = r[1].split(" "); x.font = `600 ${62 * big}px ${display}`;
      if (x.measureText(r[1]).width > room * 1.3 && words.length > 3) { let n = 1, least = 1e9; for (let j = 1; j < words.length; j++) { const longer = Math.max(words.slice(0, j).join(" ").length, words.slice(j).join(" ").length); if (longer <= least) { least = longer; n = j; } } text(words.slice(0, n).join(" "), px, y - 22 - 52 * big, 47 * big, 600, display, INK, room); text(words.slice(n).join(" "), px, y - 20, 47 * big, 600, display, INK, room); }
      else text(r[1], px, y - 22, 62 * big, 600, display, INK, room);
      x.restore();
    });
    if (face.stamp && written > rows.length) {
      const k = clamp((written - rows.length) * 3), s = mix(1.7, 1, smooth(k)); x.save(); x.translate(TW * 0.6, TH * (face.stampAt || 0.7)); x.rotate(-0.2); x.scale(s, s); x.globalAlpha = k * 0.9;
      x.font = `800 82px ${display}`; const w = Math.min(520, x.measureText(face.stamp).width), hh = 74; x.lineWidth = 9; x.strokeStyle = RED; x.beginPath(); x.roundRect(-w / 2 - 34, -hh, w + 68, hh * 2, 20); x.stroke();
      x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = RED; if (x.measureText(face.stamp).width > 520) x.font = `800 ${(82 * 520) / x.measureText(face.stamp).width}px ${display}`; x.fillText(face.stamp, 0, 6); x.restore();
    }
  };
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic"); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  let fonts = false, dirty = true; Promise.all([doc.fonts.load(`600 40px ${display}`), doc.fonts.load(`500 40px ${plain}`)]).catch(() => {}).then(() => { fonts = dirty = true; });

  /* ---- the sheet: C by R threads, taped along the middle of the top ---- */
  const at = (c, r) => (r * C + c) * 3, now = new Float32Array(C * R * 3), old = new Float32Array(C * R * 3), rest = new Float32Array(C * R * 3);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const v = r / (R - 1), i = at(c, r); rest[i] = c / (C - 1) - 0.5; rest[i + 1] = -v * H; rest[i + 2] = 0.1 * v * v; }
  now.set(rest); old.set(rest);
  const links = [], link = (c, r, d, s, k) => { if (c < 0 || c >= C || s >= R || r >= R) return; const a = at(d, r), b = at(c, s); links.push([a, b, Math.hypot(rest[a] - rest[b], rest[a + 1] - rest[b + 1]), k]); };
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { link(c + 1, r, c, r, 1); link(c, r, c, r + 1, 1); link(c + 1, r + 1, c, r, 0.7); link(c - 1, r + 1, c, r, 0.7); link(c + 2, r, c, r, 0.5); link(c, r, c, r + 2, 0.22); }
  const held = (c, r) => r === 0 && c > 0 && c < C - 1;
  const f = [0, 0, 0];
  const move = (T, dt, push) => {
    const h = Math.min(dt, 1 / 30) / 2;
    for (let s = 0; s < 2; s++) {
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        if (held(c, r)) continue; const i = at(c, r), v = r / (R - 1);
        const air = Math.sin(T * 1.15 - v * 2.4) * 0.5 + Math.sin(T * 0.47 + c * 0.5) * 0.5 + Math.sin(T * 2.3 - v * 5 + c) * 0.18;
        const near = push.on ? Math.exp(-((now[i] - push.x) ** 2 + (now[i + 1] - push.y) ** 2) * 9) : 0;
        f[0] = push.ax * v + near * push.vx * 7 + Math.sin(T * 0.6 - v) * 0.12; f[1] = -5 + push.ay * v; f[2] = air * (0.35 + v) + v * v - near * push.speed * 9 + push.az * v;
        for (let j = 0; j < 3; j++) { const p = now[i + j]; now[i + j] += clamp(p - old[i + j], -0.04, 0.04) * 0.982 + f[j] * h * h; old[i + j] = p; }
      }
      for (let n = 0; n < 9; n++) for (let m = 0; m < links.length; m++) {
        const L = links[m], a = L[0], b = L[1], len = L[2], k = L[3];
        const dx = now[b] - now[a], dy = now[b + 1] - now[a + 1], dz = now[b + 2] - now[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5, q = ((d - len) / d) * 0.5 * k;
        const ha = a < C * 3 && a > 0 && a < (C - 1) * 3, hb = b < C * 3 && b > 0 && b < (C - 1) * 3, wa = ha ? 0 : hb ? 2 : 1, wb = hb ? 0 : ha ? 2 : 1;
        now[a] += dx * q * wa; now[a + 1] += dy * q * wa; now[a + 2] += dz * q * wa; now[b] -= dx * q * wb; now[b + 1] -= dy * q * wb; now[b + 2] -= dz * q * wb;
      }
    }
  };

  /* ---- drawing it ---- */
  const g = program(gl, VS, FS), vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const pts = (UC + 1) * (UR + 1), mesh = new Float32Array((pts + 4) * 8), vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, mesh.byteLength, gl.DYNAMIC_DRAW);
  [["p", 3, 0], ["n", 3, 12], ["t", 2, 24]].forEach(([n, s, o]) => { const l = gl.getAttribLocation(g.p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 32, o); });
  const idx = []; for (let r = 0; r < UR; r++) for (let c = 0; c < UC; c++) { const a = r * (UC + 1) + c, b = a + UC + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } const sheetN = idx.length; idx.push(pts, pts + 2, pts + 1, pts + 1, pts + 2, pts + 3);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  /* the threads, smoothed: first along each thread, then across. Everything is worked out once and kept in arrays, 60 times a second is a lot */
  const curve = (n, m) => Array.from({ length: n + 1 }, (_, i) => { const f = (i / n) * (m - 1), k = Math.min(m - 2, f | 0), t = f - k, lim = (q) => clamp(q, 0, m - 1); return [lim(k - 1), k, k + 1, lim(k + 2), 0.5 * (-t + 2 * t * t - t * t * t), 0.5 * (2 - 5 * t * t + 3 * t * t * t), 0.5 * (t + 4 * t * t - 3 * t * t * t), 0.5 * (t * t * t - t * t)]; });
  const down = curve(UR, R), across = curve(UC, C), half = new Float32Array((UR + 1) * C * 3), sheet = new Float32Array(pts * 3), UW = UC + 1;
  const smoothSheet = (flat) => {
    for (let r = 0, o = 0; r <= UR; r++) { const k = down[r]; for (let c = 0; c < C; c++) for (let j = 0; j < 3; j++) { const q = c * 3 + j, w = C * 3; half[o++] = now[k[0] * w + q] * k[4] + now[k[1] * w + q] * k[5] + now[k[2] * w + q] * k[6] + now[k[3] * w + q] * k[7]; } }
    for (let r = 0, o = 0; r <= UR; r++) for (let c = 0; c <= UC; c++) { const k = across[c], w = r * C * 3; for (let j = 0; j < 3; j++) { const x0 = half[w + k[0] * 3 + j] * k[4] + half[w + k[1] * 3 + j] * k[5] + half[w + k[2] * 3 + j] * k[6] + half[w + k[3] * 3 + j] * k[7]; sheet[o++] = mix(x0, j === 0 ? c / UC - 0.5 : j === 1 ? (-r / UR) * H : 0, flat); } }
  };

  const anchors = P.all("[data-slip]").map((e) => ({ e, face: e.dataset.slip, scroll: e.dataset.rows === "scroll", rows: +e.dataset.rows || 0, at: (e.dataset.at || "").split(",").map(Number), flat: +e.dataset.flat || 0, tilt: (+e.dataset.tilt || 0) * 0.01745 }));
  const s = { x: spring(), y: spring(), w: spring(200), r: spring(), yaw: spring(), flat: spring(), lean: spring() };
  let cur = null, face = null, next = null, written = 0, drawn = "", turns = 0, away = 9, hit = 0, px = 0, py = 0, first = true;
  const place = (a) => { const r = P.rect(a.e), w = Math.min(r.width, r.height / H); return { x: r.left + r.width / 2 - P.w / 2, y: P.h / 2 - r.top - (r.height - w * H) / 2, w, top: r.top, bottom: r.bottom, mid: r.top + r.height / 2 }; };
  /* the toy on the page changes the price, and shakes the slip when the answer is no */
  P.on(P.win, "docket:price", (e) => { const f = faces.price; f.rows[2] = [f.rows[2][0], e.detail.margin]; f.rows[3] = [f.rows[3][0], e.detail.price, e.detail.was || ""]; if (face === f) { if (!e.detail.refuse) written = Math.min(written, 2); dirty = true; } hit = e.detail.refuse ? 1 : 0; });

  api.step = (T, dt) => {
    let best = null, bd = 1e9; for (const a of anchors) { const b = P.beatOf(a.e); if (b && !b.on) continue; const l = place(a); if (!l.w || l.bottom < P.h * 0.12 || l.top > P.h * 0.92) continue; const d = Math.abs(l.mid - P.h / 2); if (d < bd) { bd = d; best = { a, l }; } }
    const was = cur; cur = best && best.a; away = cur ? 0 : away + dt;
    cv.style.visibility = away > 1.2 ? "hidden" : "visible"; slip.on = cur ? 1 : 0; if (away > 1.2) return;
    const l = best ? best.l : { x: s.x.x, y: P.h / 2 + s.w.x * H + 260, w: s.w.x }, still = P.calm;
    if (first || still) { s.x.x = l.x; s.y.x = best ? l.y : l.y; s.w.x = l.w; first = false; }
    /* it moves with the page, and only the difference is left to the spring */
    if (cur && cur === was) { s.x.x += (l.x - px) * 0.9; s.y.x += (l.y - py) * 0.9; } else if (cur && !was && s.y.x > P.h / 2) { s.x.x = l.x; s.w.x = l.w; } px = l.x; py = l.y;
    const vx = s.x.v, vy = s.y.v; pull(s.x, l.x, 46, 0.72, dt); pull(s.y, l.y, 46, 0.78, dt); pull(s.w, l.w, 50, 0.95, dt); pull(s.flat, cur ? cur.flat : 0, 40, 1, dt); pull(s.r, (cur ? cur.tilt : 0) + (hit > 0 ? Math.sin(T * 34) * 0.05 * hit : 0), hit > 0 ? 400 : 60, 0.7, dt); hit = Math.max(0, hit - dt * 2.2);
    const cx = P.pointer.x - P.w / 2, cy = P.h / 2 - P.pointer.y, W = s.w.x; pull(s.lean, P.pointer.seen && !still ? clamp((cx - s.x.x) / P.w, -0.5, 0.5) * 0.3 * (1 - s.flat.x) : 0, 30, 0.8, dt);

    /* another side of the order: the slip turns round once, and has the new words when it faces you again */
    const want = cur ? faces[cur.face] : null; if (want && want !== (next || face)) { if (!face || still || s.y.x - W * H > P.h / 2) { face = want; next = null; written = still ? 9 : 0; dirty = true; } else { next = want; turns++; } }
    pull(s.yaw, turns * Math.PI * 2, 34, 0.82, dt); if (next && s.yaw.x > (turns - 0.5) * Math.PI * 2 - 0.4) { face = next; next = null; written = 0; dirty = true; }
    if (!face) return;
    let goal = cur ? cur.rows : written; if (cur && cur.scroll) { const at = P.progress(cur.e); goal = 0; for (const a of cur.at) goal += smooth(clamp((at - a) / 0.04)); }
    if (cur && !next) written = still || (cur.scroll && Math.abs(goal - written) < 1.2) ? goal : written < goal ? Math.min(goal, written + dt * 3.2) : Math.max(goal, written - dt * 9);
    const key = face.title + written.toFixed(2); if ((key !== drawn || dirty) && fonts) { drawn = key; dirty = false; paint(face, written); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art); gl.generateMipmap(gl.TEXTURE_2D); }

    /* being carried, touched and blown about */
    if (!still) { const pv = P.pointer, dx = clamp((pv.x - (pv.lx ?? pv.x)) / W, -0.2, 0.2), dy = clamp((pv.y - (pv.ly ?? pv.y)) / W, -0.2, 0.2); pv.lx = pv.x; pv.ly = pv.y; const sp = Math.hypot(dx, dy) / dt;
      move(T, dt, { on: sp > 0.05 && P.pointer.seen, x: (cx - s.x.x) / W, y: (cy - s.y.x) / W, vx: (dx / dt) * 0.7, speed: Math.min(4, sp), ax: clamp(-(s.x.v - vx) / dt / W, -14, 14) * 0.5, ay: clamp(-(s.y.v - vy) / dt / W, -14, 14) * 0.4, az: clamp(s.yaw.v, -6, 6) * 0.5 + clamp(-s.y.v / W, -5, 5) * 0.7 }); }

    const yaw = s.yaw.x + s.lean.x, cyw = Math.cos(yaw), syw = Math.sin(yaw), cr = Math.cos(s.r.x), sr = Math.sin(s.r.x), F = clamp(s.flat.x);
    const put = (i, a0, a1, a2, n0, n1, n2, u, w) => {
      const X = a0 * W, Y = a1 * W, Z = a2 * W, X1 = X * cyw + Z * syw, nx = n0 * cyw + n2 * syw, o = i * 8;
      mesh[o] = s.x.x + X1 * cr - Y * sr; mesh[o + 1] = s.y.x + X1 * sr + Y * cr; mesh[o + 2] = Z * cyw - X * syw;
      mesh[o + 3] = nx * cr - n1 * sr; mesh[o + 4] = nx * sr + n1 * cr; mesh[o + 5] = n2 * cyw - n0 * syw; mesh[o + 6] = u; mesh[o + 7] = w;
    };
    smoothSheet(F); let i = 0;
    for (let r = 0; r <= UR; r++) for (let c = 0; c <= UC; c++, i++) {
      const l = (r * UW + Math.max(0, c - 1)) * 3, m = (r * UW + Math.min(UC, c + 1)) * 3, t = (Math.max(0, r - 1) * UW + c) * 3, b = (Math.min(UR, r + 1) * UW + c) * 3;
      const ax = sheet[m] - sheet[l], ay = sheet[m + 1] - sheet[l + 1], az = sheet[m + 2] - sheet[l + 2], bx = sheet[b] - sheet[t], by = sheet[b + 1] - sheet[t + 1], bz = sheet[b + 2] - sheet[t + 2];
      const n0 = az * by - ay * bz, n1 = ax * bz - az * bx, n2 = ay * bx - ax * by, len = Math.sqrt(n0 * n0 + n1 * n1 + n2 * n2) || 1;
      put(i, sheet[i * 3], sheet[i * 3 + 1], sheet[i * 3 + 2], n0 / len, n1 / len, n2 / len, c / UC, r / UR);
    }
    for (const [a, b, u, w] of TAPE) put(i++, a, b, 0.012, 0, 0, 1, u, w);

    const dpr = Math.min(2, P.win.devicePixelRatio || 1) * Math.max(0.7, P.quality), cw = Math.round(P.w * dpr), ch = Math.round(P.h * dpr); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    gl.viewport(0, 0, cw, ch); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(g.p); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh);
    gl.uniform2f(g.u("S"), P.w, P.h); gl.uniform1f(g.u("cam"), 1700); gl.uniform1f(g.u("al"), 1); gl.uniform3fv(g.u("paper"), SHEET[face.paper || "white"]);
    const pad = mix(0.2, 0.09, F); gl.uniform1f(g.u("pad"), pad); gl.uniform2f(g.u("off"), W * mix(0.05, 0.012, F), -W * mix(0.11, 0.03, F));
    gl.disable(gl.DEPTH_TEST); gl.uniform1f(g.u("k"), 2); gl.drawElements(gl.TRIANGLES, sheetN, gl.UNSIGNED_SHORT, 0);
    gl.enable(gl.DEPTH_TEST); gl.uniform1f(g.u("k"), 1); gl.drawElements(gl.TRIANGLES, sheetN, gl.UNSIGNED_SHORT, 0);
    gl.disable(gl.DEPTH_TEST); gl.uniform1f(g.u("k"), 3); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, sheetN * 2);
    Object.assign(slip, { x: s.x.x, y: s.y.x, w: W, h: W * H });
  };
  return api;
}

/* The messages leave the air one by one and land on the line they belong to. The first few have a line of their own. */
const LAND = [[0.14, 0], [0.3, 2], [0.42, 3], [0.82, 4]];
formation("file", (i, c) => {
  const r = c.r, [when, row] = LAND[i] || [0.08 + r[0] * 0.44, r[1] * 5], own = i < LAND.length, k = smooth(clamp((c.p - when + 0.13) / 0.13)), a = i * 2.39996, d = 0.45 + 0.6 * Math.sqrt((i + 1) / c.n);
  const side = c.W < 760 ? 0 : -c.W * 0.06, sway = Math.sin(c.t * 0.7 + i) * 10;
  /* those with a line of their own wait below the words, clear of the slip */
  const hx = own ? (c.W < 760 ? 0 : Math.max(-c.W * 0.45, -580) + 150 + (i % 2) * 60) : side + Math.cos(a) * d * c.W * 0.5, hy = own ? -c.H * (0.4 - (3 - i) * 0.05 * (c.p < 0.5 ? 1 : 0)) + sway : Math.sin(a) * d * c.H * 0.5 + sway, w = c.size * (own ? 1.05 : 0.55 + r[2] * 0.4);
  const top = 160 / TH, tx = slip.x, ty = slip.y - slip.h * (top + ((TH - 160 - 96) / 6 / TH) * (row + 0.55)), lift = Math.sin(k * Math.PI) * 170, ww = mix(w, slip.w * 0.8, k);
  return [mix(hx, tx, k), mix(hy, ty, k), mix(r[2] * 240 - 200, 30, k) + lift, Math.sin(c.t * 0.5 + i) * 0.2 * (1 - k), Math.cos(c.t * 0.4 + i * 2) * 0.28 * (1 - k), (r[3] - 0.5) * 0.4 * (1 - k), ww, ww * c.ratio, slip.on * clamp((1 - k) * 7), 0.06 * (1 - k)];
});
