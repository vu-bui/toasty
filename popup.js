// Popup controller — slider input, state restoration, UI updates.

const slider = document.getElementById('heat-slider');
const levelDisplay = document.getElementById('level-display');
const coresDisplay = document.getElementById('cores-display');
const percentDisplay = document.getElementById('percent-display');
const heatBar = document.getElementById('heat-bar');
const statusDot = document.getElementById('status-dot');
const statusText = document.getElementById('status-text');
const logo = document.getElementById('logo');

function heatColor(level) {
  // Interpolate hue: 210 (blue) at level 0 -> 0 (red) at level 10
  const hue = 210 - level * 21;
  return `hsl(${hue}, 80%, 55%)`;
}

function updateUI(level, activeCores, maxCores) {
  const pct = Math.round((level / 10) * 100);

  levelDisplay.textContent = level;
  coresDisplay.textContent = `${activeCores} / ${maxCores}`;
  percentDisplay.textContent = `${pct}%`;

  // Heat bar
  heatBar.style.width = `${pct}%`;
  const color = heatColor(level);
  heatBar.style.backgroundColor = color;

  if (level > 0) {
    heatBar.classList.add('glowing');
    heatBar.style.setProperty('--heat-glow-color', color.replace('55%', '45%'));
  } else {
    heatBar.classList.remove('glowing');
  }

  // Logo glow
  logo.classList.toggle('active', level > 0);

  // Status
  statusDot.className = 'status-dot';
  if (level === 0) {
    statusDot.classList.add('idle');
    statusText.textContent = 'Idle';
    statusText.style.color = '#555';
  } else if (level === 10) {
    statusDot.classList.add('max');
    statusText.textContent = 'Max heat';
    statusText.style.color = '#ef4444';
  } else {
    statusDot.classList.add('active');
    statusText.textContent = 'Heating';
    statusText.style.color = color;
  }
}

// On popup open: restore current state from background.
chrome.runtime.sendMessage({ type: 'getStatus' }, (response) => {
  if (response) {
    slider.value = response.level;
    updateUI(response.level, response.activeWorkers, response.maxWorkers);
  }
});

// On slider change: send new level to background.
slider.addEventListener('input', () => {
  const level = parseInt(slider.value, 10);
  chrome.runtime.sendMessage({ type: 'setLevel', level }, (response) => {
    if (response) {
      updateUI(response.level, response.activeWorkers, response.maxWorkers);
    }
  });
});
