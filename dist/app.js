const $ = (id) => document.getElementById(id);
const playerUi = $('playerUi');
const carStage = $('carStage');
const screenStage = $('screenStage');
const carPhoto = $('carPhoto');
const mobileScreen = $('screenView');
const siteMessage = document.querySelector('.site-message');
const audio = $('audio');

let surahs = [];
let reciters = [];
let selectedReciterId = 'luhaidan';
let currentIndex = 17;
let currentPage = 'now';
let repeatAll = false;
const accents = [
  ['monochrome', 'White', '#FFFFFF', '#303030'],
  ['sand-gold', 'Sand Gold', '#C49A62', '#795024'],
  ['terracotta', 'Terracotta', '#C77C60', '#873F28'],
  ['desert-beige', 'Desert Beige', '#D8C4A5', '#675137'],
  ['burgundy', 'Burgundy', '#B66B7A', '#793247'],
  ['copper', 'Copper', '#C58A6B', '#804225'],
  ['amber', 'Amber', '#E0B15C', '#765100'],
  ['glacier-blue', 'Glacier Blue', '#82AAC9', '#315B79'],
  ['sage', 'Sage', '#91A88B', '#3B5A3B']
];
let accent = 'monochrome';
let displayMode = 'dark';
function fitPlayer() {
  const mobile = matchMedia('(max-width: 680px)').matches;
  const stage = mobile ? screenStage : carStage;
  if (playerUi.parentElement !== stage) stage.appendChild(playerUi);
  if (!carPhoto.naturalWidth) return;
  const scene = document.querySelector('.experience');
  const scale = Math.max(scene.clientWidth / carPhoto.naturalWidth, scene.clientHeight / carPhoto.naturalHeight);
  const left = (scene.clientWidth - carPhoto.naturalWidth * scale) / 2;
  const top = (scene.clientHeight - carPhoto.naturalHeight * scale) / 2;
  if (mobile) {
    // Inset from the supplied screen edge so its physical bezel remains visible.
    const display = { x: 140, y: 737, width: 668, height: 390 };
    const screenLeft = left + display.x * scale;
    const screenTop = top + display.y * scale;
    const screenWidth = display.width * scale;
    Object.assign(mobileScreen.style, {
      left: `${screenLeft}px`,
      top: `${screenTop}px`,
      width: `${screenWidth}px`,
      height: `${display.height * scale}px`
    });
    Object.assign(siteMessage.style, {
      left: `${screenLeft}px`,
      top: `${screenTop - 85}px`,
      width: `${screenWidth}px`,
      transform: 'none'
    });
    playerUi.style.transform = `scale(${stage.clientWidth / 1024}, ${stage.clientHeight / 600})`;
    return;
  }
  siteMessage.removeAttribute('style');
  const display = { x: 483, y: 385, width: 696, height: 408 };
  Object.assign(carStage.style, {
    left: `${left + display.x * scale}px`,
    top: `${top + display.y * scale}px`,
    width: `${display.width * scale}px`,
    height: `${display.height * scale}px`
  });
  playerUi.style.transform = `scale(${carStage.clientWidth / 1024}, ${carStage.clientHeight / 600})`;
}

