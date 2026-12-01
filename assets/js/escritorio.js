(() => {
"use strict";
const IMG_W = 1680, IMG_H = 944;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" }[c]));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const narrow = () => innerWidth <= 760;
const store = { get(k){ try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v){ try { localStorage.setItem(k, v); } catch (e) {} } };

/* ================= contenido: se carga desde contenido.json ================= */
const STATUS = { idea:["Idea","var(--idea)"], desarrollo:["En desarrollo","var(--dev)"], investigacion:["Investigando","var(--inv)"], validacion:["En validación","var(--val)"],
  uso:["En uso","var(--live)"], personal:["En uso personal","var(--personal)"], activo:["Activo","var(--live)"], publicado:["Publicado","var(--val)"] };
/* categorías de proyectos (vienen de contenido.json): dan el color del marco y de las pantallas de acento */
let CATS = [];
const CAT = (p) => { const c = CATS.find(x => x.id === p.cat); return c ? [c.nombre, c.color] : ["Proyecto", "#8A8F99"]; };
const LOOKS = { papel:"paper", cuaderno:"notebook", mapa:"route", vidrio:"glass", tarjeta:"card", pantalla:"screen" };
let UPDATED = "", NOW = "", PROJECTS = [], SECTIONS = {}, OBJECTS = [], SECTION_KEYS = [], REDES = {};
function useContent(c){
  UPDATED = c.actualizado || "";
  CATS = (c.categorias || []).filter(x => x && x.id).map(x => ({ id:x.id, nombre:x.nombre || x.id, color:/^#[0-9a-f]{3,8}$/i.test(x.color || "") ? x.color : "#8A8F99" }));
  PROJECTS = (c.proyectos || []).map(p => ({ id:p.id, mono:p.iniciales, name:p.nombre, cat:p.categoria || "",
    st:STATUS[p.estado] ? p.estado : "idea", d:p.descripcion, how:p.mostrarComo === false ? "" : (p.comoLoHice || ""), last:p.ultimaVersion || "",
    acts:p.acciones || [], slides:Array.isArray(p.pantallas) ? p.pantallas : [], feat:p.destacado !== false }));
  SECTIONS = {};
  for (const [k, sec] of Object.entries(c.secciones || {})) SECTIONS[k] = {
    look:LOOKS[sec.estilo] || "paper", rot:sec.inclinacion, kicker:sec.etiqueta, title:sec.titulo, lead:sec.bajada,
    items:(sec.entradas || []).map(e => ({ feature:!!e.destacado, meta:e.dato, t:e.titulo, d:e.texto, href:e.enlace, link:e.textoEnlace, copy:e.copiar })) };
  OBJECTS = (c.objetos || []).map(o => ({ key:o.clave, name:o.nombre, what:o.abre, lamp:o.clave === "lampara" })).filter(o => WIDE[o.key] && (o.lamp || SECTIONS[o.key]));
  SECTION_KEYS = Object.keys(SECTIONS).filter(k => WIDE[k]);
  NOW = c.ahora || (SECTIONS["en-que-ando"] && SECTIONS["en-que-ando"].items[0] ? SECTIONS["en-que-ando"].items[0].t : "");
  REDES = c.redes || {};
}
/* zonas de cada objeto, en % de cada foto */
const WIDE = {
  proyectos:{ x:35.1, y:47.7, w:17, h:23 },
  columnas:{ x:39.5, y:71.5, w:25.4, h:13.5 },
  "en-que-ando":{ x:62.2, y:74.2, w:17, h:9.6 },
  recorrido:{ x:43, y:0.5, w:20.8, h:41.5, below:true },
  observatorio:{ x:4.8, y:4, w:19.8, h:38, below:true },
  conversemos:{ x:21.5, y:68.5, w:8.5, h:10.5 },
  recomendaciones:{ x:27, y:76.3, w:12.3, h:6.8 },
  "sobre-mi":{ x:56.5, y:60.6, w:14.9, h:10.2 },
  herramientas:{ x:76.2, y:59.9, w:4.5, h:13.2 },
  escuchando:{ x:69, y:35.5, w:7.4, h:15.5 },
  lampara:{ x:61.9, y:19, w:9.2, h:18 }
};
const SEATED = {
  proyectos:{ x:33.3, y:67.3, w:29.2, h:9.2, zs:1.6 },
  columnas:{ x:34, y:75.5, w:29, h:21, zs:1.8 },
  "en-que-ando":{ x:64.5, y:77, w:23, h:17, zs:1.9 },
  recorrido:{ x:36.5, y:0.5, w:23, h:31, zs:1.7, below:true },
  observatorio:{ x:0.5, y:1, w:17, h:49, zs:1.6, below:true },
  conversemos:{ x:13, y:66, w:12, h:17, zs:2.0 },
  recomendaciones:{ x:16.5, y:83, w:17, h:12.5, zs:2.0 },
  "sobre-mi":{ x:62, y:54, w:15, h:14, zs:2.0 },
  herramientas:{ x:81.5, y:59, w:6.5, h:14, zs:2.2 },
  escuchando:{ x:72.5, y:25, w:8.8, h:20, zs:1.9 },
  lampara:{ x:62, y:7, w:11, h:18 }
};
const SCREEN_QUAD = [[36.13,40.68],[59.17,40.36],[59.64,65.47],[35.95,65.78]];
const CHAIR = { x:1.2, y:55, w:22.6, h:44.5 };
/* el laptop en cada foto: ancla del movimiento entre estar de pie y sentado */
const LW = { x:43.6, y:60.3 }, LP = { x:47.9, y:57.5 }, LRATIO = 17 / 29.2;

/* ================= texturas generadas ================= */
function noiseURL(size, alpha){
  const c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d"), img = g.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i+1] = img.data[i+2] = v; img.data[i+3] = alpha; }
  g.putImageData(img, 0, 0); return c.toDataURL("image/png");
}
function contourURL(w, h, { bg, line, levels = 16, step = 6, seed = 1.3, width = 1 }){
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d");
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  const cols = Math.ceil(w / step) + 1, rows = Math.ceil(h / step) + 1, F = new Float32Array(cols * rows);
  const f = (x, y) => Math.sin(x * .0062 + seed) * Math.cos(y * .0081 - seed * .7) + .55 * Math.sin((x * .6 + y) * .0105 + seed * 2.1) + .35 * Math.cos(Math.hypot(x - w * .62, y - h * .4) * .017) + .22 * Math.sin(x * .021 - y * .014 + seed);
  let mn = Infinity, mx = -Infinity;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const v = f(i * step, j * step); F[j * cols + i] = v; mn = Math.min(mn, v); mx = Math.max(mx, v); }
  g.strokeStyle = line; g.lineWidth = width; g.lineJoin = "round";
  for (let L = 1; L < levels; L++) {
    const iso = mn + (mx - mn) * L / levels; g.beginPath();
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
      const a = F[j*cols+i], b = F[j*cols+i+1], cc = F[(j+1)*cols+i+1], d = F[(j+1)*cols+i];
      const k = (a > iso ? 8 : 0) | (b > iso ? 4 : 0) | (cc > iso ? 2 : 0) | (d > iso ? 1 : 0);
      if (k === 0 || k === 15) continue;
      const x = i * step, y = j * step, t = (p, q) => (iso - p) / (q - p);
      const T = [x + step * t(a, b), y], R = [x + step, y + step * t(b, cc)], B = [x + step * t(d, cc), y + step], Lf = [x, y + step * t(a, d)];
      const seg = (p, q) => { g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); };
      switch (k) {
        case 1: case 14: seg(Lf, B); break;
        case 2: case 13: seg(B, R); break;
        case 3: case 12: seg(Lf, R); break;
        case 4: case 11: seg(T, R); break;
        case 6: case 9: seg(T, B); break;
        case 7: case 8: seg(Lf, T); break;
        case 5: seg(T, R); seg(Lf, B); break;
        case 10: seg(Lf, T); seg(B, R); break;
      }
    }
    g.stroke();
  }
  return c.toDataURL("image/png");
}
function makeTextures(){
  const root = document.documentElement.style;
  root.setProperty("--grain-film", `url(${noiseURL(140, 255)})`);
  root.setProperty("--grain-paper", `url(${noiseURL(160, 16)})`);
  root.setProperty("--contour-dark", `linear-gradient(160deg,rgba(10,13,20,.35),rgba(10,13,20,.85)), url(${contourURL(880, 560, { bg:"#0B0F18", line:"rgba(227,178,98,.16)", levels:18 })})`);
  root.setProperty("--contour-paper", `url(${contourURL(600, 900, { line:"rgba(120,90,50,.13)", levels:14, seed:2.4, step:7 })})`);
}

/* ================= cámara ================= */
const POSES = {
  stand: { yaw:8,  pitch:-1.5, s:1.22, tx:2,  ty:2.6 },
  seat:  { yaw:0,  pitch:0,    s:1.025,tx:0,  ty:0 }
};
let pose = { ...POSES.seat }, bob = 0;
const chair = { cx:0, cy:0, cs:1, cb:0 };
const fx = { blur:10, bright:.25 };
const look = { tx:0, ty:0, x:0, y:0 };
const OVERSCAN = { desk:1.12, phone:1.05 };   /* cuánto más grande que la pantalla: más = se puede mirar más a los lados */
const LOOK_YAW = 3.2;                           /* grados que gira la cabeza al llevar el cursor al borde */
let pan = 0, panDefault = true, geom = { vw:0, vh:0, sw:0, sh:0, left:0, top:0 };
const state = { phase:"seat", sel:null, lamp:null, manualHour:null, showAll:false, anim:true, seatS:1, mouse:false, idle:false, visited:new Set() };
let sitPromise = null, drag = null;

const viewport = $("viewport"), cam = $("cam"), stage = $("stage"), travel = $("travel"), far = $("far"), near = $("near");
const pov = $("pov"), arrive = $("arrive"), zoomPov = $("zoomPov"), lscreen = $("lscreen");

function layout(){
  const r = viewport.getBoundingClientRect();
  const vw = r.width, vh = r.height, ratio = IMG_W / IMG_H;
  let sw, sh;
  if (vw / vh > ratio) { sw = vw; sh = vw / ratio; } else { sh = vh; sw = vh * ratio; }
  /* la foto es un poco más grande que la pantalla: los bordes se asoman al mirar a los lados */
  const os = narrow() ? OVERSCAN.phone : OVERSCAN.desk;
  sw *= os; sh *= os;
  const maxPan = Math.max(0, (sw - vw) / 2);
  if (panDefault) pan = (0.5 - 0.47) * sw;
  pan = clamp(pan, -maxPan, maxPan);
  geom = { vw, vh, sw, sh, left:(vw - sw) / 2 + pan, top:(vh - sh) / 2 };
  for (const el of [stage, pov]) {
    el.style.width = sw + "px"; el.style.height = sh + "px";
    el.style.transform = `translate(${geom.left}px, ${geom.top}px)`;
  }
  const q = SCREEN_QUAD.map(([x, y]) => [x / 100 * sw, y / 100 * sh]);
  lscreen.style.transform = homography(880, 560, q);
  motes.forEach(m => m.resize(sw, sh)); sparkles.forEach(m => m.resize(sw, sh));
  renderSit(state.seatS, false);
  applyZoom();
  requestAnimationFrame(fitTags);
}

function apply(now){
  const lx = look.x, ly = look.y, t = now / 1000;
  const calm = state.sel ? 0 : 1;
  const br = reduce ? 0 : calm;
  const yaw = pose.yaw + lx * LOOK_YAW * calm + Math.sin(t * .37) * .14 * br;
  /* mirar alrededor: el cursor en el borde muestra lo que había fuera de la pantalla */
  const roomX = Math.max(0, (geom.sw - geom.vw) / 2 - Math.abs(pan)), roomY = Math.max(0, (geom.sh - geom.vh) / 2);
  const px = -lx * 2 * roomX * .8 * calm, py = -ly * 2 * roomY * .65 * calm;
  const pitch = pose.pitch - ly * 1.3 * calm + Math.sin(t * .29 + 1) * .1 * br;
  const im = reduce ? 0 : idleMix;                                   /* reposo: la cámara deriva lenta, como respirando */
  const ty = pose.ty + Math.sin(t * .23 + 2) * .09 * br + Math.sin(t * Math.PI * 2 * 1.6) * bob + Math.sin(t * .07) * .7 * im;
  const tx = pose.tx + Math.sin(t * .05 + 1) * 1.1 * im;
  const sc = pose.s * (1 + (.025 + .02 * Math.sin(t * .045)) * im);
  cam.style.transform = `translate(calc(${tx}% + ${px.toFixed(1)}px), calc(${ty}% + ${py.toFixed(1)}px)) rotateY(${yaw + Math.sin(t * .06) * .6 * im}deg) rotateX(${pitch}deg) scale(${sc})`;
  cam.style.filter = (fx.blur > .05 || Math.abs(fx.bright - 1) > .01) ? `blur(${fx.blur.toFixed(2)}px) brightness(${fx.bright.toFixed(3)})` : "none";
  far.style.transform = `translate(${-lx * 9 * calm}px, ${-ly * 5 * calm}px)`;
  near.style.transformOrigin = "0% 100%";
  near.style.transform = `translate(calc(${chair.cx}% + ${-lx * 34 * calm}px), calc(${chair.cy}% + ${-ly * 12 * calm}px)) scale(${chair.cs})`;
  near.style.filter = chair.cb > .05 ? `blur(${chair.cb.toFixed(2)}px)` : "none";
}
let idleMix = 0;
/* el cuadro se dibuja siempre: si un detalle falla, la cámara y la luz siguen andando */
let loopErr = false;
function loop(now){
  try { frame(now); }
  catch (e) { if (!loopErr) { loopErr = true; console.error(e); } try { apply(now); } catch (_) {} }
  requestAnimationFrame(loop);
}
function frame(now){
  idleMix += ((state.idle ? 1 : 0) - idleMix) * (state.idle ? .004 : .05);
  look.x += (look.tx - look.x) * .035;   /* más bajo = la mirada sigue al cursor con más calma */
  look.y += (look.ty - look.y) * .035;
  apply(now);
  const glow = lampLevel();
  motes[0].draw(state.seatS < .999 ? glow : 0);
  motes[1].draw(state.seatS > .5 ? glow : 0);
  const { day, dim } = lightAt(hourNow()), t = now / 1000;
  const sunLvl = day * (1 - .6 * dim) * (.72 + .28 * Math.sin(t * .21) * Math.sin(t * .13 + 1));   /* nubes que pasan: la luz sube y baja muy lento */
  motes[2].draw(state.seatS < .999 ? sunLvl : 0);
  motes[3].draw(state.seatS > .5 ? sunLvl : 0);
  sparkles[0].draw(state.seatS < .999 ? day : 0, state.seatS < .999 ? 1 - day : 0);
  sparkles[1].draw(state.seatS > .5 ? day : 0, state.seatS > .5 ? 1 - day : 0);
  drawEq();
}
const wait = (ms) => new Promise(r => setTimeout(r, reduce ? 0 : ms));
function timeline(ms, fn){
  return new Promise(res => {
    if (reduce || ms <= 0) { fn(1); return res(); }
    const t0 = performance.now();
    const step = (now) => { const t = clamp((now - t0) / ms); fn(t); if (t < 1) requestAnimationFrame(step); else res(); };
    requestAnimationFrame(step);
  });
}
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
/* curva del movimiento entre de pie y sentado: arranca suave, acelera y aterriza lento */
const E = (s) => s < .4 ? .4 * Math.pow(s / .4, 3) : .4 + .6 * (1 - Math.pow(1 - (s - .4) / .6, 3));
const dE = (s) => s < .4 ? 3 * Math.pow(s / .4, 2) : 3 * Math.pow(1 - (s - .4) / .6, 2);
const bump = (h, c, w) => Math.exp(-Math.pow((h - c) / w, 2));

/* ================= pantalla del laptop en perspectiva ================= */
function homography(w, h, q){
  const src = [[0,0],[w,0],[w,h],[0,h]], A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = q[i];
    A.push([x, y, 1, 0, 0, 0, -u*x, -u*y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v*x, -v*y]); b.push(v);
  }
  for (let c = 0; c < 8; c++) {
    let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    for (let r = 0; r < 8; r++) { if (r === c) continue; const f = A[r][c] / A[c][c]; for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; }
  }
  const m = b.map((v, i) => v / A[i][i]);
  return `matrix3d(${m[0]},${m[3]},0,${m[6]},${m[1]},${m[4]},0,${m[7]},0,0,1,0,${m[2]},${m[5]},0,1)`;
}

/* ================= de pie ↔ sentado: una sola toma continua ================= */
/* El laptop queda anclado en pantalla mientras la habitación gira y se acerca;
   el cambio de vista ocurre a máxima velocidad, como un corte en cámara. */
function renderSit(s, moveCam = true){
  state.seatS = s;
  const e = E(s), v = dE(s) / 3;
  if (moveCam) {
    for (const k in POSES.seat) pose[k] = lerp(POSES.stand[k], POSES.seat[k], e);
    pose.ty += -1.1 * Math.sin(Math.PI * clamp((s - .62) / .38));          /* el cuerpo baja al sentarse */
    fx.blur = 6 * Math.pow(v, 2.2); fx.bright = 1 - .14 * bump(s, .42, .09);
  }
  const kc = clamp(e * 1.4);
  chair.cx = -34 * kc; chair.cy = 42 * kc; chair.cs = 1 + .42 * kc; chair.cb = 11 * kc;
  const { sw, sh } = geom;
  const lwx = LW.x / 100 * sw, lwy = LW.y / 100 * sh, lpx = LP.x / 100 * sw, lpy = LP.y / 100 * sh;
  const px = lerp(lwx, lpx, e), py = lerp(lwy, lpy, e);
  const sW = lerp(1, 1 / LRATIO, e), sP = sW * LRATIO;
  travel.style.transform = s > 0 ? `translate(${px}px,${py}px) scale(${sW}) translate(${-lwx}px,${-lwy}px)` : "none";
  arrive.style.transform = s < 1 ? `translate(${px}px,${py}px) rotate(${(-2.4 * (1 - e)).toFixed(3)}deg) scale(${sP}) translate(${-lpx}px,${-lpy}px)` : "none";
  pov.style.opacity = smooth(.31, .5, s);
  pov.style.visibility = s > .001 ? "visible" : "hidden";
  const m = smooth(.26, .82, s);
  const mask = s >= .94 ? "none" : `radial-gradient(ellipse ${(22 + 175 * m).toFixed(1)}% ${(20 + 160 * m).toFixed(1)}% at ${LP.x}% ${LP.y}%, #000 48%, transparent 100%)`;
  arrive.style.webkitMaskImage = mask; arrive.style.maskImage = mask;
  stage.style.visibility = s >= .999 ? "hidden" : "visible";
  lscreen.style.opacity = smooth(.8, 1, s);
  viewport.classList.toggle("standing", s < .5);
}
async function sit(){
  if (state.phase === "seat") return;
  if (sitPromise) return sitPromise;
  state.anim = true; updateChrome();
  sitPromise = (async () => {
    lscreen.classList.remove("wake");
    Sound.play("sit");
    await timeline(2900, (t) => renderSit(t));
    fx.blur = 0; fx.bright = 1;
    state.phase = "seat"; state.anim = false;
    if (!reduce) lscreen.classList.add("wake");
    Sound.play("wake");
    updateChrome();
  })();
  await sitPromise; sitPromise = null;
}
async function stand(){
  if (state.anim || state.phase !== "seat") return;
  if (state.sel) { closeSection(true); await wait(650); }
  state.anim = true; updateChrome();
  Sound.play("stand");
  await timeline(2300, (t) => renderSit(1 - t));
  fx.blur = 0; fx.bright = 1;
  state.phase = "stand"; state.anim = false; updateChrome();
}
function ensureSeated(){ return state.phase === "seat" ? (sitPromise || Promise.resolve()) : sit(); }

/* ================= llegada: abrir los ojos frente al escritorio ================= */
let arrived = false, arrivalPromise = null;
function arrival(){
  if (arrivalPromise) return arrivalPromise;
  arrivalPromise = (async () => {
    renderSit(1, false);
    $("curtain").classList.add("gone");
    await timeline(1900, (t) => {
      const e = easeOut(t);
      fx.blur = 10 * Math.pow(1 - e, 1.6);
      fx.bright = lerp(.25, 1, e);
      pose.s = lerp(1.1, POSES.seat.s, e);
      pose.ty = lerp(-1.4, 0, e);
    });
    fx.blur = 0; fx.bright = 1; pose = { ...POSES.seat };
    state.anim = false; arrived = true;
    if (!reduce) lscreen.classList.add("wake");
    $("hud").classList.add("ready");
    updateChrome();
  })();
  return arrivalPromise;
}

/* ================= interfaz del computador ================= */
/* el computador: 8 proyectos destacados a la vista; el resto en "Ver más". Cada proyecto se abre como una serie de pantallas */
const SLIDE_TYPES = new Set(["portada", "texto", "cifra", "pasos", "imagen", "cita", "paso"]);
function slideHTML(sl, p, step){
  const [cn] = CAT(p), [label] = STATUS[p.st], t = SLIDE_TYPES.has(sl.tipo) ? sl.tipo : "texto";
  const bg = ["oscuro", "claro", "acento"].includes(sl.fondo) ? sl.fondo : "oscuro";
  const img = typeof sl.imagen === "string" && /^(img\/|https:\/\/)/.test(sl.imagen) ? sl.imagen : "";
  let h = "";
  if (t === "portada") h = `<div class="k">${esc(cn)} · ${label}</div><h4>${esc(sl.titulo || p.name)}</h4><p>${esc(sl.texto || p.d)}</p>`;
  else if (t === "cifra") h = `<div class="big">${esc(sl.cifra || "")}</div><h5>${esc(sl.titulo || "")}</h5>${sl.texto ? `<p>${esc(sl.texto)}</p>` : ""}`;
  else if (t === "pasos") h = `<h4>${esc(sl.titulo || "")}</h4><ol>${String(sl.items || "").split("\n").filter(x => x.trim()).map(x => `<li>${esc(x)}</li>`).join("")}</ol>`;
  else if (t === "imagen") h = img
    ? `<div class="tx">${sl.titulo ? `<h5>${esc(sl.titulo)}</h5>` : ""}${sl.texto ? `<p class="cap">${esc(sl.texto)}</p>` : ""}</div><figure><button type="button" class="zoom-img" aria-label="Ampliar: ${esc(sl.titulo || "imagen")}"><img src="${esc(img)}" alt="${esc(sl.texto || sl.titulo || p.name)}" loading="lazy"><span class="zoom-tag" aria-hidden="true">⤢ Ampliar</span></button></figure>`
    : `${sl.titulo ? `<h5>${esc(sl.titulo)}</h5>` : ""}<p class="dim">${esc(sl.texto || "")}</p>`;
  else if (t === "cita") h = `<blockquote>${esc(sl.titulo || "")}</blockquote>${sl.texto ? `<p class="cap">${esc(sl.texto)}</p>` : ""}`;
  else if (t === "paso") h = `<div class="k">Paso ${step.n} de ${step.total}</div><h4>${esc(sl.titulo || "")}</h4>${sl.texto ? `<p>${esc(sl.texto)}</p>` : ""}${sl.copiar ? `<div class="cpbox"><pre>${esc(sl.copiar)}</pre><button type="button" class="cp" data-cp="${step.i}">Copiar</button></div>` : ""}<button type="button" class="done" data-done="${step.n - 1}">Listo, siguiente →</button>`;
  else h = `<h4>${esc(sl.titulo || "")}</h4><p>${esc(sl.texto || "")}</p>`;
  return `<section class="pjs ${bg} t-${t}"><i class="bar"></i>${h}</section>`;
}
/* visor de imágenes: pantalla completa, pasa entre las imágenes del proyecto; en el celular vertical gira la imagen apaisada */
let viewerEl = null;
function openViewer(items, start, onClose){
  if (!items.length) return;
  closeViewer();
  let i = start, rot = null;
  const prevFocus = document.activeElement;
  const v = document.createElement("div"); v.className = "viewer"; v.setAttribute("role", "dialog"); v.setAttribute("aria-modal", "true"); v.setAttribute("aria-label", "Imagen ampliada");
  v.innerHTML = `<div class="vw-top"><p class="vw-cap"></p><span class="vw-n"></span><button type="button" class="vw-btn vw-rot">Girar</button><button type="button" class="vw-btn vw-x">Cerrar ✕</button></div>
    <div class="vw-stage"><img alt=""></div>
    <div class="vw-nav"><button type="button" class="vw-btn vw-prev" aria-label="Imagen anterior">←</button><span class="vw-dots"></span><button type="button" class="vw-btn vw-next" aria-label="Imagen siguiente">→</button></div>`;
  document.body.appendChild(v); viewerEl = v;
  const img = v.querySelector("img"), stage = v.querySelector(".vw-stage");
  const fit = () => {
    const sw = stage.clientWidth, sh = stage.clientHeight, a = (img.naturalWidth || 16) / (img.naturalHeight || 9);
    const auto = innerHeight > innerWidth && a > 1.15 && innerWidth <= 760;
    const r = rot === null ? auto : rot;
    v.classList.toggle("rot", r);
    v.querySelector(".vw-rot").hidden = !(innerHeight > innerWidth && a > 1.15);
    if (r) { const w = Math.min(sh, sw * a); img.style.width = w + "px"; img.style.height = (w / a) + "px"; }
    else { const w = Math.min(sw, sh * a); img.style.width = w + "px"; img.style.height = (w / a) + "px"; }
  };
  const paint = () => {
    const it = items[i];
    img.onload = fit; img.src = it.src; img.alt = it.alt; if (img.complete) fit();
    const cap = v.querySelector(".vw-cap"); cap.innerHTML = ""; if (it.title) { const b = document.createElement("b"); b.textContent = it.title; cap.appendChild(b); } if (it.text) cap.appendChild(document.createTextNode(it.text));
    v.querySelector(".vw-n").textContent = items.length > 1 ? `${i + 1} de ${items.length}` : "";
    v.querySelector(".vw-nav").hidden = items.length < 2;
    v.querySelector(".vw-dots").innerHTML = items.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("");
  };
  const go = (d) => { i = (i + d + items.length) % items.length; Sound.play("page"); paint(); };
  const close = () => { closeViewer(); if (onClose) onClose(items[i].slide); try { prevFocus && prevFocus.focus({ preventScroll:true }); } catch (e) {} };
  v.querySelector(".vw-x").addEventListener("click", (e) => { e.stopPropagation(); close(); });
  v.querySelector(".vw-prev").addEventListener("click", (e) => { e.stopPropagation(); go(-1); });
  v.querySelector(".vw-next").addEventListener("click", (e) => { e.stopPropagation(); go(1); });
  v.querySelector(".vw-rot").addEventListener("click", (e) => { e.stopPropagation(); rot = !v.classList.contains("rot"); fit(); });
  v.addEventListener("click", (e) => { e.stopPropagation(); if (e.target === v || e.target === stage) close(); });
  let tx = null;
  v.addEventListener("touchstart", (e) => { tx = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive:true });
  v.addEventListener("touchend", (e) => { if (!tx || items.length < 2) return; const t = e.changedTouches[0], dx = t.clientX - tx[0], dy = t.clientY - tx[1]; const d = v.classList.contains("rot") ? dy : dx; if (Math.abs(d) > 50 && Math.abs(d) > Math.abs(v.classList.contains("rot") ? dx : dy)) go(d < 0 ? 1 : -1); tx = null; }, { passive:true });
  v._key = (e) => { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); close(); } else if (e.key === "ArrowRight") { e.stopPropagation(); e.preventDefault(); go(1); } else if (e.key === "ArrowLeft") { e.stopPropagation(); e.preventDefault(); go(-1); } };
  v._fit = () => fit();
  addEventListener("keydown", v._key, true); addEventListener("resize", v._fit);
  paint(); v.querySelector(".vw-x").focus({ preventScroll:true });
}
function closeViewer(){ if (!viewerEl) return; removeEventListener("keydown", viewerEl._key, true); removeEventListener("resize", viewerEl._fit); viewerEl.remove(); viewerEl = null; }

