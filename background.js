// Service worker — routes messages between popup and offscreen document.

const TIMER_ALARM = 'auto-off-timer';

let currentLevel = 0;
let activeWorkers = 0;
let maxWorkers = navigator.hardwareConcurrency || 4;
let creating = null;
let timerEnabled = true;
let timerMinutes = 30;

// Restore timer settings from storage on service worker wake.
chrome.storage.local.get(['timerEnabled', 'timerMinutes'], (data) => {
  if (data.timerEnabled !== undefined) timerEnabled = data.timerEnabled;
  if (data.timerMinutes !== undefined) timerMinutes = data.timerMinutes;
});

async function ensureOffscreenDocument() {
  const offscreenUrl = chrome.runtime.getURL('offscreen.html');
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
    documentUrls: [offscreenUrl],
  });
  if (contexts.length > 0) return;

  if (creating) {
    await creating;
  } else {
    creating = chrome.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: [chrome.offscreen.Reason.WORKERS],
      justification: 'Host Web Workers that burn CPU for heat generation',
    });
    await creating;
    creating = null;
  }
}

// Forward a command to the offscreen document and return the response.
async function sendToOffscreen(message) {
  await ensureOffscreenDocument();
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      { ...message, target: 'offscreen' },
      (response) => {
        if (response) {
          activeWorkers = response.activeWorkers;
          maxWorkers = response.maxWorkers;
          currentLevel = response.level ?? currentLevel;
        }
        resolve(response);
      }
    );
  });
}

// Start or restart the auto-off timer alarm.
function startTimer() {
  if (!timerEnabled || timerMinutes <= 0) return;
  chrome.alarms.create(TIMER_ALARM, { delayInMinutes: timerMinutes });
}

function clearTimer() {
  chrome.alarms.clear(TIMER_ALARM);
}

// Return when the alarm is due (ms since epoch), or null.
async function getTimerEnd() {
  const alarm = await chrome.alarms.get(TIMER_ALARM);
  return alarm ? alarm.scheduledTime : null;
}

// When the timer fires, shut off the heater.
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== TIMER_ALARM) return;
  currentLevel = 0;
  chrome.storage.local.set({ level: 0 });
  await sendToOffscreen({ type: 'setLevel', level: 0 });
});

// Handle messages from popup (and status reports from offscreen).
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Ignore messages meant for offscreen
  if (message.target === 'offscreen') return false;

  if (message.type === 'getStatus') {
    if (currentLevel > 0) {
      sendToOffscreen({ type: 'getStatus' }).then(() => {
        sendResponse({
          level: currentLevel,
          activeWorkers,
          maxWorkers,
        });
      });
      return true; // async
    }

    sendResponse({ level: currentLevel, activeWorkers, maxWorkers });
    return false;
  }

  if (message.type === 'setLevel') {
    const wasOff = currentLevel === 0;
    currentLevel = message.level;
    chrome.storage.local.set({ level: currentLevel });

    // Start timer only on 0→N transition; clear on N→0.
    if (currentLevel > 0 && wasOff) {
      startTimer();
    } else if (currentLevel === 0) {
      clearTimer();
    }

    sendToOffscreen({ type: 'setLevel', level: currentLevel }).then(() => {
      sendResponse({ level: currentLevel, activeWorkers, maxWorkers });
    });
    return true; // async
  }

  if (message.type === 'getTimerSettings') {
    getTimerEnd().then((end) => {
      sendResponse({ timerEnabled, timerMinutes, timerEnd: end });
    });
    return true;
  }

  if (message.type === 'setTimerSettings') {
    const wasEnabled = timerEnabled;
    timerEnabled = message.timerEnabled;
    timerMinutes = message.timerMinutes;
    chrome.storage.local.set({ timerEnabled, timerMinutes });

    // Only react to the toggle changing, not duration edits.
    // Duration changes take effect on the next heating session.
    if (currentLevel > 0 && timerEnabled && !wasEnabled) {
      startTimer();
    } else if (!timerEnabled && wasEnabled) {
      clearTimer();
    }

    getTimerEnd().then((end) => {
      sendResponse({ timerEnabled, timerMinutes, timerEnd: end });
    });
    return true;
  }

  return false;
});

// On install, initialize storage.
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    chrome.storage.local.set({ level: 0, maxWorkers, timerEnabled: true, timerMinutes: 30 });
  }
});

// On browser startup, restore heat level and timer settings.
chrome.runtime.onStartup.addListener(async () => {
  const data = await chrome.storage.local.get(['level', 'timerEnabled', 'timerMinutes']);
  if (data.timerEnabled !== undefined) timerEnabled = data.timerEnabled;
  if (data.timerMinutes !== undefined) timerMinutes = data.timerMinutes;

  if (data.level && data.level > 0) {
    currentLevel = data.level;
    await sendToOffscreen({ type: 'setLevel', level: currentLevel });
    if (timerEnabled) startTimer();
  }
});