function setPage(page) {
  currentPage = page;
  for (const section of document.querySelectorAll('.player-page')) {
    section.hidden = section.id !== `page-${page}`;
  }
  for (const button of document.querySelectorAll('.nav-link')) {
    const active = button.dataset.page === page;
    button.classList.toggle('is-current', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  $('pageLabel').textContent = page === 'now' ? 'Now playing' : page;
}

function updateClock() {
  $('panelClock').textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: false });
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '--:--';
  const whole = Math.floor(seconds);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const remainder = String(whole % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${remainder}` : `${minutes}:${remainder}`;
}

function audioUrl(surah) {
  const reciter = reciters.find((item) => item.id === selectedReciterId);
  return `${reciter.server}${String(surah.number).padStart(3, '0')}.mp3`;
}

function updateTrackText() {
  const surah = surahs[currentIndex];
  if (!surah) return;
  $('titleAr').textContent = `سورة ${surah.nameAr}`;
  $('titleEn').textContent = surah.name;
  $('trackReciter').textContent = reciters.find((item) => item.id === selectedReciterId)?.name || '';
  $('previousButton').disabled = currentIndex === 0;
  $('nextButton').disabled = currentIndex === surahs.length - 1;
}

async function selectTrack(index, autoplay = false) {
  if (!surahs[index]) return;
  currentIndex = index;
  audio.pause();
  audio.src = audioUrl(surahs[index]);
  audio.load();
  audio.playbackRate = Number($('speedButton').dataset.rate || 1);
  $('currentTime').textContent = '0:00';
  $('duration').textContent = '--:--';
  $('progress').value = '0';
  $('progress').style.setProperty('--pct', '0%');
  $('playStatus').textContent = 'Ready to play';
  updateTrackText();
  updatePlayButton();
  setPage('now');
  if (autoplay) await playAudio();
}

async function playAudio() {
  if (!audio.src && surahs[currentIndex]) audio.src = audioUrl(surahs[currentIndex]);
  $('playStatus').textContent = 'Loading recitation…';
  try {
    await audio.play();
  } catch {
    $('playStatus').textContent = 'Could not stream · Check connection';
    updatePlayButton();
  }
}

function updatePlayButton() {
  const playing = !audio.paused && !audio.ended;
  $('playIcon').hidden = playing;
  $('pauseIcon').hidden = !playing;
  $('playButton').setAttribute('aria-label', playing ? 'Pause' : 'Play');
  if (playing) $('playStatus').textContent = 'Playing recitation';
}

function updateProgress() {
  const duration = audio.duration;
  const current = audio.currentTime || 0;
  $('currentTime').textContent = formatTime(current);
  $('duration').textContent = formatTime(duration);
  const percent = Number.isFinite(duration) && duration > 0 ? Math.min(100, current / duration * 100) : 0;
  $('progress').value = String(percent);
  $('progress').style.setProperty('--pct', `${percent}%`);
  $('progress').setAttribute('aria-valuetext', `${formatTime(current)} of ${formatTime(duration)}`);
}

function cycleSpeed() {
  const rates = [1, 1.25, 1.5];
  const current = Number($('speedButton').dataset.rate || 1);
  const next = rates[(rates.indexOf(current) + 1) % rates.length];
  audio.playbackRate = next;
  $('speedButton').dataset.rate = String(next);
  $('speedButton').textContent = `${next}×`;
  $('speedButton').setAttribute('aria-label', `Playback speed, ${next} times`);
  $('speedValue').textContent = `${next}×`;
}

function toggleRepeat() {
  repeatAll = !repeatAll;
  $('repeatButton').classList.toggle('is-on', repeatAll);
  $('repeatButton').setAttribute('aria-pressed', String(repeatAll));
  $('repeatButton').setAttribute('aria-label', `Repeat all, ${repeatAll ? 'on' : 'off'}`);
  $('repeatValue').textContent = repeatAll ? 'On' : 'Off';
}

function applyAppearance(nextMode, nextAccent) {
  displayMode = ['dark', 'light'].includes(nextMode) ? nextMode : 'dark';
  accent = accents.some(([key]) => key === nextAccent) ? nextAccent : 'monochrome';
  playerUi.dataset.display = displayMode;
  const selectedAccent = accents.find(([key]) => key === accent);
  const isLight = playerUi.dataset.display === 'light';
  playerUi.style.setProperty('--gold', selectedAccent[isLight ? 3 : 2]);
  playerUi.style.setProperty('--on-accent', isLight ? '#FFFFFF' : '#191919');
  document.querySelectorAll('[data-accent-choice]').forEach((choice) =>
    choice.style.setProperty('--swatch', accents.find(([key]) => key === choice.dataset.accentChoice)[isLight ? 3 : 2]));
  for (const choice of document.querySelectorAll('[data-accent-choice]')) {
    const selected = choice.dataset.accentChoice === accent;
    choice.classList.toggle('is-selected', selected);
    choice.setAttribute('aria-pressed', String(selected));
  }
  for (const choice of document.querySelectorAll('[data-display-choice]')) {
    const selected = choice.dataset.displayChoice === displayMode;
    choice.classList.toggle('is-selected', selected);
    choice.setAttribute('aria-pressed', String(selected));
  }
  try {
    localStorage.setItem('carQuranAccentV2', accent);
    localStorage.setItem('carQuranDisplay', displayMode);
  } catch { /* Preview still works without storage. */ }
}

function initAppearance() {
  const picker = $('accentPicker');
  for (const [key, label, darkColor] of accents) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.accentChoice = key;
    button.setAttribute('aria-label', label);
    button.title = label;
    button.style.setProperty('--swatch', darkColor);
    button.innerHTML = '<span aria-hidden="true"></span>';
    button.addEventListener('click', () => applyAppearance(displayMode, key));
    picker.appendChild(button);
  }
  document.querySelectorAll('[data-display-choice]').forEach((button) => button.addEventListener('click', () => applyAppearance(button.dataset.displayChoice, accent)));
  $('resetAppearance').addEventListener('click', () => applyAppearance('dark', 'monochrome'));
  let savedMode = 'dark';
  let savedAccent = 'monochrome';
  try {
    savedMode = localStorage.getItem('carQuranDisplay') || savedMode;
    const currentAccent = localStorage.getItem('carQuranAccentV2');
    const previousAccent = localStorage.getItem('carQuranAccent');
    savedAccent = currentAccent || (previousAccent && previousAccent !== 'sand-gold' ? previousAccent : savedAccent);
  } catch { /* Use defaults. */ }
  applyAppearance(savedMode, savedAccent);
}

function renderReciters() {
  const grid = $('reciterGrid');
  grid.replaceChildren();
  for (const reciter of reciters) {
    const selected = reciter.id === selectedReciterId;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `reciter-card${selected ? ' is-selected' : ''}`;
    card.setAttribute('aria-label', `${reciter.name}, browse surahs`);
    card.setAttribute('aria-pressed', String(selected));
    const portrait = document.createElement('span');
    portrait.className = 'reciter-image-slot';
    portrait.lang = 'ar';
    portrait.textContent = reciter.nameAr.slice(0, 1);
    const label = document.createElement('span');
    label.className = 'small-label';
    label.textContent = selected ? 'Selected reciter' : 'Reciter';
    const name = document.createElement('strong');
    name.textContent = reciter.name;
    const arabic = document.createElement('span');
    arabic.className = 'reciter-ar';
    arabic.lang = 'ar';
    arabic.dir = 'rtl';
    arabic.textContent = reciter.nameAr;
    const detail = document.createElement('span');
    detail.className = 'reciter-detail';
    detail.textContent = '114 surahs · Hafs from Asim';
    const action = document.createElement('span');
    action.className = 'reciter-action';
    action.textContent = 'Browse surahs →';
    card.append(portrait, label, name, arabic, detail, action);
    card.addEventListener('click', () => selectReciter(reciter.id));
    grid.appendChild(card);
  }
}

async function selectReciter(id) {
  if (!reciters.some((item) => item.id === id)) return;
  selectedReciterId = id;
  try { localStorage.setItem('carQuranReciter', id); } catch { /* Preview still works without storage. */ }
  $('surahsReciter').textContent = reciters.find((item) => item.id === id).name;
  renderReciters();
  await selectTrack(currentIndex, false);
  setPage('surahs');
}

function renderSurahs(query = '') {
  const list = $('surahList');
  list.replaceChildren();
  const needle = query.trim().toLocaleLowerCase();
  const matches = surahs.filter((surah) => !needle || String(surah.number).includes(needle) || surah.name.toLocaleLowerCase().includes(needle) || surah.nameAr.includes(needle));
  if (!matches.length) {
    const empty = document.createElement('p');
    empty.className = 'no-results';
    empty.textContent = 'No surahs found.';
    list.appendChild(empty);
    return;
  }
  for (const surah of matches) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'surah-row';
    button.setAttribute('role', 'listitem');
    button.setAttribute('aria-label', `Play surah ${surah.number}, ${surah.name}`);
    const number = document.createElement('span');
    number.className = 'surah-number';
    const artwork = document.createElement('img');
    artwork.src = `surah-art/${String(surah.number).padStart(3, '0')}.png`;
    artwork.alt = '';
    artwork.loading = 'lazy';
    artwork.decoding = 'async';
    number.appendChild(artwork);
    const name = document.createElement('span');
    name.className = 'surah-name';
    name.textContent = surah.name;
    const arabic = document.createElement('span');
    arabic.className = 'surah-ar';
    arabic.lang = 'ar';
    arabic.dir = 'rtl';
    arabic.textContent = surah.nameAr;
    const chevron = document.createElement('span');
    chevron.className = 'surah-chevron';
    chevron.setAttribute('aria-hidden', 'true');
    chevron.textContent = '›';
    button.append(number, name, arabic, chevron);
    button.addEventListener('click', () => selectTrack(surah.number - 1, true));
    list.appendChild(button);
  }
}

async function loadCatalog() {
  try {
    const [surahResponse, reciterResponse] = await Promise.all([fetch('surahs.json'), fetch('reciters.json')]);
    if (!surahResponse.ok || !reciterResponse.ok) throw new Error('Catalogue request failed');
    const [surahData, reciterData] = await Promise.all([surahResponse.json(), reciterResponse.json()]);
    if (!Array.isArray(surahData) || surahData.length !== 114 || !Array.isArray(reciterData) || reciterData.length !== 11) throw new Error('Incomplete catalogue');
    surahs = surahData;
    reciters = reciterData;
    try {
      const saved = localStorage.getItem('carQuranReciter');
      if (reciters.some((item) => item.id === saved)) selectedReciterId = saved;
    } catch { /* Use the default reciter. */ }
    $('surahsReciter').textContent = reciters.find((item) => item.id === selectedReciterId).name;
    renderSurahs();
    renderReciters();
    await selectTrack(17, false);
  } catch {
    $('surahList').textContent = 'The catalogue could not be loaded. Refresh the page to try again.';
    $('playStatus').textContent = 'Catalogue unavailable';
    $('playButton').disabled = true;
  }
}

document.querySelectorAll('.nav-link').forEach((button) => button.addEventListener('click', () => setPage(button.dataset.page)));
document.querySelectorAll('[data-go]').forEach((button) => button.addEventListener('click', () => setPage(button.dataset.go)));
$('surahSearch').addEventListener('input', (event) => renderSurahs(event.target.value));
$('playButton').addEventListener('click', () => audio.paused ? playAudio() : audio.pause());
$('previousButton').addEventListener('click', () => selectTrack(currentIndex - 1, !audio.paused));
$('nextButton').addEventListener('click', () => selectTrack(currentIndex + 1, !audio.paused));
$('speedButton').addEventListener('click', cycleSpeed);
$('repeatButton').addEventListener('click', toggleRepeat);
$('speedSetting').addEventListener('click', cycleSpeed);
$('repeatSetting').addEventListener('click', toggleRepeat);
$('progress').addEventListener('input', (event) => {
  if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
  const seconds = Number(event.target.value) / 100 * audio.duration;
  $('currentTime').textContent = formatTime(seconds);
  event.target.style.setProperty('--pct', `${event.target.value}%`);
});
$('progress').addEventListener('change', (event) => {
  if (Number.isFinite(audio.duration) && audio.duration > 0) audio.currentTime = Number(event.target.value) / 100 * audio.duration;
});
audio.addEventListener('timeupdate', updateProgress);
audio.addEventListener('durationchange', updateProgress);
audio.addEventListener('loadedmetadata', updateProgress);
audio.addEventListener('playing', updatePlayButton);
audio.addEventListener('pause', () => {
  updatePlayButton();
  if (!audio.ended) $('playStatus').textContent = 'Paused';
});
audio.addEventListener('waiting', () => { if (!audio.paused) $('playStatus').textContent = 'Buffering recitation…'; });
audio.addEventListener('error', () => { $('playStatus').textContent = 'Could not stream · Check connection'; });
audio.addEventListener('ended', () => {
  if (currentIndex < surahs.length - 1) selectTrack(currentIndex + 1, true);
  else if (repeatAll) selectTrack(0, true);
  else { updatePlayButton(); $('playStatus').textContent = 'Finished listening'; }
});

carPhoto.addEventListener('load', fitPlayer);
window.addEventListener('resize', fitPlayer);
fitPlayer();
setPage('now');
initAppearance();
updateClock();
setInterval(updateClock, 30_000);
loadCatalog();