function mountScreen(root){
  const feat = PROJECTS.filter(p => p.feat).slice(0, 8), more = PROJECTS.filter(p => !feat.includes(p));
  const tile = (p) => {
    const [label, col] = STATUS[p.st], [cn, cc] = CAT(p);
    return `<button class="app" type="button" data-app="${p.id}" style="--seal:${cc}"><span class="top"><span class="ic">${esc(p.mono)}</span><span class="sl">${esc(cn)}</span></span><span class="nm">${esc(p.name)}</span><span class="st"><i style="background:${col}"></i>${label}</span></button>`;
  };
  const row = (p) => {
    const [label, col] = STATUS[p.st], [cn, cc] = CAT(p);
    return `<button class="prow" type="button" data-app="${p.id}" style="--seal:${cc}"><i class="dot"></i><span class="nm">${esc(p.name)}</span><span class="tg">${esc(cn)}</span><span class="st"><i style="background:${col}"></i>${label}</span></button>`;
  };
  const used = new Set(PROJECTS.map(p => p.cat));
  const legend = CATS.filter(c => used.has(c.id)).map(c => `<span><i style="background:${c.color}"></i>${esc(c.nombre)}</span>`).join("");
  root.innerHTML = `<div class="sui-bar"><span><b>Pedro Maiz</b> · proyectos</span><span class="sui-clock">--:--</span></div>
    <div class="sui-main">
      <div class="sui-home">
        <div class="sui-head"><div><div class="sui-k">Proyectos e investigaciones</div><div class="sui-h">Hola, soy <i>Pedro.</i></div></div><div class="sui-legend">${legend}</div></div>
        <div class="sui-apps">${feat.map(tile).join("")}</div>
        ${more.length ? `<button class="sui-more" type="button">Ver más proyectos (${more.length}) →</button>` : ""}
      </div>
      <div class="sui-list" hidden>
        <button class="sui-back" type="button">← Destacados</button>
        <div class="sui-k" style="margin-top:16px">Más proyectos</div>
        <div class="sui-rows">${more.map(row).join("")}</div>
      </div>
      <div class="sui-view" hidden></div>
    </div>`;
  const home = root.querySelector(".sui-home"), list = root.querySelector(".sui-list"), view = root.querySelector(".sui-view");
  const show = (el) => { [home, list, view].forEach(x => x.hidden = x !== el); };
  root.querySelector(".sui-more")?.addEventListener("click", (e) => { e.stopPropagation(); Sound.play("key"); show(list); list.querySelector(".prow")?.focus({ preventScroll:true }); });
  list.querySelector(".sui-back").addEventListener("click", (e) => { e.stopPropagation(); Sound.play("key"); show(home); root.querySelector(".sui-more")?.focus({ preventScroll:true }); });
  const open = (btn, from) => {
    const p = PROJECTS.find(x => x.id === btn.dataset.app); if (!p) return;
    const [label, col] = STATUS[p.st], [cn, cc] = CAT(p);
    const slides = p.slides.length ? p.slides : [{ tipo:"portada", fondo:"oscuro" }];
    const acts = p.acts.map((a, i) => a.copiar
      ? `<button class="sui-act" type="button" data-i="${i}">${esc(a.texto || "Copiar")}</button>`
      : (/^https:\/\//.test(a.enlace || "") ? `<a class="sui-act" href="${esc(a.enlace)}" target="_blank" rel="noopener">${esc(a.texto || "Abrir")} ↗</a>`
      : (/^#/.test(a.enlace || "") && PROJECTS.some(x => x.id === a.enlace.slice(1)) ? `<button class="sui-act" type="button" data-go="${esc(a.enlace.slice(1))}">${esc(a.texto || "Abrir")} →</button>` : ""))).join("");
    view.style.setProperty("--seal", cc);
    view.innerHTML = `<div class="pj-top"><button class="sui-back" type="button">← ${from === list ? "Más proyectos" : "Proyectos"}</button>
        <div class="sui-tags"><span class="seal">${esc(cn)}</span><span class="chip" style="color:${col}">${label}</span>${p.last ? `<span>${esc(p.last)}</span>` : ""}</div></div>
      <div class="pj-deck" tabindex="0" aria-label="${esc(p.name)}: pantallas del proyecto">${(() => { const total = slides.filter(x => x.tipo === "paso").length; let n = 0; return slides.map((sl, i) => slideHTML(sl, p, sl.tipo === "paso" ? { n:++n, total, i } : null)).join(""); })()}</div>
      ${slides.length > 1 ? `<div class="pj-nav"><button type="button" class="pj-prev" aria-label="Pantalla anterior">←</button><span class="pj-dots">${slides.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join("")}</span><button type="button" class="pj-next" aria-label="Pantalla siguiente">→</button></div>` : ""}
      ${acts || p.how ? `<div class="pj-foot">${acts ? `<div class="sui-acts">${acts}</div>` : ""}${p.how ? `<p class="how"><b>Cómo lo hice.</b> ${esc(p.how)}</p>` : ""}</div>` : ""}`;
    /* acciones con enlace "#id": abren otro proyecto del mismo computador */
    view.querySelectorAll("button.sui-act[data-go]").forEach(b => b.addEventListener("click", (ev) => {
      ev.stopPropagation(); Sound.play("key");
      const target = root.querySelector(`[data-app="${CSS.escape(b.dataset.go)}"]`);
      if (target) open(target, target.classList.contains("prow") ? list : from);
    }));
    view.querySelectorAll("button.sui-act[data-i]").forEach(b => b.addEventListener("click", (ev) => {
      ev.stopPropagation(); Sound.play("key");
      const txt = p.acts[+b.dataset.i].copiar, done = () => { b.dataset.ok = "1"; toast("Copiado"); setTimeout(() => delete b.dataset.ok, 1800); }, fail = () => toast("No se pudo copiar");
      try { navigator.clipboard.writeText(txt).then(done, fail); } catch (err) { fail(); }
    }));
    view.querySelectorAll("a.sui-act").forEach(a => a.addEventListener("click", (ev) => ev.stopPropagation()));
    const deck = view.querySelector(".pj-deck"), dots = [...view.querySelectorAll(".pj-dots i")];
    const at = () => Math.round(deck.scrollLeft / Math.max(1, deck.clientWidth));
    const go = (i) => { i = Math.max(0, Math.min(slides.length - 1, i)); deck.scrollTo({ left:i * deck.clientWidth, behavior:reduce ? "auto" : "smooth" }); Sound.play("page"); };
    view.querySelector(".pj-prev")?.addEventListener("click", (ev) => { ev.stopPropagation(); go(at() - 1); });
    view.querySelector(".pj-next")?.addEventListener("click", (ev) => { ev.stopPropagation(); go(at() + 1); });
    deck.addEventListener("keydown", (ev) => { if (ev.key === "ArrowRight") { ev.preventDefault(); go(at() + 1); } if (ev.key === "ArrowLeft") { ev.preventDefault(); go(at() - 1); } });
    deck.addEventListener("scroll", () => { const i = at(); dots.forEach((d, j) => d.classList.toggle("on", j === i)); }, { passive:true });
    /* guías: copiar cada comando y marcar los pasos hechos (se recuerda en este navegador) */
    const key = "escritorio-guia-" + p.id; let done = [];
    try { done = JSON.parse(store.get(key) || "[]"); } catch (e) {}
    const stepSlides = [...deck.querySelectorAll(".pjs")].map((el, i) => ({ el, i })).filter(x => x.el.classList.contains("t-paso"));
    const paint = () => stepSlides.forEach((x, k) => { const on = done.includes(k); x.el.classList.toggle("is-done", on); const b = x.el.querySelector(".done"); if (b) b.textContent = on ? "✓ Hecho · siguiente →" : "Listo, siguiente →"; if (dots[x.i]) dots[x.i].classList.toggle("ok", on); });
    paint();
    deck.querySelectorAll(".cp").forEach(b => b.addEventListener("click", (ev) => {
      ev.stopPropagation(); Sound.play("key");
      const txt = slides[+b.dataset.cp].copiar, ok = () => { b.textContent = "Copiado ✓"; setTimeout(() => b.textContent = "Copiar", 1600); }, fail = () => toast("Selecciona el texto para copiarlo");
      try { navigator.clipboard.writeText(txt).then(ok, fail); } catch (err) { fail(); }
    }));
    deck.querySelectorAll(".done").forEach(b => b.addEventListener("click", (ev) => {
      ev.stopPropagation(); const k = +b.dataset.done;
      if (!done.includes(k)) done.push(k); try { store.set(key, JSON.stringify(done)); } catch (e) {}
      paint(); go(at() + 1);
    }));
    const pics = slides.map((sl, i) => ({ sl, i })).filter(x => x.sl.tipo === "imagen" && typeof x.sl.imagen === "string" && /^(img\/|https:\/\/)/.test(x.sl.imagen));
    deck.querySelectorAll(".zoom-img").forEach((b) => b.addEventListener("click", (ev) => {
      ev.stopPropagation(); Sound.play("page");
      const i = [...deck.querySelectorAll(".pjs")].indexOf(b.closest(".pjs"));
      openViewer(pics.map(x => ({ src:x.sl.imagen, title:x.sl.titulo || "", text:x.sl.texto || "", alt:x.sl.texto || x.sl.titulo || p.name, slide:x.i })), Math.max(0, pics.findIndex(x => x.i === i)), (slide) => { deck.scrollLeft = slide * deck.clientWidth; });
    }));
    show(view); view.scrollTop = 0; deck.scrollLeft = 0;
    const back = view.querySelector(".sui-back");
    back.addEventListener("click", (ev) => { ev.stopPropagation(); Sound.play("key"); show(from); btn.focus({ preventScroll:true }); });
    back.focus({ preventScroll:true });
  };
  root.querySelectorAll(".app").forEach(btn => btn.addEventListener("click", (e) => { e.stopPropagation(); Sound.play("key"); open(btn, home); }));
  root.querySelectorAll(".prow").forEach(btn => btn.addEventListener("click", (e) => { e.stopPropagation(); Sound.play("key"); open(btn, list); }));
  updateClock();
}
function resetLaptop(){ const ui = $("laptopUI"); ui.querySelector(".sui-view").hidden = true; ui.querySelector(".sui-home").hidden = false; }

/* ================= luz: la hora del día, continua ================= */
function liveHour(){
  const parts = new Intl.DateTimeFormat("es-CL",{ timeZone:"America/Santiago", hour:"2-digit", minute:"2-digit", hour12:false }).formatToParts(new Date());
  return (parseInt(parts.find(p => p.type === "hour").value, 10) % 24) + parseInt(parts.find(p => p.type === "minute").value, 10) / 60;
}
const hourNow = () => state.manualHour ?? liveHour();
const fmt = (h) => { let H = Math.floor(h), M = Math.round((h - H) * 60); if (M === 60) { H += 1; M = 0; } return `${String(H % 24).padStart(2,"0")}:${String(M).padStart(2,"0")}`; };
/* salida y puesta de sol reales en Valparaíso (aproximación NOAA), en hora de Chile */
const sun = { key:"", rise:6.5, set:20.5 };
function sunToday(){
  const now = new Date(), key = now.toDateString();
  if (sun.key === key) return sun;
  const rad = Math.PI / 180, lat = -33.03, lon = -71.55;
  const y = now.getUTCFullYear(), n = Math.floor((now - Date.UTC(y, 0, 0)) / 864e5);
  const g = 2 * Math.PI / 365 * (n - 1);
  const eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
  const dec = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec)) / rad;
  const local = (min) => {
    const p = new Intl.DateTimeFormat("es-CL", { timeZone:"America/Santiago", hour:"2-digit", minute:"2-digit", hour12:false })
      .formatToParts(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) + min * 6e4));
    return (parseInt(p.find(x => x.type === "hour").value, 10) % 24) + parseInt(p.find(x => x.type === "minute").value, 10) / 60;
  };
  sun.key = key; sun.rise = local(720 - 4 * (lon + ha) - eq); sun.set = local(720 - 4 * (lon - ha) - eq);
  return sun;
}
function lightAt(h){
  const { rise, set } = sunToday();
  /* las dos fotos se mezclan ~40 min, pero antes la de día se apaga y entibia y la de noche entra clara:
     en el momento del cambio se parecen, así que no se nota el paso de una a otra */
  const day = smooth(rise - .15, rise + .55, h) * (1 - smooth(set - .35, set + .35, h));
  const dim = h < 12 ? 1 - smooth(rise + .1, rise + 1.4, h) : smooth(set - 1.6, set, h);
  const lift = h < 12 ? smooth(rise - 1.4, rise, h) : 1 - smooth(set, set + 1.3, h);
  const dusk = Math.max(.75 * bump(h, set - .1, .95), .45 * bump(h, rise + .15, .7));
  return { day, dusk, dim, lift };
}
const lampOn = () => state.lamp === null ? lightAt(hourNow()).day < .5 : state.lamp;
function lampLevel(){ const { day } = lightAt(hourNow()); return lampOn() ? clamp(1 - day * 1.2) : 0; }
function updateClock(){ const t = fmt(liveHour()); document.querySelectorAll(".sui-clock").forEach(c => c.textContent = t); }
function applyLight(){
  const h = hourNow(), { day, dusk, dim, lift } = lightAt(h), on = lampOn();
  const set = (id, v) => { const el = $(id); if (el) el.style.opacity = v.toFixed(3); };
  set("dayImg", day); set("dayChair", day); set("povDay", day);
  const fd = dim > .002 ? `brightness(${(1 - .42 * dim).toFixed(3)}) saturate(${(1 - .2 * dim).toFixed(3)}) sepia(${(.22 * dim).toFixed(3)})` : "none";
  const fn = lift > .002 ? `brightness(${(1 + .65 * lift).toFixed(3)}) saturate(${(1 - .22 * lift).toFixed(3)})` : "none";
  ["dayImg", "dayChair", "povDay"].forEach(id => { const el = $(id); if (el) el.style.filter = fd; });
  ["nightImg", "nightChair", "povNight"].forEach(id => { const el = $(id); if (el) el.style.filter = fn; });
  set("duskWash", dusk); set("povDusk", dusk);
  set("duskSky", dusk * .6); set("povDuskSky", dusk * .55);
  const glow = on ? 1 - .55 * day : 0, dk = on ? 0 : (1 - day) * .95;
  set("lampGlow", glow); set("povLamp", glow);
  set("dark", dk); set("darkChair", dk); set("povDark", dk);
  set("screenGlow", 1 - .65 * day);
  Sound.setDay(day);
  $("torch").dataset.level = String((1 - day) * .9);
  updateTorch();
  /* indicadores */
  $("ltime").textContent = fmt(h);
  const bar = $("daybar");
  if (document.activeElement !== bar) bar.value = h.toFixed(2);
  bar.style.setProperty("--thumb", day > .5 ? "#FFD98A" : (dusk > .4 ? "#F4A274" : "#DCE6FF"));
  bar.style.setProperty("--thumb-glow", day > .5 ? "rgba(255,214,120,.8)" : (dusk > .4 ? "rgba(244,162,116,.7)" : "rgba(200,215,255,.6)"));
  bar.setAttribute("aria-valuetext", fmt(h));
  const lux = clamp(day * .85 + (on ? .45 : 0) * (1 - day * .5) + .05), segs = Math.round(lux * 10);
  [...$("lux").children].forEach((el, i) => { el.classList.toggle("on", i < segs); el.classList.toggle("warm", on && i < segs && i >= Math.round(day * 8.5)); });
  const live = state.manualHour === null;
  $("liveBtn").setAttribute("aria-pressed", String(live));
  $("liveBtn").querySelector("span").textContent = live ? "En vivo" : "Hora real";
  updateClock();
}
let toastT;
function toast(msg){
  const el = $("toast"); el.textContent = msg; el.classList.add("on");
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 2000);
}
function toggleLamp(){ state.lamp = !lampOn(); Sound.play("lamp"); applyLight(); toast(state.lamp ? "Lámpara encendida" : "Lámpara apagada"); }

