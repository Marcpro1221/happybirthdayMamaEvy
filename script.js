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

window.addEventListener("load", () => {
  confettiBurst();
}, { once: true });

async function playBirthdayTune() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return false;

  const context = new AudioContext();
  try {
    await context.resume();
  } catch {
    await context.close();
    return false;
  }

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
  window.setTimeout(() => context.close(), (start - context.currentTime) * 1000 + 300);
  return true;
}

partyButton.addEventListener("click", async () => {
  confettiBurst();
  let played = false;
  try {
    played = await playBirthdayTune();
  } catch {
    played = false;
  }
  soundNote.textContent = played
    ? "¡Feliz cumpleaños! Una tonadita para celebrar."
    : "¡Confeti para ti! Tu navegador no pudo reproducir la tonadita.";
  partyButton.setAttribute("aria-label", "Reproducir la melodía de feliz cumpleaños y lanzar confeti");
});
