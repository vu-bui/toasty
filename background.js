// Service worker — routes messages between popup and offscreen document.

let currentLevel = 0;
let activeWorkers = 0;
let maxWorkers = navigator.hardwareConcurrency || 4;
let creating = null;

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
    currentLevel = message.level;
    chrome.storage.local.set({ level: currentLevel });

    sendToOffscreen({ type: 'setLevel', level: currentLevel }).then(() => {
      sendResponse({ level: currentLevel, activeWorkers, maxWorkers });
    });
    return true; // async
  }

  return false;
});

// On install, initialize storage.
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    chrome.storage.local.set({ level: 0, maxWorkers });
  }
});

// On browser startup, restore heat level if it was active.
chrome.runtime.onStartup.addListener(async () => {
  const data = await chrome.storage.local.get('level');
  if (data.level && data.level > 0) {
    currentLevel = data.level;
    await sendToOffscreen({ type: 'setLevel', level: currentLevel });
  }
});