/* ================= polvo flotando en la luz de la lámpara ================= */
class Motes {
  constructor(canvas, beam, col = "255,226,180", gain = 1, size = 1){
    this.c = canvas || document.createElement("canvas"); this.g = this.c.getContext("2d"); this.beam = beam; this.col = col; this.gain = gain; this.size = size; this.p = []; this.dirty = false;
    for (let i = 0; i < 46; i++) this.p.push(this.spawn(true));
  }
  spawn(any){
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random());
    return { x:this.beam.x + Math.cos(a) * r * this.beam.rx, y:this.beam.y + Math.sin(a) * r * this.beam.ry,
      vx:(Math.random() - .5) * .006, vy:(Math.random() - .3) * .006, s:.5 + Math.random() * 1.2, ph:Math.random() * 6.28, life:any ? Math.random() : 0 };
  }
  resize(sw, sh){ this.c.width = Math.max(1, Math.round(sw * .5)); this.c.height = Math.max(1, Math.round(sh * .5)); }
  draw(level){
    const { c, g } = this;
    if (level <= .02 || reduce) { if (this.dirty) { g.clearRect(0, 0, c.width, c.height); this.dirty = false; } return; }
    this.dirty = true;
    g.clearRect(0, 0, c.width, c.height);
    const W = c.width / 100, H = c.height / 100, t = performance.now() / 1000;
    for (let i = 0; i < this.p.length; i++) {
      const p = this.p[i];
      p.x += p.vx + Math.sin(t * .4 + p.ph) * .004; p.y += p.vy + Math.cos(t * .33 + p.ph) * .003; p.life += .0025;
      const dx = (p.x - this.beam.x) / this.beam.rx, dy = (p.y - this.beam.y) / this.beam.ry;
      if (dx * dx + dy * dy > 1.1 || p.life > 1) { this.p[i] = this.spawn(false); continue; }
      const fade = Math.sin(Math.PI * p.life) * (1 - Math.min(1, dx * dx + dy * dy));
      const a = Math.min(1, level * this.gain * fade * (.35 + .35 * Math.sin(t * 1.3 + p.ph)));
      if (a <= .01) continue;
      g.fillStyle = `rgba(${this.col},${a.toFixed(3)})`;
      g.beginPath(); g.arc(p.x * W, p.y * H, p.s * this.size, 0, 6.283); g.fill();
    }
  }
}
const motes = [ new Motes($("motesWide"), { x:65, y:54, rx:9, ry:19 }), new Motes($("motesPov"), { x:70, y:45, rx:10, ry:21 }),
  /* de día: polvo en el rayo de sol que entra por la ventana */
  new Motes($("sunMotesWide"), { x:30, y:57, rx:12, ry:17 }, "255,250,236", .9, 1.1), new Motes($("sunMotesPov"), { x:24, y:55, rx:13, ry:19 }, "255,250,236", .9, 1.1) ];

