const button = document.querySelector('#boost-button');
const message = document.querySelector('#boost-message');
const sparkles = document.querySelector('#boost-sparkles');
const messages = [
  'Little by little, a little becomes a lot.',
  'A quiet day can still be a good day.',
  'The best time to begin is whenever you’re ready.',
  'A small step is still a step forward.',
  'Take the day one kind moment at a time.',
  'A cloudy morning can turn into a sunny afternoon.',
  'Give yourself the patience you’d give a friend.',
  'Even a slow day can bring something good.'
];
let previous;
let animation;
let audio;

async function playChime() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    audio ??= new Audio();
    if (audio.state === 'suspended') await audio.resume();
    if (audio.state !== 'running') return;
    const start = audio.currentTime;
    [523.25, 659.25, 783.99].forEach((frequency, index) => {
      const time = start + index * 0.055;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.frequency.value = frequency;
      volume.gain.setValueAtTime(0.0001, time);
      volume.gain.exponentialRampToValueAtTime(0.045, time + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);
      tone.connect(volume).connect(audio.destination);
      tone.onended = () => { tone.disconnect(); volume.disconnect(); };
      tone.start(time);
      tone.stop(time + 0.25);
    });
  } catch {
    // The message still appears if the device cannot play audio.
  }
}

button.addEventListener('click', () => {
  const choices = messages.filter(text => text !== previous);
  previous = choices[Math.floor(Math.random() * choices.length)];
  message.textContent = previous;
  void playChime();
  sparkles.replaceChildren();
  animation?.cancel();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  for (let index = 0; index < 8; index++) {
    const star = document.createElement('span');
    star.textContent = index % 2 ? '✧' : '✦';
    const angle = index * Math.PI / 4;
    star.style.setProperty('--x', Math.round(Math.cos(angle) * 85) + 'px');
    star.style.setProperty('--y', Math.round(Math.sin(angle) * 55) + 'px');
    star.addEventListener('animationend', () => star.remove(), { once: true });
    sparkles.append(star);
  }
  animation = message.animate?.([
    { opacity: 0.4, transform: 'translateY(6px) scale(.97)' },
    { opacity: 1, transform: 'translateY(0) scale(1)' }
  ], { duration: 380, easing: 'ease-out' });
});
