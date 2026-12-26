// Paint the illustrations once per size. All contours, shadows and ripples are local.
const paintings = new Map();
function paint(canvas) {
  const kind = canvas.dataset.art;
  const w = Math.round(canvas.clientWidth),
    h = Math.round(canvas.clientHeight);
  if (!w || !h) return;
  const moonlit = kind==="lake" && document.documentElement.dataset.theme==="dark";
  const k = [kind, w, h, moonlit].join();
  if (canvas.dataset.key === k) return;
  canvas.dataset.key = k;
  const ratio = Math.min(2, devicePixelRatio || 1);
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  const c = canvas.getContext("2d");
  if (paintings.has(k)) {
    c.drawImage(paintings.get(k), 0, 0);
    return;
  }
  c.scale(ratio, ratio);
  let seed = kind.charCodeAt(0) * 947;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const palette = {
    lake: moonlit?[
      "#101c37","#284765","#80a5ac","#55788d",
      "#385979","#203e56","#132f3d","#0d2332"
    ]:[
      "#71999e",
      "#f9c285",
      "#ffebbb",
      "#b68b76",
      "#736f65",
      "#375d58",
      "#133f3d",
      "#102f30",
    ],
    peace: [
      "#a5c9d0",
      "#ffe9c4",
      "#fff1c0",
      "#9dadac",
      "#628a86",
      "#316963",
      "#214e47",
      "#153f3a",
    ],
    trust: [
      "#d4a587",
      "#fbd5a5",
      "#fff1c2",
      "#ca8d60",
      "#a46952",
      "#905044",
      "#623e37",
      "#4b332e",
    ],
    courage: [
      "#b5afc7",
      "#f0d4c3",
      "#ffecce",
      "#a2929e",
      "#776784",
      "#5e506e",
      "#443e5e",
      "#342a47",
    ],
    joy: [
      "#deb373",
      "#ffe296",
      "#fff1af",
      "#c59b56",
      "#a98952",
      "#717350",
      "#414f3d",
      "#283f33",
    ],
    mark: [
      "#a7b7b4",
      "#ffe4b7",
      "#fff2c9",
      "#d4b281",
      "#9e9e73",
      "#687d60",
      "#355f50",
      "#22483d",
    ],
  }[kind];
  const hero = kind === "lake",
    small = w < 570,
    horizon = hero ? 0.655 : 0.72;
  const sx = w * (hero ? (small ? 0.78 : 0.735) : 0.7),
    sy = h * (moonlit ? 0.286 : hero ? (small ? 0.44 : 0.332) : 0.32);
  function grad(y1, y2, ...colors) {
    let g = c.createLinearGradient(0, y1, 0, y2);
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
    return g;
  }
  function disk(x, y, a, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, a, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = grad(0, h * 0.6, palette[0], palette[1], palette[2]);
  c.fillRect(0, 0, w, h);
  let glow = c.createRadialGradient(sx, sy, 0, sx, sy, h * 0.62);
  glow.addColorStop(0, moonlit?"#c9e8fcbb":"#fff5c9fa");
  glow.addColorStop(0.32, moonlit?"#96c1f642":"#ffdb8a95");
  glow.addColorStop(1, moonlit?"#86adf000":"#ffd38800");
  c.fillStyle = glow;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 100; i++) {
    c.fillStyle = "#ffefc620";
    c.beginPath();
    c.ellipse(
      w * r(),
      r() * h * 0.45,
      r() * w * 0.14,
      r() * h * 0.009,
      0,
      0,
      7,
    );
    c.fill();
  }
  if(moonlit){
    for(let i=0;i<Math.round(w*.31);i++){
      const x=r()*w,y=r()*h*.53,size=r();
      if(Math.hypot(x-sx,y-sy)>h*.095)disk(x,y,.3+size*.85,size>.91?"#f4f7ecdd":"#e8fcff73");
    }
    disk(sx,sy,Math.min(w*.07,h*.066),"#f6f6de");
  }else disk(sx, sy, h * (hero ? 0.082 : 0.124), "#fff7d6");
  const water = h * horizon;
  const furthest = hero ? 4 : 6;
  function pine(x, y, size, col) {
    c.fillStyle = col;
    c.fillRect(x - size * 0.011, y - size, size * 0.022, size);
    for (let j = 0; j < 12; j++) {
      let d = (j + 1) / 13,
        a = (0.035 + d * 0.145) * size * (0.8 + r() * 0.35),
        v = y - size + d * size * 0.91;
      c.beginPath();
      c.moveTo(x, v - size * 0.14);
      for (let side of [-1, 1]) {
        c.lineTo(x + side * a * 0.64, v);
        c.lineTo(x + side * a, v + size * 0.047);
        c.lineTo(x + side * a * 0.48, v + size * 0.035);
        c.lineTo(x + side * a * 0.55, v + size * 0.06);
        c.lineTo(x, v + size * 0.034);
        c.closePath();
        c.moveTo(x, v - size * 0.14);
      }
      c.fill();
    }
  }
  for (let j = 0; j < furthest; j++) {
    const col = palette[Math.min(7, j + 3)];
    c.beginPath();
    c.moveTo(0, h);
    let n = 0;
    const ys = [];
    for (let x = 0; x <= w; x++) {
      const t = x / w,
        dist = Math.abs(x - sx) / w;
      n = n * 0.96 + (r() - 0.5) * h * 0.009;
      let y =
        h *
          (0.37 +
            0.105 * j +
            0.043 * Math.sin(t * 15 + 2.2 * j) +
            0.026 * Math.cos(t * 33 + 3 * j) +
            0.011 * Math.sin(t * 58 + j * 0.2)) +
        n;
      if (hero) {
        y += h * (0.09 - Math.min(0.3, dist) * 0.51);
        if (j >= 2) y += h * (0.16 - 1.08 * dist + 0.2 * (j - 2));
        y = Math.min(y, water + 2);
      }
      ys.push(y);
      c.lineTo(x, y);
    }
    c.lineTo(w, h);
    c.fillStyle = col;
    c.fill();
    if (j >= 2)
      for (let x = 0; x < w; x += 1 + Math.floor(r() * 3)) {
        if (ys[x] < water - 2 || !hero)
          pine(x, ys[x] + 2, (0.012 + r() * 0.061) * (j - 1) * h, col);
      }
  }
  if (hero) {
    c.fillStyle = moonlit?grad(water,h,"#729bb2","#345c73","#10293b"):grad(water, h, "#efc085", "#92a190", "#476f69");
    c.fillRect(0, water, w, h - water);
    for (let i = 0; i < 1650; i++) {
      const x = r() * w,
        y = r() * (h - water),
        a = Math.abs(x - sx) / h;
      c.fillStyle =
        a < 0.05 + r() * 0.2
          ? moonlit?"#cceaff9d":"#ffefb995"
          : r() > 0.5
            ? "#173e4036"
            : moonlit?"#b6daff23":"#fff1be48";
      c.fillRect(x, water + y, 1 + r() * w * 0.047, 0.25 + r() * 1.2);
    }
    for (let side of [0, 1])
      for (let j = 0; j < 3; j++) {
        let col = palette[5 + j],
          len = Math.round(w * (side ? 0.193 : 0.625) * (1 - 0.18 * j));
        for (let a = 0; a < len; a++) {
          let x = side ? w - 1 - a : a,
            t = 1 - a / len;
          let base = water + h * (j * 0.096 + 0.07 * t),
            y =
              base -
              h * t * (0.32 - 0.07 * j) +
              h * t * 0.045 * Math.sin(a * 0.06 + j);
          c.fillStyle = col;
          c.fillRect(x, y, 1.5, base - y + 1);
          c.globalAlpha = 0.36;
          c.fillRect(x, base, 1.5, (base - y) * (0.25 + r() * 0.65));
          c.globalAlpha = 1;
          if (a % 3 === 0) pine(x, y + 1, (0.025 + r() * 0.17) * h * t, col);
        }
      }
    for (let i = 0; i < 22; i++) {
      let x = r() * w * 0.47;
      pine(x, h * 1.05, h * (0.32 + r() * 0.6) * (1 - x / w), "#102f30");
    }
    for (let x = w * 0.89; x < w + 25; x += 10)
      pine(x, h + 15, (x / w - 0.86) * (2 + r() * 3.8) * h, "#0e3030");
  }
  for (let i = 0; !moonlit && i < (hero ? 6 : 3); i++) {
    let x = sx + (i % 2 ? 1 : -1) * (0.09 + r() * 0.13) * w,
      y = (0.12 + r() * 0.22) * h,
      a = h * (0.009 + r() * 0.016);
    c.strokeStyle = "#243a39";
    c.lineWidth = Math.max(0.7, a * 0.22);
    c.beginPath();
    c.moveTo(x - a, y);
    c.quadraticCurveTo(x - a * 0.25, y, x, y + a * 0.48);
    c.quadraticCurveTo(x + a * 0.25, y, x + a, y - a * 0.24);
    c.stroke();
  }
  if (kind === "mark") {
    let x = 0.42 * w,
      y = 0.61 * h;
    c.fillStyle = "#fae5bb";
    c.fillRect(x, y - h * 0.21, w * 0.27, h * 0.25);
    c.fillRect(x + w * 0.175, y - h * 0.32, w * 0.074, h * 0.21);
    c.fillStyle = "#a35633";
    c.beginPath();
    c.moveTo(x - 2, y - h * 0.2);
    c.lineTo(x + w * 0.12, y - h * 0.28);
    c.lineTo(x + w * 0.29, y - h * 0.2);
    c.fill();
    c.fillStyle = "#594532";
    c.fillRect(x + w * 0.1, y - h * 0.095, w * 0.048, h * 0.135);
    for (let i = 0; i < 4; i++)
      pine(
        0.16 * w + i * 0.058 * w,
        y + h * 0.096,
        (0.24 + r() * 0.15) * h,
        palette[7],
      );
    c.fillStyle = palette[7];
    c.beginPath();
    c.ellipse(0.6 * w, 1.03 * h, w, 0.39 * h, -0.09, 0, 7);
    c.fill();
  }
  let im = c.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < im.data.length; i += 4) {
    let g = (r() - 0.5) * 15;
    for (let j = i; j < i + 3; j++) im.data[j] += g;
  }
  c.putImageData(im, 0, 0);
  if (paintings.size > 13) paintings.clear();
  const copy = document.createElement("canvas");
  copy.width = canvas.width;
  copy.height = canvas.height;
  copy.getContext("2d").drawImage(canvas, 0, 0);
  paintings.set(k, copy);
}
function landscapes() {
  document.querySelectorAll("canvas[data-art]").forEach(paint);
}
window.addEventListener("resize", landscapes);
window.addEventListener("closer-theme",landscapes);