/* ================= la ventana viva: brillos en el mar de día, luces que titilan de noche ================= */
const GLINTS = {"povDay":[[7.7,35.3],[5.1,39.1],[8.9,37.1],[5.8,48.6],[7.6,47.0],[10.2,41.5],[10.5,37.5],[0.2,44.5],[1.4,40.3],[8.6,44.8],[2.7,35.5],[7.6,44.8],[0.5,37.9],[3.2,41.9],[2.7,40.1],[9.7,47.7],[8.6,41.9],[7.6,40.1],[4.5,42.5],[7.0,39.7],[8.0,42.7],[2.3,46.2],[8.5,49.8],[2.2,34.3],[8.3,48.0],[4.4,33.4],[0.5,39.8],[2.6,33.1],[4.0,37.0],[6.0,41.9],[3.6,33.2],[6.4,44.9],[10.4,48.6],[5.4,40.5],[4.3,35.4],[5.1,34.3],[6.2,36.0],[9.6,44.1],[1.5,33.5],[6.2,49.6],[1.3,48.3],[1.9,35.9],[10.5,38.8],[1.3,36.4],[5.1,46.8],[10.3,44.1],[4.5,46.3],[2.4,38.1],[0.4,35.4],[1.1,41.5],[4.0,44.3],[8.1,36.1],[6.9,46.2],[5.1,37.9],[9.8,38.1],[1.0,43.9],[9.3,42.7],[3.6,34.3],[5.8,39.1],[5.9,46.4],[9.3,41.4],[8.5,46.6],[0.1,41.8],[7.1,34.0],[3.5,42.9],[8.8,39.9],[8.6,43.3],[7.8,41.2],[6.4,42.8],[3.0,49.7],[3.5,39.1],[3.1,43.9],[3.9,46.6],[2.6,41.7],[0.1,33.5],[10.0,45.6],[3.0,46.9],[0.7,49.5],[4.2,41.2],[0.2,27.1],[9.5,49.9],[0.5,47.2],[2.8,45.4],[5.9,37.4],[6.9,36.7],[0.1,48.9],[7.1,43.5],[7.9,46.0],[3.3,37.3],[2.1,39.4]],"povNight":[[4.0,29.4],[15.9,41.8],[8.0,30.6],[10.1,31.9],[9.3,30.9],[15.1,44.7],[6.8,30.6],[13.6,35.0],[11.2,31.6],[12.7,35.7],[5.3,30.6],[13.8,37.3],[14.6,31.4],[11.8,33.3],[1.5,29.8],[16.6,47.1],[15.1,40.1],[14.8,37.7],[9.2,27.0],[16.9,42.6],[12.6,38.9],[17.2,39.3],[16.6,45.0],[17.3,46.1],[2.3,30.7],[8.7,24.5],[8.8,33.1],[12.1,31.1],[17.2,35.3],[15.4,48.9],[12.7,34.2],[9.9,23.9],[11.2,35.5],[6.1,31.6],[17.4,44.6],[6.0,29.4],[9.7,28.7],[17.4,48.5],[3.6,30.9],[7.0,32.2],[2.4,29.2],[12.7,27.4],[17.0,50.2],[11.4,38.3],[17.2,40.9],[17.1,36.8],[10.6,34.5],[3.8,23.8],[9.7,33.6],[4.8,23.2],[2.1,24.3],[14.3,43.0],[0.2,30.5],[0.4,24.0],[5.6,24.7],[6.8,24.2],[12.2,37.1],[12.0,24.2],[17.2,31.6],[12.3,40.8],[7.8,24.0],[4.6,31.8],[14.3,39.9],[16.5,48.7],[12.6,29.9],[11.0,24.2],[15.7,50.3],[1.0,25.2],[6.3,22.9],[15.2,23.7]],"wideDay":[[6.7,43.6],[7.9,41.7],[9.0,51.1],[7.8,46.9],[7.2,40.9],[12.7,49.5],[9.5,44.4],[8.6,41.2],[7.0,42.5],[12.1,48.9],[7.2,45.9],[10.8,47.0],[8.1,49.4],[10.9,45.4],[8.8,52.9],[9.6,41.7],[8.9,55.3],[6.9,56.5],[5.2,41.6],[5.5,44.7],[8.2,51.5],[5.3,58.5],[11.4,50.7],[9.3,47.2],[5.8,48.9],[8.0,45.4],[14.0,49.4],[6.4,51.5],[8.8,49.9],[9.4,48.8],[11.7,47.8],[7.1,48.1],[13.2,42.8],[7.0,59.1],[8.1,55.0],[11.0,52.0],[12.3,42.8],[8.6,43.2],[12.1,44.1],[12.7,45.9],[11.2,43.1],[5.2,47.4],[10.0,43.0],[5.9,55.5],[9.5,56.0],[10.4,49.9],[11.8,52.6],[9.2,45.7],[5.8,46.3],[6.2,57.9],[5.8,53.9],[5.7,57.0],[6.7,46.9],[7.1,51.0],[9.9,52.1],[12.0,46.5],[7.6,44.2],[12.1,50.2],[10.7,53.4],[9.8,54.1]],"wideNight":[[21.4,48.1],[20.1,38.1],[14.6,37.7],[19.3,44.5],[8.6,36.5],[17.9,37.7],[5.1,36.1],[22.0,51.1],[12.2,37.1],[20.7,50.8],[16.1,37.7],[9.4,37.5],[18.9,41.7],[19.8,43.1],[22.9,54.6],[17.4,39.9],[18.2,45.3],[22.6,43.1],[15.2,34.0],[6.7,31.6],[22.5,56.9],[10.1,31.2],[22.6,45.7],[24.0,41.2],[7.7,35.9],[22.7,52.1],[20.7,46.4],[18.2,43.3],[13.9,36.4],[15.5,35.6],[17.0,42.7],[21.2,56.1],[10.7,36.8],[22.3,48.8],[6.0,36.2],[17.0,38.2],[15.6,39.1],[20.8,54.8],[11.4,38.2],[16.4,40.9],[20.5,44.1],[14.7,39.9],[22.0,54.7],[13.0,38.8],[11.2,35.2],[17.1,44.6],[14.7,31.7],[22.0,53.2],[15.7,31.2],[9.9,35.9],[17.7,31.4],[6.7,37.2],[17.9,46.8],[13.8,31.1],[23.2,50.4],[20.4,32.5],[21.2,37.9],[8.6,31.5],[16.8,31.5],[12.7,31.6],[18.3,34.3],[13.9,39.2],[18.4,40.5],[7.7,32.3],[22.6,38.2],[22.0,47.0],[15.5,40.6],[24.3,37.0],[19.3,46.6],[7.6,37.4]]};
class Sparkles {
  constructor(canvas, sea, lights){
    this.c = canvas || document.createElement("canvas"); this.g = this.c.getContext("2d"); this.dirty = false; this.sea = sea; this.last = 0;
    this.lights = lights.map(([x, y]) => ({ x, y, ph:Math.random() * 6.28, w:.35 + Math.random() * .9, s:.6 + Math.random() * .8 }));
    this.glit = Array.from({ length:sea.length ? 72 : 0 }, () => this.spawn(true));
  }
  /* un reflejo de sol en el agua: un trazo fino y horizontal que aparece y se va en menos de un segundo */
  spawn(any){
    const [bx, by] = this.sea[Math.floor(Math.random() * this.sea.length)];
    return { x:bx + (Math.random() - .5) * 1.6, y:by + (Math.random() - .5) * 1.2, life:any ? Math.random() * 2 - 1 : -Math.random() * .6,
      dur:2.4 + Math.random() * 2.6, len:3 + Math.random() * 5, a:.5 + Math.random() * .45, vx:(Math.random() - .5) * .12 };
  }
  resize(sw, sh){ this.c.width = Math.max(1, Math.round(sw * .75)); this.c.height = Math.max(1, Math.round(sh * .75)); this.k = sw / 1680; }
  draw(day, night){
    const { c, g } = this, now = performance.now() / 1000, dt = Math.min(.1, now - (this.last || now)); this.last = now;
    if ((day <= .02 && night <= .02) || reduce) { if (this.dirty) { g.clearRect(0, 0, c.width, c.height); this.dirty = false; } return; }
    this.dirty = true; g.clearRect(0, 0, c.width, c.height);
    const W = c.width / 100, H = c.height / 100, k = Math.max(.6, (this.k || 1) * .75);
    if (day > .02) for (let i = 0; i < this.glit.length; i++) {
      const p = this.glit[i]; p.life += dt / p.dur;
      if (p.life > 1) { this.glit[i] = this.spawn(false); continue; }
      if (p.life < 0) continue;
      p.x += p.vx * dt;                                              /* se deslizan apenas, como el agua */
      const e = Math.sin(Math.PI * p.life), v = Math.pow(e, 2.4) * p.a * day;
      const x = p.x * W, y = p.y * H, L = p.len * k, T = Math.max(1, 1.4 * k);
      g.fillStyle = `rgba(252,254,255,${Math.min(1, v * 1.1).toFixed(3)})`; g.fillRect(x - L / 2, y - T / 2, L, T);
      g.fillStyle = `rgba(235,245,255,${(v * .22).toFixed(3)})`; g.fillRect(x - L * .9, y - T * 1.4, L * 1.8, T * 2.8);
    }
    if (night > .02) {
      const t = now;
      for (const p of this.lights) {                                /* las luces de la costa respiran, sin parpadear */
        const v = (.15 + .55 * Math.pow(.5 + .5 * Math.sin(t * p.w * .9 + p.ph), 3)) * night;
        const x = p.x * W, y = p.y * H, r = 2.4 * p.s * Math.max(.6, this.k || 1);
        g.fillStyle = `rgba(255,214,150,${(v * .55).toFixed(3)})`; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
      }
    }
  }
}
const sparkles = [ new Sparkles($("glintWide"), GLINTS.wideDay, GLINTS.wideNight), new Sparkles($("glintPov"), GLINTS.povDay, GLINTS.povNight) ];

