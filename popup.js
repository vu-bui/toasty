// Popup controller — slider input, state restoration, UI updates.

const slider = document.getElementById('heat-slider');
const levelDisplay = document.getElementById('level-display');
const coresDisplay = document.getElementById('cores-display');
const percentDisplay = document.getElementById('percent-display');
const heatBar = document.getElementById('heat-bar');
const statusDot = document.getElementById('status-dot');
const statusText = document.getElementById('status-text');
const logo = document.getElementById('logo');
const powerBtn = document.getElementById('power-btn');
const statusCountdown = document.getElementById('status-countdown');
const timerToggle = document.getElementById('timer-toggle');
const timerMinutesInput = document.getElementById('timer-minutes');
const timerInputGroup = document.getElementById('timer-input-group');

let countdownInterval = null;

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

  // Power button
  powerBtn.classList.toggle('on', level > 0);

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

// On popup open: restore current state, then timer display.
chrome.runtime.sendMessage({ type: 'getStatus' }, (response) => {
  if (response) {
    slider.value = response.level;
    updateUI(response.level, response.activeWorkers, response.maxWorkers);
    refreshTimerDisplay(response.level);
  }
});

// On slider change: send new level to background.
slider.addEventListener('input', () => {
  const level = parseInt(slider.value, 10);
  chrome.runtime.sendMessage({ type: 'setLevel', level }, (response) => {
    if (response) {
      updateUI(response.level, response.activeWorkers, response.maxWorkers);
      // Refresh timer countdown after level change
      refreshTimerDisplay(response.level);
    }
  });
});

// Power button: stop heating instantly.
powerBtn.addEventListener('click', () => {
  slider.value = 0;
  chrome.runtime.sendMessage({ type: 'setLevel', level: 0 }, (response) => {
    if (response) {
      updateUI(response.level, response.activeWorkers, response.maxWorkers);
      refreshTimerDisplay(0);
    }
  });
});

// Fetch timer state and update countdown display for the given heat level.
function refreshTimerDisplay(level) {
  chrome.runtime.sendMessage({ type: 'getTimerSettings' }, (response) => {
    if (response) {
      updateTimerUI(response.timerEnabled, response.timerMinutes, response.timerEnd, level);
    }
  });
}

// ---- Timer ----

function formatCountdown(ms) {
  if (ms <= 0) return '';
  const totalSec = Math.ceil(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function startCountdownDisplay(timerEnd) {
  stopCountdownDisplay();
  if (!timerEnd) return;

  function tick() {
    const remaining = timerEnd - Date.now();
    if (remaining <= 0) {
      statusCountdown.textContent = '';
      stopCountdownDisplay();
      // Refresh status since heater was turned off
      chrome.runtime.sendMessage({ type: 'getStatus' }, (response) => {
        if (response) {
          slider.value = response.level;
          updateUI(response.level, response.activeWorkers, response.maxWorkers);
        }
      });
      return;
    }
    statusCountdown.textContent = formatCountdown(remaining);
  }

  tick();
  countdownInterval = setInterval(tick, 1000);
}

function stopCountdownDisplay() {
  if (countdownInterval) {
    clearInterval(countdownInterval);
    countdownInterval = null;
  }
  statusCountdown.textContent = '';
}

function updateTimerUI(timerEnabled, timerMinutes, timerEnd, level) {
  timerToggle.checked = timerEnabled;
  timerMinutesInput.value = timerMinutes;
  timerInputGroup.classList.toggle('disabled', !timerEnabled);

  if (timerEnabled && timerEnd && level > 0) {
    startCountdownDisplay(timerEnd);
  } else {
    stopCountdownDisplay();
  }
}

function sendTimerSettings() {
  const enabled = timerToggle.checked;
  const raw = parseInt(timerMinutesInput.value, 10);
  const minutes = Math.max(1, Math.min(480, isNaN(raw) ? 30 : raw));
  timerMinutesInput.value = minutes;
  chrome.runtime.sendMessage(
    { type: 'setTimerSettings', timerEnabled: enabled, timerMinutes: minutes },
    (response) => {
      if (response) {
        const level = parseInt(slider.value, 10);
        updateTimerUI(response.timerEnabled, response.timerMinutes, response.timerEnd, level);
      }
    }
  );
}

timerToggle.addEventListener('change', sendTimerSettings);
timerMinutesInput.addEventListener('change', sendTimerSettings);
