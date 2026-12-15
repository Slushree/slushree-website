const startup = document.querySelector('#startup');
const backgroundVideo = document.querySelector('#background-video');
const pageShell = document.querySelector('.page-shell');
pageShell.inert = true;

const introSound = new Audio('assets/startup.mp3');
const now = Date.now();
const birthday = now >= Date.parse('2026-12-15T00:00:00-04:00') &&
  now < Date.parse('2026-12-16T00:00:00-04:00');
const confettiSource = 'assets/birthday-confetti-30fps.webp';
const showConfetti = birthday && !matchMedia('(prefers-reduced-motion: reduce)').matches;
const confettiAsset = showConfetti ? fetch(confettiSource)
  .then(response => response.ok ? response.blob() : null)
  .catch(() => null) : null;

function launchConfettiBurst(asset) {
  const url = URL.createObjectURL(asset);
  const confetti = new Image();
  confetti.className = 'birthday-confetti';
  confetti.alt = '';
  confetti.draggable = false;
  const cleanup = () => {
    confetti.remove();
    URL.revokeObjectURL(url);
  };
  confetti.addEventListener('load', () => document.body.append(confetti), { once: true });
  confetti.addEventListener('error', cleanup, { once: true });
  confetti.addEventListener('animationend', cleanup, { once: true });
  confetti.src = url;
}
const mainMusic = new Audio();
const birthdayIntro = birthday ? new Audio() : null;
let homepageMusic = birthdayIntro ?? mainMusic;
const friendsMusic = new Audio('site/assets/wii-u-friend-list-loop.wav');
friendsMusic.loop = true;
friendsMusic.volume = .65;
const newsMusic = new Audio('site/news/wii-u-notifications-loop.wav');
newsMusic.loop = true;
newsMusic.volume = .65;
let openChannel = null;
const hoverSound = new Audio('assets/hover-sound.wav');
const clickSound = new Audio('assets/click-sound.wav');

let startupFinished = false;
let introFinished = false;

introSound.preload = 'auto';
mainMusic.loop = true;
mainMusic.preload = 'auto';
if (birthdayIntro) {
  birthdayIntro.preload = 'auto';
  birthdayIntro.addEventListener('ended', () => {
    homepageMusic = mainMusic;
    startMainMusic();
  }, { once: true });
}
hoverSound.preload = 'auto';
clickSound.preload = 'auto';

function playAudio(audio) {
  if (document.hidden && audio !== backgroundVideo) return;
  audio.play().catch(() => {});
}

function startMainMusic() {
  if (introFinished && !openChannel) playAudio(homepageMusic);
}

backgroundVideo.addEventListener('loadedmetadata', () => {
  backgroundVideo.currentTime = 2;
  playAudio(backgroundVideo);
});

backgroundVideo.addEventListener('timeupdate', () => {
  if (backgroundVideo.currentTime >= 598) {
    backgroundVideo.currentTime = 2;
  }
});

introSound.addEventListener('ended', () => {
  introFinished = true;
});

function finishStartup() {
  if (startupFinished) return;

  startupFinished = true;

  introSound.pause();
  introSound.currentTime = 0;
  introFinished = true;
  startMainMusic();

  startup.classList.add('startup-leaving');
  setTimeout(() => {
    startup.remove();
    pageShell.inert = false;
  }, 500);
  confettiAsset?.then(asset => {
    if (!asset) return;
    launchConfettiBurst(asset);
    setTimeout(() => launchConfettiBurst(asset), 2400);
  });
}

async function loadMedia(media, source) {
  const response = await fetch(source);
  if (!response.ok) throw new Error('Could not load ' + source);
  const asset = await response.blob();
  const url = URL.createObjectURL(asset);
  media.src = url;
  return url;
}

function waitForBackground() {
  return new Promise(resolve => {
    const events = ['seeked', 'canplay', 'playing'];
    function done() {
      for (const event of events) backgroundVideo.removeEventListener(event, check);
      backgroundVideo.removeEventListener('error', done);
      resolve();
    }
    function check() {
      if (backgroundVideo.error || backgroundVideo.networkState === HTMLMediaElement.NETWORK_NO_SOURCE ||
          (!backgroundVideo.seeking && backgroundVideo.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA)) done();
    }
    for (const event of events) backgroundVideo.addEventListener(event, check);
    backgroundVideo.addEventListener('error', done);
    check();
  });
}