/* ================= sonido: ambiente y efectos, sintetizados en el navegador ================= */
const Sound = (() => {
  let ctx = null, master, amb, sfx, an, freq, white, brown, on = store.get("escritorio-sonido") !== "0", started = false, ambNodes = null, lastDay = .5, birdT = null, carT = null;
  const now = () => ctx.currentTime;
  function init(){
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch (e) { return false; }
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
    an = ctx.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = .75; freq = new Uint8Array(an.frequencyBinCount);
    master.connect(comp); comp.connect(an); an.connect(ctx.destination);
    amb = ctx.createGain(); amb.gain.value = 0; amb.connect(master);
    sfx = ctx.createGain(); sfx.gain.value = .85; sfx.connect(master);
    const len = ctx.sampleRate * 3;
    white = ctx.createBuffer(1, len, ctx.sampleRate); brown = ctx.createBuffer(1, len, ctx.sampleRate);
    const w = white.getChannelData(0), b = brown.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const r = Math.random() * 2 - 1; w[i] = r; last = (last + .02 * r) / 1.02; b[i] = last * 3.5; }
    return true;
  }
  function src(buf, loop){ const s = ctx.createBufferSource(); s.buffer = buf; s.loop = !!loop; if (!loop) s.playbackRate.value = .9 + Math.random() * .2; return s; }
  function filt(type, f, q){ const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; if (q) n.Q.value = q; return n; }
  function env(g, t, peak, a, d){ g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  function burst({ at = 0, f = 1000, type = "bandpass", q = 1, peak = .1, a = .005, d = .1, buf, to }){
    if (!ctx || !on) return;
    const t = now() + at, s = src(buf || white), fl = filt(type, f, q), g = ctx.createGain();
    if (to) fl.frequency.exponentialRampToValueAtTime(to, t + a + d);
    env(g, t, peak, a, d); s.connect(fl); fl.connect(g); g.connect(sfx);
    s.start(t, Math.random() * 2); s.stop(t + a + d + .05);
  }
  function tone({ at = 0, f = 440, type = "sine", peak = .05, a = .005, d = .2, to }){
    if (!ctx || !on) return;
    const t = now() + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + a + d);
    env(g, t, peak, a, d); o.connect(g); g.connect(sfx); o.start(t); o.stop(t + a + d + .05);
  }
  const fx = {
    step(at = 0, soft = 1){ burst({ at, f:260, type:"lowpass", peak:.36 * soft, a:.004, d:.13, buf:brown }); tone({ at, f:72, peak:.2 * soft, d:.12 }); burst({ at:at + .01, f:2200, q:2, peak:.02 * soft, d:.05 }); },
    sit(){ burst({ f:500, q:.7, peak:.06, a:.25, d:.6, buf:brown, to:1400 });
      burst({ at:1.75, f:1900, q:2.5, peak:.07, a:.04, d:.35 });
      fx.step(1.95, .8); tone({ at:1.96, f:150, type:"triangle", peak:.04, d:.25, to:120 }); },
    stand(){ burst({ at:.05, f:1700, q:2.5, peak:.06, a:.04, d:.3 }); fx.step(.35, .7); burst({ at:.3, f:500, q:.7, peak:.05, a:.3, d:.6, buf:brown, to:250 }); },
    paper(soft = 1){ for (let i = 0; i < 9; i++) burst({ at:Math.random() * .32, f:2600 + Math.random() * 2400, type:"highpass", q:.7, peak:(.045 + Math.random() * .05) * soft, d:.02 + Math.random() * .05 }); },
    page(){ fx.paper(.8); burst({ at:.05, f:900, q:.6, peak:.04, a:.08, d:.25 }); },
    glass(){ tone({ f:2637, peak:.012, a:.01, d:1.2 }); tone({ at:.04, f:3951, peak:.008, a:.01, d:1 }); burst({ f:5200, type:"highpass", peak:.02, a:.2, d:.5 }); },
    whoosh(){ burst({ f:300, q:.9, peak:.05, a:.35, d:.55, buf:brown, to:1100 }); },
    lamp(){ burst({ f:4200, type:"highpass", peak:.38, d:.012 }); tone({ f:1900, type:"square", peak:.02, d:.02 }); burst({ at:.035, f:2500, q:3, peak:.12, d:.02 }); },
    key(){ burst({ f:2400, q:1.5, peak:.12, d:.025 }); tone({ f:1150, type:"triangle", peak:.025, d:.02 }); },
    tick(){ burst({ f:3000, q:2, peak:.05, d:.015 }); },
    wake(){ tone({ f:261.6, peak:.02, a:.25, d:1.4 }); tone({ at:.08, f:392, peak:.016, a:.25, d:1.3 }); tone({ at:.16, f:523.3, peak:.012, a:.3, d:1.4 }); }
  };
  function startAmbient(){
    if (!ctx || ambNodes) return;
    const mk = (buf, nodes, gainV) => { const s = src(buf, true), g = ctx.createGain(); g.gain.value = gainV; let n = s; nodes.forEach(x => { n.connect(x); n = x; }); n.connect(g); g.connect(amb); s.start(0, Math.random() * 2); return g; };
    const sea = mk(brown, [filt("lowpass", 420, .5)], .09);                       /* el mar a lo lejos, olas que van y vienen */
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.frequency.value = .085; lfoG.gain.value = .045; lfo.connect(lfoG); lfoG.connect(sea.gain); lfo.start();
    const lfo2 = ctx.createOscillator(), lfo2G = ctx.createGain(); lfo2.frequency.value = .031; lfo2G.gain.value = .02; lfo2.connect(lfo2G); lfo2G.connect(sea.gain); lfo2.start();
    const city = mk(brown, [filt("bandpass", 140, .6)], .06);                     /* la ciudad, un murmullo grave */
    mk(white, [filt("highpass", 2600), filt("lowpass", 7000)], .004);             /* el aire de la pieza */
    ambNodes = { sea, city };
    scheduleBirds(); scheduleCars();
  }
  function scheduleBirds(){
    clearTimeout(birdT);
    birdT = setTimeout(() => {
      if (on && ctx && lastDay > .35) {
        const n = 2 + Math.floor(Math.random() * 4), base = 2800 + Math.random() * 1600, t0 = Math.random() * .2;
        for (let i = 0; i < n; i++) tone({ at:t0 + i * (.09 + Math.random() * .05), f:base, to:base * (1.2 + Math.random() * .4), peak:.013 * lastDay, a:.01, d:.07 });
      }
      scheduleBirds();
    }, 2500 + Math.random() * 6500);
  }
  function scheduleCars(){
    clearTimeout(carT);
    carT = setTimeout(() => {
      if (on && ctx && lastDay < .7) burst({ f:380, q:.8, peak:.04 * (1 - lastDay), a:1.6, d:1.8, buf:brown, to:240 });
      scheduleCars();
    }, 9000 + Math.random() * 14000);
  }
  function setDay(day){
    lastDay = day;
    if (!ctx || !ambNodes) return;
    const t = now();
    ambNodes.sea.gain.setTargetAtTime(.09 + .02 * (1 - day), t, 1.2);
    ambNodes.city.gain.setTargetAtTime(.06 + .03 * day, t, 1.2);
  }
  function unlock(){
    if (!on || !init()) return;
    if (ctx.state === "suspended") ctx.resume();
    if (!started) {
      started = true; startAmbient(); setDay(lastDay);
      master.gain.setTargetAtTime(1, now(), .05);
      amb.gain.setValueAtTime(0, now()); amb.gain.linearRampToValueAtTime(1.15, now() + 3.5);
    }
  }
  function setOn(v){
    on = v; store.set("escritorio-sonido", v ? "1" : "0");
    if (!v && ctx) { master.gain.setTargetAtTime(0, now(), .12); setTimeout(() => { if (!on && ctx.state === "running") ctx.suspend(); }, 600); }
    if (v) { if (!started) unlock(); else { ctx.resume(); master.gain.setTargetAtTime(1, now(), .2); } }
  }
  function bands(n){
    if (!ctx || !started || !on) return null;
    an.getByteFrequencyData(freq);
    const out = [], usable = Math.floor(freq.length * .45);
    for (let i = 0; i < n; i++) {
      const a = Math.floor(Math.pow(i / n, 1.6) * usable), b = Math.max(a + 1, Math.floor(Math.pow((i + 1) / n, 1.6) * usable));
      let s = 0; for (let k = a; k < b; k++) s += freq[k]; out.push(s / (b - a) / 255);
    }
    return out;
  }
  document.addEventListener("visibilitychange", () => {
    if (!ctx || !on) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });
  const play = (name, ...args) => { if (on && ctx && started && fx[name]) { try { fx[name](...args); } catch (e) {} } };
  return { unlock, setOn, setDay, play, bands, isOn:() => on, status:() => !on ? "off" : (started ? "on" : "idle") };
})();
const eqBars = [...document.querySelectorAll("#eq i")];
function drawEq(){
  const b = Sound.bands(eqBars.length), t = performance.now() / 1000;
  eqBars.forEach((el, i) => {
    let h;
    if (b) h = 2 + Math.min(1, b[i] * 2.4) * 12;
    else if (Sound.status() === "idle") h = 2 + 3 * (.5 + .5 * Math.sin(t * 2 + i * .9));
    else h = 2;
    el.style.height = h.toFixed(1) + "px";
  });
}
function syncSoundUI(){
  const st = Sound.status(), btn = $("soundBtn");
  btn.dataset.state = st;
  btn.setAttribute("aria-pressed", String(st !== "off"));
  $("soundV").textContent = st === "off" ? "No" : (st === "idle" ? "Toca" : "Sí");
  btn.title = st === "off" ? "Activar el sonido" : "Silenciar";
}
function toggleSound(){ Sound.setOn(!Sound.isOn()); syncSoundUI(); toast(Sound.isOn() ? "Sonido activado" : "Sonido apagado"); }

