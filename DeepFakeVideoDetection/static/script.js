// ── Element references ──
const videoInput       = document.getElementById('videoInput');
const videoPlayer      = document.getElementById('videoPlayer');
const emptyState       = document.getElementById('emptyState');
const fileInfo         = document.getElementById('fileInfo');
const videoSpinner     = document.getElementById('videoSpinner');
const topbarStatus     = document.getElementById('topbarStatus');

// Sidebar stats
const statusDot           = document.getElementById('statusDot');
const statusText          = document.getElementById('statusText');
const brandBadge          = document.querySelector('.brand-badge');
const statResult          = document.getElementById('statResult');
const statResultTag       = document.getElementById('statResultTag');
const statCardResult      = document.getElementById('statCardResult');
const statConfidence      = document.getElementById('statConfidence');
const statConfidenceBar   = document.getElementById('statConfidenceBar');
const statFramesScanned   = document.getElementById('statFramesScanned');
const statFramesAnalyzed  = document.getElementById('statFramesAnalyzed');
const statAnalyzedNote    = document.getElementById('statAnalyzedNote');
const statDots            = document.getElementById('statDots');

// ── Drag-and-drop on upload zone ──
const dropZone = document.getElementById('dropZone');

dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('drag-over');
});

dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('drag-over');
});

dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('video/')) {
    videoInput.files = e.dataTransfer.files;
    handleFilePreview(file);
  }
});

// ── Preview video on file select ──
function previewVideo(event) {
  const file = videoInput.files[0];
  if (file) handleFilePreview(file);
}

function handleFilePreview(file) {
  const url = URL.createObjectURL(file);
  videoPlayer.src = url;
  videoPlayer.style.display = 'block';
  emptyState.style.display = 'none';

  const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
  fileInfo.textContent = `📎 ${file.name}  ·  ${sizeMB} MB`;
  fileInfo.classList.add('visible');

  // collapse icon and hint once file chosen
  const icon = document.querySelector('.upload-icon');
  const hint = document.querySelector('.upload-hint');
  if (icon) icon.classList.add('hidden');
  if (hint) hint.classList.add('hidden');

  setTopbarStatus(`File loaded: ${file.name}`);
}

// ── Submit video for detection ──
function submitVideo() {
  const file = videoInput.files[0];
  if (!file) {
    alert('Please upload a video file first.');
    return;
  }

  setAnalyzingState();

  const formData = new FormData();
  formData.append('video', file);

  fetch('/predict', {
    method: 'POST',
    body: formData,
  })
    .then((res) => res.json())
    .then((data) => {
      setResultState(data);
    })
    .catch((err) => {
      console.error('Detection error:', err);
      setErrorState();
    });
}

// ── State: Analyzing ──
function setAnalyzingState() {
  videoSpinner.style.display = 'flex';

  brandBadge.classList.add('analyzing');
  statusText.textContent = 'ANALYZING';

  const icon = document.querySelector('.upload-icon');
  const hint = document.querySelector('.upload-hint');
  if (icon) icon.classList.add('hidden');
  if (hint) hint.classList.add('hidden');

  setTopbarStatus('AI model analyzing video frames…');

  statResult.className = 'stat-value idle';
  statResult.textContent = '— —';
  statResultTag.className = 'stat-tag';
  statResultTag.textContent = 'PROCESSING…';
  statCardResult.className = 'stat-card';

  statConfidence.textContent = '0.00';
  statConfidence.className = 'stat-value idle mono';
  statConfidenceBar.style.width = '0%';
  statConfidenceBar.className = 'stat-bar';

  statFramesScanned.textContent = '…';
  statFramesScanned.className = 'stat-value idle mono';

  statFramesAnalyzed.textContent = '…';
  statFramesAnalyzed.className = 'stat-value idle mono';

  resetDots();
}

// ── State: Result received ──
function setResultState(data) {
  videoSpinner.style.display = 'none';

  const isFake         = data.result === 'FAKE';
  const confidencePct  = Math.round(data.confidence * 100);
  const framesScanned  = data.frames_scanned  ?? 0;
  const framesAnalyzed = data.frames_analyzed ?? Math.min(20, framesScanned);
  const cls            = isFake ? 'fake' : 'real';

  brandBadge.classList.remove('analyzing');
  statusText.textContent = 'LIVE';

  statResult.textContent = data.result;
  statResult.className = `stat-value ${cls}`;
  statResultTag.textContent = isFake ? 'DEEPFAKE DETECTED' : 'AUTHENTIC';
  statResultTag.className = `stat-tag ${cls}`;
  statCardResult.className = `stat-card result-${cls}`;

  statConfidence.textContent = data.confidence.toFixed(2);
  statConfidence.className = `stat-value mono ${cls}`;
  statConfidenceBar.className = `stat-bar ${cls}`;
  setTimeout(() => { statConfidenceBar.style.width = `${confidencePct}%`; }, 80);

  animateCount(statFramesScanned, 0, framesScanned, 800);
  statFramesScanned.className = 'stat-value mono';

  animateCount(statFramesAnalyzed, 0, framesAnalyzed, 600);
  statFramesAnalyzed.className = 'stat-value mono';
  statAnalyzedNote.textContent = `of max 20 · ${framesScanned} total`;

  fillDots(framesAnalyzed, 20);

  setTopbarStatus(`Detection complete — ${data.result} · ${confidencePct}% confidence · ${framesAnalyzed} frames analyzed`);
}

// ── State: Error ──
function setErrorState() {
  videoSpinner.style.display = 'none';
  brandBadge.classList.remove('analyzing');
  statusText.textContent = 'ERROR';
  setTopbarStatus('Error — could not process the video. Please try again.');
}

// ── Helpers ──

function setTopbarStatus(msg) {
  if (topbarStatus) topbarStatus.textContent = msg;
}

// animate a number counting up
function animateCount(el, from, to, duration) {
  const start = performance.now();
  function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    el.textContent = Math.round(from + (to - from) * easeOut(progress));
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

// fill dot row: framesAnalyzed out of maxFrames (5 dots shown)
function fillDots(analyzed, max) {
  const dots = statDots.querySelectorAll('.dot');
  const threshold = dots.length;
  const filledCount = Math.round((analyzed / max) * threshold);
  dots.forEach((dot, i) => {
    dot.classList.toggle('active', i < filledCount);
  });
}

function resetDots() {
  statDots.querySelectorAll('.dot').forEach(d => d.classList.remove('active'));
}