let allSongs = [];
let filteredSongs = [];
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

const currentTimeDisplay = document.getElementById('currentTime');
const durationDisplay = document.getElementById('duration');

const playIcon = document.getElementById('playIcon');
const pauseIcon = document.getElementById('pauseIcon');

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
    viewAllBtn.style.display = allSongs.length > PREVIEW_LIMIT ? 'inline-block' : 'none';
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
  container.innerHTML = '';  // Clear the container

  if (songs.length === 0) {
    container.textContent = 'No songs found.';
    return;
  }

  filteredSongs = songs;  // Store filtered songs here

  songs.forEach((song, index) => {
    const songDiv = document.createElement('div');
    songDiv.className = 'song';

    const title = document.createElement('h3');
    title.textContent = song.title;
    songDiv.appendChild(title);

    const artist = document.createElement('p');
    artist.textContent = song.artist;
    songDiv.appendChild(artist);

    const img = document.createElement('img');
    img.src = 'http://localhost:8080/images/default-image.jpg';  // Default cover image
    img.alt = 'Default cover';
    songDiv.appendChild(img);

    // Play/Pause button (Main screen)
    const playPauseBtn = document.createElement('button');
    playPauseBtn.className = 'playPauseBtn';
    playPauseBtn.textContent = 'Play';
    playPauseBtn.addEventListener('click', () => {
      handlePlayPause(index, playPauseBtn);  // Pass the index of the filtered songs
    });
    songDiv.appendChild(playPauseBtn);

    container.appendChild(songDiv);
  });
}


// Function to filter songs based on the search input
// Function to filter songs based on the search input
function filterSongs(query) {
  if (!query) return getSongsToShow(); // If no query, return all songs
  return allSongs.filter(song => {
    return song.title.toLowerCase().includes(query.toLowerCase()) || 
           song.artist.toLowerCase().includes(query.toLowerCase());
  });
}

// Search input listener
searchInput.addEventListener('input', () => {
  const query = searchInput.value.trim();
  filteredSongs = filterSongs(query); // Store filtered songs
  showingAll = true;
  renderSongs(filteredSongs); // Pass the filtered songs to render
  viewAllBtn.style.display = 'none';  // Hide "View All" after search
});

// Handle play/pause functionality
function handlePlayPause(index, btn) {
  // Get the song from filteredSongs using the provided index
  const song = filteredSongs[index];

  // If clicking on already playing song, toggle play/pause
  if (currentIndex === index) {
    if (miniAudio.paused) {
      miniAudio.play();
      togglePlayPauseIcon(true);
      btn.textContent = 'Pause';
    } else {
      miniAudio.pause();
      togglePlayPauseIcon(false);
      btn.textContent = 'Play';
    }
  } else {
    // Start new song
    currentIndex = index;  // Store the index of the filtered song
    loadSong(song);  // Load the song using the filtered song (not allSongs)
    miniAudio.play();
    showMiniPlayer();
    togglePlayPauseIcon(true);
    btn.textContent = 'Pause';
    resetOtherPlayButtons(currentIndex);  // Reset other buttons to 'Play'
  }
}



// Load song data into the mini player
function loadSong(song) {
  miniCover.src = 'http://localhost:8080/images/default-image.jpg';  // Default cover image
  miniTitle.textContent = song.title;
  miniArtist.textContent = song.artist;
  miniAudio.src = `http://localhost:8080${song.fileUrl}`;
  progressBar.value = 0;

  miniAudio.addEventListener('loadedmetadata', () => {
    const minutes = Math.floor(miniAudio.duration / 60);
    const seconds = Math.floor(miniAudio.duration % 60);
    durationDisplay.textContent = `${minutes}:${seconds < 10 ? '0' + seconds : seconds}`;
  });
}



// Reset play/pause buttons for other songs
function resetOtherPlayButtons(activeIndex) {
  const songDivs = container.querySelectorAll('.song');
  songDivs.forEach((div, i) => {
    const btn = div.querySelector('.playPauseBtn');
    if (i !== activeIndex) {
      btn.textContent = 'Play';
    }
  });
}

// Show the mini player
function showMiniPlayer() {
  miniPlayer.classList.remove('hidden');
}

// Toggle play/pause icon in mini player
function togglePlayPauseIcon(isPlaying) {
  if (isPlaying) {
    playIcon.style.display = 'none';
    pauseIcon.style.display = 'inline';
  } else {
    playIcon.style.display = 'inline';
    pauseIcon.style.display = 'none';
  }
}

// Update progress bar and current time
function updateProgress() {
  if (!miniAudio.duration) return;
  const percent = (miniAudio.currentTime / miniAudio.duration) * 100;
  progressBar.value = percent;

  const minutes = Math.floor(miniAudio.currentTime / 60);
  const seconds = Math.floor(miniAudio.currentTime % 60);
  currentTimeDisplay.textContent = `${minutes}:${seconds < 10 ? '0' + seconds : seconds}`;
}

// Seek audio to a specific time
function seekAudio() {
  if (!miniAudio.duration) return;
  const seekTime = (progressBar.value / 100) * miniAudio.duration;
  miniAudio.currentTime = seekTime;
}

// Shuffle songs
function createShuffledOrder() {
  shuffledOrder = [];
  for (let i = 0; i < allSongs.length; i++) shuffledOrder.push(i);
  for (let i = shuffledOrder.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffledOrder[i], shuffledOrder[j]] = [shuffledOrder[j], shuffledOrder[i]];
  }
}

// Handle song end (next song or repeat)
function handleSongEnd() {
  if (isRepeat) {
    miniAudio.currentTime = 0;
    miniAudio.play();
  } else {
    playNextSong();
  }
}

// Play next song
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
  togglePlayPauseIcon(true);
}

// Set up event listeners
function setupListeners() {
  viewAllBtn.addEventListener('click', () => {
    showingAll = true;
    renderSongs(allSongs);
    viewAllBtn.style.display = 'none';
  });

  // Search input event listener
searchInput.addEventListener('input', () => {
  const query = searchInput.value.trim();
  filteredSongs = filterSongs(query); // Store filtered songs
  showingAll = true;
  renderSongs(filteredSongs); // Pass the filtered songs to render
  viewAllBtn.style.display = 'none';  // Hide "View All" after search
});


  shuffleBtn.addEventListener('click', () => {
    isShuffle = !isShuffle;
    shuffleBtn.classList.toggle('active', isShuffle);
    if (isShuffle) createShuffledOrder();
  });

  repeatBtn.addEventListener('click', () => {
    isRepeat = !isRepeat;
    repeatBtn.classList.toggle('active', isRepeat);
  });

  const playPauseBtnMini = document.getElementById('playPauseBtn');
  playPauseBtnMini.addEventListener('click', () => {
    if (miniAudio.paused) {
      miniAudio.play();
      togglePlayPauseIcon(true);
    } else {
      miniAudio.pause();
      togglePlayPauseIcon(false);
    }
  });

  const closeBtn = document.getElementById('closeBtn');
  closeBtn.addEventListener('click', closeMiniPlayer);

  miniAudio.addEventListener('ended', handleSongEnd);
  miniAudio.addEventListener('timeupdate', updateProgress);  // For updating progress bar and current time

  progressBar.addEventListener('input', seekAudio);  // For seeking through the audio
}

// Close mini player
function closeMiniPlayer() {
  miniAudio.pause();
  miniAudio.currentTime = 0;
  miniPlayer.classList.add('hidden');
  resetOtherPlayButtons(currentIndex);
  togglePlayPauseIcon(false);
}

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
  setupListeners();
  fetchSongs();  // Fetch songs and render them on page load
});