/* ================= objetos ================= */
function makeSpot(o, r, onClick){
  const b = document.createElement("button");
  b.type = "button"; b.className = "hs" + (r.below ? " below" : ""); b.dataset.key = o.key || "chair";
  b.style.left = r.x + "%"; b.style.top = r.y + "%"; b.style.width = r.w + "%"; b.style.height = r.h + "%";
  b.setAttribute("aria-label", `${o.name}: ${o.what}`);
  b.innerHTML = `<span class="shine" aria-hidden="true"></span><span class="tag" aria-hidden="true"><b>${esc(o.name)}</b><small>${esc(o.what)}</small></span>`;
  b.addEventListener("click", (e) => { e.stopPropagation(); onClick(); });
  b.addEventListener("pointerenter", fitTags); b.addEventListener("focus", fitTags);
  return b;
}
/* que ninguna etiqueta quede cortada por el borde de la pantalla */
function fitTags(){
  const v = viewport.getBoundingClientRect(), m = 12;
  document.querySelectorAll(".hs .tag").forEach(t => {
    const nx = parseFloat(t.style.getPropertyValue("--nx")) || 0, ny = parseFloat(t.style.getPropertyValue("--ny")) || 0;
    const r = t.getBoundingClientRect();
    if (!r.width) return;
    const L = r.left - nx, R = r.right - nx, T = r.top - ny;
    const dx = L < v.left + m ? v.left + m - L : (R > v.right - m ? v.right - m - R : 0);
    const dy = T < v.top + m ? v.top + m - T : 0;
    t.style.setProperty("--nx", dx.toFixed(1) + "px"); t.style.setProperty("--ny", dy.toFixed(1) + "px");
  });
}
function buildSpots(){
  const act = (o) => () => o.lamp ? toggleLamp() : openSection(o.key);
  OBJECTS.forEach(o => {
    $("spotsFar").appendChild(makeSpot(o, WIDE[o.key], act(o)));
    $("spotsPov").appendChild(makeSpot(o, SEATED[o.key], act(o)));
  });
  $("spotsNear").appendChild(makeSpot({ name:"La silla", what:"Sentarse al escritorio" }, CHAIR, () => sit()));
  OBJECTS.forEach(o => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "obj";
    b.innerHTML = `<span class="on">${esc(o.name)}</span><span class="what">${esc(o.what)}<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8.5 3.5 13 8l-4.5 4.5"/></svg></span>`;
    b.addEventListener("click", () => {
      $("room").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
      if (o.lamp) ensureSeated().then(toggleLamp); else openSection(o.key);
    });
    $("objs").appendChild(b);
  });
}
function markVisited(key){
  if (!SECTIONS[key] || state.visited.has(key)) return;
  state.visited.add(key);
  store.set("escritorio-visto", JSON.stringify([...state.visited]));
  updateExplore();
  if (state.visited.size === SECTION_KEYS.length) setTimeout(() => toast("Exploraste todo el escritorio"), 1200);
}
function updateExplore(){
  $("expN").textContent = state.visited.size;
  [...$("expTicks").children].forEach((el, i) => el.classList.toggle("on", i < state.visited.size));
  document.querySelectorAll(".hs[data-key]").forEach(b => b.classList.toggle("seen", state.visited.has(b.dataset.key)));
}
function updateTorch(){
  const t = $("torch"), lvl = parseFloat(t.dataset.level || "0");
  t.style.opacity = state.mouse && !state.sel && !state.anim ? lvl.toFixed(2) : "0";
}
function updateChrome(){
  const seated = state.phase === "seat", standing = state.phase === "stand";
  const idle = !state.anim && !state.sel;
  $("spotsFar").classList.toggle("off", !(standing && idle));
  $("spotsNear").classList.toggle("off", !(standing && idle));
  $("spotsPov").classList.toggle("off", !(seated && idle));
  const hint = $("hint");
  hint.textContent = standing ? "Toca la silla para sentarte." : "Toca lo que te llame la atención.";
  hint.classList.toggle("hide", !idle || (seated && state.visited.size >= 2));
  const onScreen = state.sel === "proyectos" && !narrow();
  $("backbar").classList.toggle("hide", !onScreen);
  lscreen.classList.toggle("active", onScreen);
  $("screenCover").disabled = !(seated && idle);
  viewport.classList.toggle("show-all", state.showAll);
  requestAnimationFrame(fitTags);
  $("exploreBtn").setAttribute("aria-pressed", String(state.showAll));
  $("postureV").textContent = state.anim && arrived ? "…" : (standing ? "De pie" : "Sentado");
  $("posSeat").classList.toggle("on", seated); $("posStand").classList.toggle("on", standing);
  $("postureBtn").setAttribute("aria-label", standing ? "Postura: de pie. Sentarse" : "Postura: sentado. Levantarse");
  updateTorch();
}

