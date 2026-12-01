const letter = document.querySelector("#letter");
const openButton = document.querySelector("#open-letter");
const message = document.querySelector("#message");
const music = document.querySelector("#music");
const announcement = document.querySelector("#announcement");
const canvas = document.querySelector("#confetti");
const brush = canvas.getContext("2d");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const colors = ["#b84e73", "#e8a0ad", "#e7b878", "#a5a07d", "#fff1e8"];
const track = document.querySelector("#birthday-music");
let musicWanted = true;
let opening = false;
let particles = [];
let frame = 0;
let lastTime = 0;

function startMusic() {
  if (!musicWanted || !track.paused) return;
  const playback = track.play();
  if (playback) playback.catch(error => {
    if (error.name === "NotAllowedError" && musicWanted && track.paused && !opening && !letter.classList.contains("opened")) {
      openButton.querySelector("span").textContent = "Abrir con música";
    } else if (error.name === "NotSupportedError") {
      announcement.textContent = "Tu navegador no pudo reproducir la música.";
    }
  });
}

function updateMusicButton() {
  music.setAttribute("aria-pressed", String(!track.paused));
  music.setAttribute("aria-label", track.paused ? "Reproducir música de cumpleaños" : "Pausar la música");
}

track.addEventListener("playing", () => {
  updateMusicButton();
  if (!letter.classList.contains("opened")) openButton.querySelector("span").textContent = "Abrir mi carta";
});
track.addEventListener("pause", updateMusicButton);
track.addEventListener("ended", () => {
  // WebKit can pause a looping WAV after seeking to zero. Replay on ended instead.
  if (!musicWanted) return;
  track.currentTime = 0;
  startMusic();
});
music.addEventListener("click", () => {
  musicWanted = track.paused;
  if (musicWanted) startMusic();
  else track.pause();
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

function openLetter() {
  if (opening || letter.classList.contains("opened")) return;
  if (reduceMotion.matches) {
    showMessage(true);
    return;
  }
  opening = true;
  letter.classList.add("wishing");
  openButton.setAttribute("aria-disabled", "true");
  announcement.textContent = "Pide un deseo. Se apagan las tres velitas y la vela del número 50.";
  window.setTimeout(() => {
    showMessage(true);
    window.setTimeout(() => {
      letter.classList.remove("wishing");
      openButton.removeAttribute("aria-disabled");
      announcement.textContent = "";
      opening = false;
    }, 550);
  }, 2200);
}

function celebrateTap(event, x, y) {
  confetti(x, y);
  if (music.contains(event.target)) return;
  if (opening) return;
  if (openButton.contains(event.target) && letter.classList.contains("opened")) {
    showMessage(false);
    openButton.focus();
  } else if (openButton.contains(event.target) || letter.querySelector(".cover").contains(event.target)) {
    openLetter();
  }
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
  if (!start || event.touches.length) return;
  if (Math.hypot(touch.clientX - start.clientX, touch.clientY - start.clientY) > 12) return;
  if (!music.contains(event.target)) startMusic();
  if (event.target.closest("button")) return;
  lastSurfaceTap = performance.now();
  celebrateTap(event, touch.clientX, touch.clientY);
}, { passive: true });
document.addEventListener("click", event => {
  // Some mobile browsers grant playback on the click following touchend.
  if (!music.contains(event.target)) startMusic();
  if (event.detail && !event.target.closest("button") && performance.now() - lastSurfaceTap < 700) return;
  const box = event.target.getBoundingClientRect();
  celebrateTap(event, event.detail ? event.clientX : box.left + box.width / 2,
    event.detail ? event.clientY : box.top + box.height / 2);
});
resize();
window.addEventListener("resize", resize);
startMusic();
window.addEventListener("load", () => confetti(0, 0, true), { once: true });
