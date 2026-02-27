// Worker pool manager for Web Workers hosted in offscreen.html.

const workers = [];
const maxWorkers = navigator.hardwareConcurrency || 4;
let currentLevel = 0;

function targetWorkerCount(level) {
  return Math.round((level / 10) * maxWorkers);
}

function reconcile(level) {
  currentLevel = Math.max(0, Math.min(10, level));
  const target = targetWorkerCount(currentLevel);

  // Spawn additional workers if needed
  while (workers.length < target) {
    const w = new Worker('worker.js');
    workers.push(w);
  }

  // Terminate excess workers — all at once, instant kill
  if (workers.length > target) {
    const excess = workers.splice(target);
    for (const w of excess) {
      w.terminate();
    }
  }
}

// Listen for commands from background.js
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.target !== 'offscreen') return false;

  if (message.type === 'setLevel') {
    reconcile(message.level);
    sendResponse({
      level: currentLevel,
      activeWorkers: workers.length,
      maxWorkers: maxWorkers,
    });
    return false;
  }

  if (message.type === 'getStatus') {
    sendResponse({
      level: currentLevel,
      activeWorkers: workers.length,
      maxWorkers: maxWorkers,
    });
    return false;
  }

  return false;
});