/* ================= foco en un objeto ================= */
function zoomRect(){
  const k = state.sel;
  if (!k) return null;
  if (k === "proyectos") {
    const xs = SCREEN_QUAD.map(p => p[0]), ys = SCREEN_QUAD.map(p => p[1]);
    const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
    if (narrow()) return { x, y, w, h, k:Math.min(1.6, geom.vw * .94 / (w / 100 * geom.sw)), mode:"top" };
    return { x, y, w, h, k:Math.min(geom.vw * .72 / (w / 100 * geom.sw), (geom.vh - 190) / (h / 100 * geom.sh)), mode:"center" };
  }
  return { ...SEATED[k], k:SEATED[k].zs, mode: narrow() ? "top" : "side" };
}
function applyZoom(){
  const r = zoomRect(), dof = $("dof");
  if (!r) { zoomPov.style.transform = "translate(0px,0px) scale(1)"; dof.classList.remove("on"); return; }
  const { vw, vh, sw, sh, left, top } = geom;
  const cxp = (r.x + r.w / 2) / 100 * sw, cyp = (r.y + r.h / 2) / 100 * sh;
  const tx = r.mode === "side" ? vw * .31 : vw * .5;
  const ty = r.mode === "top" ? vh * .28 : (r.mode === "center" ? vh * .5 - 8 : vh * .52);
  let Tx = tx - left - r.k * cxp, Ty = ty - top - r.k * cyp;
  Tx = clamp(Tx, vw - left - r.k * sw, -left);
  Ty = clamp(Ty, vh - top - r.k * sh, -top);
  zoomPov.style.transform = `translate(${Tx}px, ${Ty}px) scale(${r.k})`;
  /* profundidad de campo: lo enfocado queda nítido, el resto se suaviza */
  const fcx = left + Tx + r.k * cxp, fcy = top + Ty + r.k * cyp;
  const rx = r.w / 100 * sw * r.k * (r.mode === "center" ? .8 : .78), ry = r.h / 100 * sh * r.k * (r.mode === "center" ? .84 : .95);
  const m = `radial-gradient(ellipse ${rx.toFixed(0)}px ${ry.toFixed(0)}px at ${fcx.toFixed(0)}px ${fcy.toFixed(0)}px, transparent 62%, #000 100%)`;
  dof.style.webkitMaskImage = m; dof.style.maskImage = m;
  dof.classList.add("on");
}

/* ================= panel con forma de objeto ================= */
function entryHTML(it){
  return `<div class="entry${it.feature ? " feature" : ""}">
    ${it.meta ? `<div class="meta">${esc(it.meta)}</div>` : ""}
    <div class="t">${esc(it.t)}</div>
    ${it.d ? `<div class="d">${esc(it.d)}</div>` : ""}
    ${it.href ? `<a href="${esc(it.href)}">${esc(it.link)}</a>` : ""}
    ${it.copy ? `<button class="copy" type="button" data-copy="${esc(it.copy)}">Copiar</button>` : ""}
  </div>`;
}
async function openSection(key){
  const sec = SECTIONS[key]; if (!sec) return;
  if (!arrived) await arrival();
  if (state.phase !== "seat") await ensureSeated();
  if (state.sel === key) return;
  if (state.sel) closeSection(true);
  state.sel = key;
  markVisited(key);
  Sound.play("whoosh");
  const panel = $("panel"), inScreen = key === "proyectos" && !narrow();
  if (inScreen) {
    panel.classList.remove("open"); panel.setAttribute("aria-hidden", "true");
    Sound.play("key");
  } else {
    panel.className = "panel " + sec.look;
    panel.style.setProperty("--rot", narrow() ? "0deg" : (sec.rot || "0deg"));
    $("panelKicker").textContent = sec.kicker;
    $("panelTitle").textContent = sec.title;
    $("panelLead").textContent = sec.lead;
    const body = $("panelBody");
    if (sec.look === "screen") { body.innerHTML = `<div class="sui" id="panelUI"></div>`; mountScreen($("panelUI")); }
    else body.innerHTML = `<div class="entries">${sec.items.map(entryHTML).join("")}</div>`;
    body.querySelectorAll(".copy").forEach(b => b.addEventListener("click", (e) => {
      e.stopPropagation();
      const done = () => toast("Copiado"), fail = () => toast("Selecciona el texto para copiarlo");
      try { navigator.clipboard.writeText(b.dataset.copy).then(done, fail); } catch (err) { fail(); }
    }));
    panel.scrollTop = 0;
    Sound.play(sec.look === "glass" ? "glass" : (sec.look === "screen" ? "key" : (sec.look === "notebook" ? "page" : "paper")));
    requestAnimationFrame(() => { panel.classList.add("open"); panel.setAttribute("aria-hidden", "false"); });
  }
  applyZoom(); updateChrome();
  if (location.hash.slice(1) !== key) { try { history.replaceState(null, "", "#" + key); } catch (e) {} }
  setTimeout(() => {
    if (state.sel !== key) return;
    if (inScreen) $("laptopUI").querySelector(".app")?.focus({ preventScroll:true });
    else $("closeBtn").focus({ preventScroll:true });
  }, inScreen ? 1100 : 400);
}
function closeSection(silent){
  if (!state.sel) return;
  const prev = state.sel, panel = $("panel");
  state.sel = null; panel.classList.remove("open"); panel.setAttribute("aria-hidden", "true");
  if (!silent) { if (/paper|notebook|route|card/.test(SECTIONS[prev].look)) Sound.play("paper", .6); else Sound.play("whoosh"); }
  applyZoom(); updateChrome();
  if (prev === "proyectos") setTimeout(resetLaptop, 600);
  try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
  if (!silent) document.querySelector(`#spotsPov .hs[data-key="${prev}"]`)?.focus({ preventScroll:true });
}

