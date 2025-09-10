let allSongs = [];
let showingAll = false;
const PREVIEW_LIMIT = 5;

const container = document.getElementById('songs');
const searchInput = document.getElementById('searchInput');
const viewAllBtn = document.getElementById('viewAllBtn');

const miniPlayer = document.getElementById('miniPlayer');
const miniCover = document.getElementById('miniCover');
const miniTitle = document.getElementById('miniTitle');
const miniArtist = document.getElementById('miniArtist');
const miniAudio = document.getElementById('miniAudio');
const progressBar = document.getElementById('progressBar');
const shuffleBtn = document.getElementById('shuffleBtn');
const repeatBtn = document.getElementById('repeatBtn');

let isShuffle = false;
let isRepeat = false;
let currentIndex = null;
let shuffledOrder = [];

async function fetchSongs() {
  try {
    const res = await fetch('http://localhost:8080/api/songs');
    if (!res.ok) throw new Error('Failed to fetch songs');
    allSongs = await res.json();
    showingAll = false;
    renderSongs(getSongsToShow());
  } catch (err) {
    container.textContent = 'Error loading songs: ' + err.message;
    console.error(err);
  }
}

function getSongsToShow() {
  if (showingAll) return allSongs;
  return allSongs.slice(0, PREVIEW_LIMIT);
}

function renderSongs(songs) {
  container.innerHTML = '';

  if (songs.length === 0) {
    container.textContent = 'No songs found.';
    return;
  }

  songs.forEach((song, index) => {
    const songDiv = document.createElement('div');
    songDiv.className = 'song';

    const title = document.createElement('h3');
    title.textContent = song.title;
    songDiv.appendChild(title);

    const artist = document.createElement('p');
    artist.textContent = song.artist;
    songDiv.appendChild(artist);

    if (song.coverUrl.endsWith('.mp4')) {
      const video = document.createElement('video');
      video.src = `http://localhost:8080${song.coverUrl}`;
      video.autoplay = true;
      video.loop = true;
      video.muted = true;
      video.width = 200;
      video.height = 200;
      video.style.borderRadius = '8px';
      songDiv.appendChild(video);
    } else {
      const img = document.createElement('img');
      img.src = `http://localhost:8080${song.coverUrl}`;
      img.alt = `${song.title} cover`;
      songDiv.appendChild(img);
    }

    // Play/Pause SVG Button
    const playPauseBtn = document.createElement('button');
    playPauseBtn.className = 'playPauseBtn';
    playPauseBtn.setAttribute('aria-label', 'Play/Pause');

    playPauseBtn.innerHTML = `
      <svg class="playIcon" xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="#00d4ff">
        <path d="M8 5v14l11-7z"/>
      </svg>
      <svg class="pauseIcon hidden" xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="#00d4ff">
        <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
      </svg>
    `;

    playPauseBtn.addEventListener('click', () => {
      handlePlayPause(index);
    });

    songDiv.appendChild(playPauseBtn);
    container.appendChild(songDiv);
  });
}

function filterSongs(query) {
  if (!query) return allSongs;
  const regex = new RegExp(query, 'i');
  return allSongs.filter(song => regex.test(song.title) || regex.test(song.artist));
}

function setupListeners() {
  viewAllBtn.addEventListener('click', () => {
    showingAll = true;
    renderSongs(filterSongs(searchInput.value));
    viewAllBtn.style.display = 'none';
  });

  searchInput.addEventListener('input', () => {
    const query = searchInput.value.trim();
    showingAll = true;
    renderSongs(filterSongs(query));
    viewAllBtn.style.display = 'none';
  });

  miniAudio.addEventListener('timeupdate', updateProgress);
  progressBar.addEventListener('input', seekAudio);

  shuffleBtn.addEventListener('click', () => {
    isShuffle = !isShuffle;
    shuffleBtn.classList.toggle('active', isShuffle);
    if (isShuffle) {
      createShuffledOrder();
    }
  });

  repeatBtn.addEventListener('click', () => {
    isRepeat = !isRepeat;
    repeatBtn.classList.toggle('active', isRepeat);
  });

  miniAudio.addEventListener('ended', handleSongEnd);
}

function handlePlayPause(index) {
  if (currentIndex === index) {
    if (miniAudio.paused) {
      miniAudio.play();
      updatePlayPauseBtn(index, true);
    } else {
      miniAudio.pause();
      updatePlayPauseBtn(index, false);
    }
  } else {
    currentIndex = index;
    loadSong(allSongs[index]);
    miniAudio.play();
    showMiniPlayer();
    updatePlayPauseBtn(index, true);
    resetOtherPlayButtons(index);
  }
}

function loadSong(song) {
  miniCover.src = `http://localhost:8080${song.coverUrl}`;
  miniTitle.textContent = song.title;
  miniArtist.textContent = song.artist;
  miniAudio.src = `http://localhost:8080${song.fileUrl}`;
  progressBar.value = 0;
}

function showMiniPlayer() {
  miniPlayer.classList.remove('hidden');
}

function updatePlayPauseBtn(index, isPlaying) {
  const songDivs = container.querySelectorAll('.song');
  songDivs.forEach((div, i) => {
    const btn = div.querySelector('.playPauseBtn');
    if (!btn) return;

    const playIcon = btn.querySelector('.playIcon');
    const pauseIcon = btn.querySelector('.pauseIcon');

    if (i === index) {
      if (isPlaying) {
        playIcon.classList.add('hidden');
        pauseIcon.classList.remove('hidden');
      } else {
        playIcon.classList.remove('hidden');
        pauseIcon.classList.add('hidden');
      }
    }
  });
}

function resetOtherPlayButtons(activeIndex) {
  const songDivs = container.querySelectorAll('.song');
  songDivs.forEach((div, i) => {
    if (i !== activeIndex) {
      const btn = div.querySelector('.playPauseBtn');
      if (!btn) return;

      const playIcon = btn.querySelector('.playIcon');
      const pauseIcon = btn.querySelector('.pauseIcon');

      playIcon.classList.remove('hidden');
      pauseIcon.classList.add('hidden');
    }
  });
}

function updateProgress() {
  if (!miniAudio.duration) return;
  const percent = (miniAudio.currentTime / miniAudio.duration) * 100;
  progressBar.value = percent;
}

function seekAudio() {
  if (!miniAudio.duration) return;
  const seekTime = (progressBar.value / 100) * miniAudio.duration;
  miniAudio.currentTime = seekTime;
}

function createShuffledOrder() {
  shuffledOrder = [];
  for (let i = 0; i < allSongs.length; i++) shuffledOrder.push(i);
  for (let i = shuffledOrder.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffledOrder[i], shuffledOrder[j]] = [shuffledOrder[j], shuffledOrder[i]];
  }
}

function handleSongEnd() {
  if (isRepeat) {
    miniAudio.currentTime = 0;
    miniAudio.play();
  } else {
    playNextSong();
  }
}

function playNextSong() {
  if (isShuffle) {
    const currentShuffleIndex = shuffledOrder.indexOf(currentIndex);
    let nextIndex = currentShuffleIndex + 1;
    if (nextIndex >= shuffledOrder.length) nextIndex = 0;
    currentIndex = shuffledOrder[nextIndex];
  } else {
    currentIndex++;
    if (currentIndex >= allSongs.length) currentIndex = 0;
  }
  loadSong(allSongs[currentIndex]);
  miniAudio.play();
  resetOtherPlayButtons(currentIndex);
  updatePlayPauseBtn(currentIndex, true);
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  setupListeners();
  fetchSongs();
});
