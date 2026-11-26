const revealButton = document.querySelector("#reveal-button");
const birthdayNote = document.querySelector("#birthday-note");
const partyButton = document.querySelector("#party-button");
const soundNote = document.querySelector("#sound-note");
const confettiLayer = document.querySelector("#confetti-layer");

revealButton.addEventListener("click", () => {
  const isOpen = revealButton.getAttribute("aria-expanded") === "true";
  revealButton.setAttribute("aria-expanded", String(!isOpen));
  birthdayNote.hidden = isOpen;
  revealButton.innerHTML = isOpen
    ? 'Abrir tu sorpresa <span aria-hidden="true">♡</span>'
    : 'Cerrar mensajito <span aria-hidden="true">♡</span>';
  if (!isOpen) birthdayNote.focus();
});

function confettiBurst() {
  const colors = ["#f5bd4b", "#e9594c", "#56ad91", "#6685c4", "#fff8e9"];
  for (let i = 0; i < 86; i += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.backgroundColor = colors[i % colors.length];
    piece.style.setProperty("--drift", `${Math.random() * 190 - 95}px`);
    piece.style.setProperty("--spin", `${Math.random() * 900 - 450}deg`);
    piece.style.setProperty("--fall-time", `${2.3 + Math.random() * 2.2}s`);
    piece.style.animationDelay = `${Math.random() * 0.6}s`;
    confettiLayer.append(piece);
    piece.addEventListener("animationend", () => piece.remove(), { once: true });
  }
}

function playBirthdayTune() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return false;
  const context = new AudioContext();
  const melody = [523, 523, 587, 523, 698, 659, 523, 523, 587, 523, 784, 698];
  const beat = 0.21;
  melody.forEach((frequency, index) => {
    const start = context.currentTime + index * beat;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.12, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + beat * 0.83);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + beat * 0.9);
  });
  window.setTimeout(() => context.close(), melody.length * beat * 1000 + 500);
  return true;
}

partyButton.addEventListener("click", () => {
  confettiBurst();
  const played = playBirthdayTune();
  soundNote.textContent = played
    ? "¡Eso! Un poquito de música y confeti para ti."
    : "¡Confeti para ti! Tu navegador no pudo reproducir la tonadita.";
  partyButton.setAttribute("aria-label", "Volver a celebrar con música y confeti");
});