/* ================= entrada del usuario ================= */
/* mirar inclinando el teléfono: solo donde el navegador lo permite sin pedir permiso (Android).
   En iPhone exigiría un aviso de permiso, así que ahí se mira arrastrando. */
function bindTilt(){
  const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (!touchUI || reduce || iOS || !("DeviceOrientationEvent" in window)) return;
  let base = null;
  addEventListener("deviceorientation", (e) => {
    if (e.gamma == null || e.beta == null || state.sel || drag) return;
    const ang = (screen.orientation && screen.orientation.angle) || 0;
    let x = e.gamma, y = e.beta;                                     /* en horizontal los ejes se cruzan */
    if (ang === 90) { x = e.beta; y = -e.gamma; } else if (ang === 270 || ang === -90) { x = -e.beta; y = e.gamma; }
    if (!base) base = { x, y };
    base.x += (x - base.x) * .004; base.y += (y - base.y) * .004;   /* como sea que lo sostengas, eso pasa a ser "de frente" */
    look.tx = clamp((x - base.x) / 28, -.5, .5);
    look.ty = clamp((y - base.y) / 40, -.35, .35);
  });
}
function bindInput(){
  bindTilt();
  $("postureBtn").addEventListener("click", () => { Sound.play("tick"); if (state.phase === "seat") stand(); else sit(); });
  $("closeBtn").addEventListener("click", () => closeSection(false));
  $("backBtn").addEventListener("click", () => closeSection(false));
  $("screenCover").addEventListener("click", (e) => { e.stopPropagation(); openSection("proyectos"); });
  $("nowBtn").addEventListener("click", () => openSection("en-que-ando"));
  $("exploreBtn").addEventListener("click", () => { Sound.play("tick"); state.showAll = !state.showAll; updateChrome(); });
  $("soundBtn").addEventListener("click", (e) => { e.stopPropagation(); toggleSound(); });
  $("home").addEventListener("click", (e) => { e.preventDefault(); closeSection(false); });
  $("daybar").addEventListener("input", (e) => { state.manualHour = parseFloat(e.target.value); state.lamp = null; applyLight(); });
  $("liveBtn").addEventListener("click", () => { Sound.play("tick"); state.manualHour = null; state.lamp = null; applyLight(); toast(`Hora real de Valparaíso · ${fmt(liveHour())}`); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && state.sel) closeSection(false); });
  /* reposo: sin actividad un rato, queda solo la habitación */
  const IDLE_MS = 12000; let idleT = null;
  const goIdle = () => {
    if (state.sel || state.anim || !arrived) { idleT = setTimeout(goIdle, 5000); return; }
    state.idle = true; $("room").classList.add("idle"); look.tx = 0; look.ty = 0;
  };
  const wake = () => {
    clearTimeout(idleT); idleT = setTimeout(goIdle, IDLE_MS);
    if (!state.idle) return;
    state.idle = false; $("room").classList.remove("idle");
    if (state.phase === "seat" && !reduce) { lscreen.classList.remove("wake"); void lscreen.offsetWidth; lscreen.classList.add("wake"); Sound.play("wake"); }
  };
  ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "scroll"].forEach(ev => addEventListener(ev, wake, { passive:true, capture:true }));
  idleT = setTimeout(goIdle, IDLE_MS);
  /* pantalla completa: botón bajo el nombre o tecla F */
  const room = $("room"), fsBtn = $("fsBtn");
  const fsOn = () => document.fullscreenElement || document.webkitFullscreenElement;
  const toggleFull = () => {
    if (fsOn()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else { const req = room.requestFullscreen || room.webkitRequestFullscreen; if (req) { const r = req.call(room); if (r && r.catch) r.catch(() => toast("Tu navegador no permite pantalla completa aquí")); } }
  };
  if (document.fullscreenEnabled || document.webkitFullscreenEnabled) {
    fsBtn.hidden = false;
    fsBtn.addEventListener("click", () => { Sound.play("tick"); toggleFull(); });
    const sync = () => { const on = !!fsOn(); room.classList.toggle("is-full", on); $("fsLbl").textContent = on ? "Salir de pantalla completa" : "Pantalla completa"; setTimeout(layout, 60); };
    document.addEventListener("fullscreenchange", sync); document.addEventListener("webkitfullscreenchange", sync);
    document.addEventListener("keydown", (e) => {
      if ((e.key === "f" || e.key === "F") && !e.metaKey && !e.ctrlKey && !e.altKey && !/input|textarea/i.test(document.activeElement?.tagName || "")) toggleFull();
    });
  }
  /* el sonido parte con el primer toque, donde sea */
  const firstTouch = (e) => {
    if (e.target && e.target.closest && e.target.closest("#soundBtn")) return;
    Sound.unlock(); syncSoundUI();
    document.removeEventListener("pointerdown", firstTouch, true); document.removeEventListener("keydown", firstTouch, true);
  };
  document.addEventListener("pointerdown", firstTouch, true); document.addEventListener("keydown", firstTouch, true);
  /* tocar fuera de lo enfocado vuelve al escritorio */
  viewport.addEventListener("click", (e) => {
    if (!state.sel || (drag && drag.moved)) return;
    if (e.target.closest(".lscreen")) return;
    closeSection(false);
  });
  viewport.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    if (!state.mouse) { state.mouse = true; updateTorch(); }
    const r = viewport.getBoundingClientRect();
    const torch = $("torch");
    torch.style.setProperty("--mx", (e.clientX - r.left) + "px"); torch.style.setProperty("--my", (e.clientY - r.top) + "px");
    if (state.sel) { look.tx = 0; look.ty = 0; return; }
    look.tx = (e.clientX - r.left) / r.width - .5;
    look.ty = (e.clientY - r.top) / r.height - .5;
  });
  viewport.addEventListener("pointerleave", () => { look.tx = 0; look.ty = 0; state.mouse = false; updateTorch(); });
  /* táctil: arrastrar para mirar a los lados */
  viewport.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" || state.sel) return;
    drag = { x:e.clientX, y:e.clientY, pan, moved:false };
  });
  viewport.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) < 8) return;
    if (!drag.moved && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
    drag.moved = true; panDefault = false;
    pan = drag.pan + dx; layout();
  });
  const end = () => { setTimeout(() => { drag = null; }, 0); };
  viewport.addEventListener("pointerup", end);
  viewport.addEventListener("pointercancel", end);
  addEventListener("resize", layout);
  addEventListener("hashchange", () => {
    const k = location.hash.slice(1);
    if (SECTIONS[k] && k !== state.sel) openSection(k);
  });
}

/* ================= inicio ================= */
/* pantalla de carga: hora y luz de Valparaíso, cómo explorar y cuánto falta */
const touchUI = matchMedia("(hover: none) and (pointer: coarse)").matches;
function curtainIntro(){
  const h = liveHour(), { day, dusk } = lightAt(h);
  $("curTime").textContent = fmt(h);
  $("curLight").textContent = day > .5 ? "de día" : dusk > .35 ? (h < 12 ? "amanece" : "atardece") : "de noche";
  $("curHint").textContent = touchUI
    ? "Explora: arrastra para mirar alrededor y toca lo que te llame la atención."
    : "Explora: mueve el cursor para mirar alrededor y toca lo que te llame la atención.";
  const imgs = [...document.querySelectorAll("#viewport img")];
  const tick = () => { const n = imgs.filter(i => i.complete && i.naturalWidth).length; $("curBar").style.width = (12 + 88 * n / Math.max(1, imgs.length)).toFixed(0) + "%"; };
  imgs.forEach(i => i.addEventListener("load", tick, { once:true })); tick();
}
async function main(){
  const t0 = performance.now();
  try { curtainIntro(); } catch (e) {}
  /* red de seguridad: si algo impide la llegada, a los 8 s se muestra igual el escritorio, nítido */
  setTimeout(() => { if (!arrived) { $("curtain")?.classList.add("gone"); fx.blur = 0; fx.bright = 1; pose = { ...POSES.seat }; } }, 10000);
  let content;
  try {
    const r = await fetch("contenido.json", { cache:"no-cache" });
    content = await r.json();
  } catch (e) {
    $("curStatus").textContent = $("curHint").textContent = "No se pudo cargar el contenido. Abre el sitio desde un servidor (ver README).";
    return;
  }
  useContent(content);
  try { JSON.parse(store.get("escritorio-visto") || "[]").forEach(k => { if (SECTIONS[k]) state.visited.add(k); }); } catch (e) {}
  makeTextures();
  $("lux").innerHTML = "<i></i>".repeat(10);
  $("expTicks").innerHTML = "<i></i>".repeat(SECTION_KEYS.length);
  $("expTotal").textContent = SECTION_KEYS.length;
  $("updated").textContent = UPDATED ? "Actualizado " + UPDATED : "";
  $("nowText").textContent = NOW;
  document.querySelectorAll("[data-red]").forEach(a => { const u = REDES[a.dataset.red]; if (u && u !== "#") a.href = u; else a.hidden = true; });
  buildSpots(); bindInput(); mountScreen($("laptopUI")); layout(); applyLight(); updateExplore(); syncSoundUI(); updateChrome();
  setInterval(applyLight, 30000);
  requestAnimationFrame(loop);
  /* llega cuando las fotos del escritorio están cargadas */
  let begun = false;
  const go = async () => {
    if (begun) return; begun = true;
    $("curBar").style.width = "100%";
    await wait(Math.max(350, 1500 - (performance.now() - t0)));          /* lo justo para leer la invitación */
    arrival().then(() => { const k = location.hash.slice(1); if (SECTIONS[k]) openSection(k); });
  };
  Promise.all([...document.querySelectorAll("#pov img")].map(img => img.decode ? img.decode().catch(() => {}) : Promise.resolve())).then(go);
  setTimeout(go, 7000);
}
main();
})();
