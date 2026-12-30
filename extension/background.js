// How long a submitted job and resume stay available to the site.
const MAX_AGE_MS = 30 * 60 * 1000;

// Version 1.0 let Chrome open the panel itself, which does not give access to the page's selected text.
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: false })
  .catch((error) => console.error('Could not set up the side panel:', error));

chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel
    .open({ windowId: tab.windowId })
    .catch((error) => console.error('Could not open the side panel:', error));
});

async function readHandoff() {
  const { handoff } = await chrome.storage.session.get('handoff');
  if (!handoff) return null;
  if (Date.now() - handoff.createdAt > MAX_AGE_MS) {
    await chrome.storage.session.remove('handoff');
    return null;
  }
  return { jobDescription: handoff.jobDescription, jobUrl: handoff.jobUrl, file: handoff.file };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'request') {
    readHandoff().then(sendResponse, () => sendResponse(null));
    return true;
  }
  if (message?.type === 'clear') {
    chrome.storage.session.remove('handoff');
  }
});
