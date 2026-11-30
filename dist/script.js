async function playBirthdayTune(context) {
  await context.resume();
  if (context !== audio) return;

  // A single, synthesized melody: the familiar Happy Birthday tune, with no vocals.
  const melody = [
    [261.63, 0.75], [261.63, 0.25], [293.66, 1], [261.63, 1], [349.23, 1], [329.63, 2],
    [261.63, 0.75], [261.63, 0.25], [293.66, 1], [261.63, 1], [392, 1], [349.23, 2],
    [261.63, 0.75], [261.63, 0.25], [523.25, 1], [440, 1], [349.23, 1], [329.63, 1], [293.66, 2],
    [466.16, 0.75], [466.16, 0.25], [440, 1], [349.23, 1], [392, 1], [349.23, 2],
  ];
  const beat = 0.34;
  let start = context.currentTime + 0.05;

  melody.forEach(([frequency, beats]) => {
    const duration = beat * beats;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.14, start + 0.025);
    gain.gain.linearRampToValueAtTime(0.09, start + duration * 0.2);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration * 0.9);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration * 0.92);
    start += duration;
  });
  window.setTimeout(() => stopTune(context), (start - context.currentTime) * 1000 + 300);
  return true;
}

const scene = document.querySelector(".scene");
const letter = document.querySelector("#letter");
const openButton = document.querySelector("#open-letter");
const message = document.querySelector("#message");
const music = document.querySelector("#music");
const announcement = document.querySelector("#announcement");
const canvas = document.querySelector("#confetti");
const brush = canvas.getContext("2d");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const colors = ["#9774ae", "#d999a6", "#e4bb75", "#89a58d", "#fff8ec"];
let audio = null;
let particles = [];
let frame = 0;
let lastTime = 0;

function stopTune(context) {
  if (audio !== context) return;
  audio = null;
  music.setAttribute("aria-pressed", "false");
  music.setAttribute("aria-label", "Reproducir música de cumpleaños");
  if (context.state !== "closed") context.close().catch(() => {});
}

music.addEventListener("click", async () => {
  if (audio) {
    stopTune(audio);
    return;
  }
  const Audio = window.AudioContext || window.webkitAudioContext;
  try {
    const context = new Audio();
    audio = context;
    music.setAttribute("aria-pressed", "true");
    music.setAttribute("aria-label", "Detener la música");
    await playBirthdayTune(context);
  } catch {
    if (audio) stopTune(audio);
    announcement.textContent = "Tu navegador no pudo reproducir la música.";
  }
});

function resize() {
  document.documentElement.style.setProperty("--screen-height", window.innerHeight + "px");
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(canvas.clientWidth * ratio);
  canvas.height = Math.round(canvas.clientHeight * ratio);
  if (brush) brush.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function draw(now) {
  const dt = Math.min((now - lastTime) / 1000, .04);
  lastTime = now;
  brush.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  particles = particles.filter(p => p.life > 0 && p.y < canvas.clientHeight + 16);
  for (const p of particles) {
    p.life -= dt;
    p.vy += 255 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.angle += dt * p.spin;
    brush.save();
    brush.translate(p.x, p.y);
    brush.rotate(p.angle);
    brush.globalAlpha = Math.min(1, Math.max(0, p.life * 2));
    brush.fillStyle = p.color;
    brush.fillRect(-p.size / 2, -2, p.size, 2 + Math.abs(Math.cos(p.angle)) * 4);
    brush.restore();
  }
  frame = particles.length ? requestAnimationFrame(draw) : 0;
}

function confetti(x, y, shower = false) {
  if (!brush || reduceMotion.matches) return;
  const count = shower ? 90 : 25;
  for (let i = 0; i < count; i++) {
    particles.push({
      x: shower ? Math.random() * canvas.clientWidth : x,
      y: shower ? -Math.random() * 110 : y,
      vx: (Math.random() - .5) * (shower ? 75 : 320),
      vy: shower ? 25 + Math.random() * 90 : -45 - Math.random() * 210,
      size: 4 + Math.random() * 6, angle: Math.random() * Math.PI,
      spin: Math.random() * 8 - 4, life: shower ? 3.4 : 1.45,
      color: colors[i % colors.length]
    });
  }
  if (particles.length > 320) particles.splice(0, particles.length - 320);
  if (!frame) {
    lastTime = performance.now();
    frame = requestAnimationFrame(draw);
  }
}

function showMessage(open) {
  letter.classList.toggle("opened", open);
  message.setAttribute("aria-hidden", String(!open));
  letter.querySelector(".cover").setAttribute("aria-hidden", String(open));
  openButton.setAttribute("aria-expanded", String(open));
  openButton.querySelector("span").textContent = open ? "Volver al sobre" : "Abrir mi carta";
  if (open) {
    // Wait until the reverse face is visible before moving keyboard focus.
    window.setTimeout(() => {
      if (letter.classList.contains("opened")) message.querySelector(".message-copy").focus();
    }, reduceMotion.matches ? 0 : 550);
  }
}

function celebrateTap(event, x, y) {
  confetti(x, y);
  if (openButton.hidden || music.contains(event.target)) return;
  const open = letter.classList.contains("opened");
  if (!open || openButton.contains(event.target)) showMessage(!open);
}

let touchStart = null;
let lastSurfaceTap = -Infinity;
document.addEventListener("touchstart", event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
document.addEventListener("touchend", event => {
  const touch = event.changedTouches[0];
  const start = touchStart;
  touchStart = null;
  if (!start || event.target.closest("button") || event.touches.length) return;
  if (Math.hypot(touch.clientX - start.clientX, touch.clientY - start.clientY) > 12) return;
  lastSurfaceTap = performance.now();
  celebrateTap(event, touch.clientX, touch.clientY);
}, { passive: true });
document.addEventListener("click", event => {
  if (event.detail && !event.target.closest("button") && performance.now() - lastSurfaceTap < 700) return;
  const box = event.target.getBoundingClientRect();
  celebrateTap(event, event.detail ? event.clientX : box.left + box.width / 2,
    event.detail ? event.clientY : box.top + box.height / 2);
});
resize();
window.addEventListener("resize", resize);
window.addEventListener("load", () => {
  confetti(0, 0, true);
  window.setTimeout(() => {
    openButton.hidden = false;
    scene.classList.add("ready");
    document.querySelector(".waiting").setAttribute("aria-hidden", "true");
    announcement.textContent = "Tu carta está lista. Toca para abrirla.";
  }, 10000);
}, { once: true });