const returningFromFriends = new URLSearchParams(location.search).get('from') === 'friends';
const videoSource = backgroundVideo.querySelector('source').dataset.src;
const musicSource = birthday ? 'assets/birthday-loop.flac' : 'assets/main-music.mp3';
if (returningFromFriends) {
  backgroundVideo.src = videoSource;
  mainMusic.src = musicSource;
  if (birthdayIntro) birthdayIntro.src = 'assets/birthday-intro.flac';
  const cleanUrl = new URL(location.href);
  cleanUrl.searchParams.delete('from');
  history.replaceState(history.state, '', cleanUrl);
  startupFinished = introFinished = true;
  startup.remove();
  pageShell.inert = false;
  startMainMusic();
} else {
  playAudio(introSound);
  const minimumSplash = new Promise(resolve => setTimeout(resolve, 5000));
  const pageLoaded = document.readyState === 'complete'
    ? Promise.resolve()
    : new Promise(resolve => window.addEventListener('load', resolve, { once: true }));
  const homepageReady = pageLoaded.then(() => Promise.allSettled([
    document.fonts.ready,
    ...Array.from(document.querySelectorAll('.page-shell img'), image => image.decode()),
  ]));
  const backgroundReady = loadMedia(backgroundVideo, videoSource).then(waitForBackground);
  const musicReady = loadMedia(mainMusic, musicSource).catch(() => { mainMusic.src = musicSource; });
  const birthdayIntroReady = birthdayIntro && loadMedia(birthdayIntro, 'assets/birthday-intro.flac')
    .catch(() => { homepageMusic = mainMusic; });
  Promise.allSettled([
    minimumSplash, homepageReady, backgroundReady, musicReady, birthdayIntroReady, confettiAsset,
  ]).then(finishStartup);
}

document.addEventListener('pointerdown', () => {
  if (openChannel) return;
  if (!startupFinished && introSound.paused) {
    playAudio(introSound);
  }

  if (startupFinished && introFinished && homepageMusic.paused) {
    playAudio(homepageMusic);
  }
}, { once: false });

function pauseSound() {
  [introSound, mainMusic, clickSound, hoverSound, friendsMusic, newsMusic].forEach(audio => audio.pause());
  birthdayIntro?.pause();
}

function resumeMusic() {
  playAudio(openChannel?.music ?? (introFinished ? homepageMusic : introSound));
}

if (birthday) {
  const messages = [
    'It’s My Birthday!!!',
    'Oh? Me? It’s My Birthday!',
    'What’s This? It’s My Birthday!',
    'This Is My Birthday Text',
    'p',
    'Me When I Have A Birthday So I Add It Here',
  ];
  const banner = document.createElement('div');
  banner.className = 'birthday-banner';
  const track = document.createElement('div');
  track.className = 'birthday-banner-track';
  let message = messages[0];
  try {
    const key = 'birthday-2026-banner-message';
    const previous = localStorage.getItem(key);
    if (previous !== null) {
      const choices = messages.filter(line => line !== previous);
      message = choices[Math.floor(Math.random() * choices.length)];
    }
    localStorage.setItem(key, message);
  } catch {
    // Keep the first message if browser storage is unavailable.
  }
  for (const [index, part] of message.split('’').entries()) {
    if (index > 0) {
      const apostrophe = document.createElement('span');
      apostrophe.className = 'birthday-apostrophe';
      apostrophe.textContent = '’';
      track.append(apostrophe);
    }
    track.append(part);
  }
  banner.append(track);
  pageShell.before(banner);
}
function registerChannel(selector, title, music, closeMessage) {
  const link = document.querySelector(selector);
  link.addEventListener('click', event => {
    if (location.protocol === 'file:' || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (openChannel) return;
    pauseSound();
    playAudio(music);
    const url = new URL(link.href);
    url.searchParams.set('embedded', '1');
    const frame = document.createElement('iframe');
    frame.title = title;
    frame.className = 'friends-frame';
    frame.src = url.href;
    openChannel = { frame, link, music, closeMessage };
    pageShell.inert = true;
    document.body.append(frame);
    frame.focus();
  });
}
registerChannel('.friends-launch', 'Friends List', friendsMusic, 'friends:back');
registerChannel('.news-launch', 'News', newsMusic, 'news:back');

window.addEventListener('message', event => {
  if (!openChannel || event.source !== openChannel.frame.contentWindow ||
      event.origin !== location.origin || event.data !== openChannel.closeMessage) return;
  const { frame, music, link } = openChannel;
  openChannel = null;
  frame.remove();
  music.pause();
  pageShell.inert = false;
  link.focus({ preventScroll: true });
  resumeMusic();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseSound();
  else resumeMusic();
});
window.addEventListener('pagehide', pauseSound);
window.addEventListener('pageshow', event => {
  if (event.persisted) resumeMusic();
});

document.querySelectorAll('a[href]:not([href="#"])').forEach((link) => {
  link.addEventListener('click', () => {
    clickSound.currentTime = 0;
    playAudio(clickSound);
  });
});

document.querySelectorAll('.social-links a').forEach((link) => {
  link.addEventListener('pointerenter', () => {
    hoverSound.currentTime = 0;
    playAudio(hoverSound);
  });

  link.addEventListener('pointerleave', () => {
    hoverSound.pause();
    hoverSound.currentTime = 0;
  });
});
