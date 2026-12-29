// How long a submitted job and resume stay available to the site.
const MAX_AGE_MS = 30 * 60 * 1000;

chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error('Could not set up the side panel:', error));

async function readHandoff() {
  const { handoff } = await chrome.storage.session.get('handoff');
  if (!handoff) return null;
  if (Date.now() - handoff.createdAt > MAX_AGE_MS) {
    await chrome.storage.session.remove('handoff');
    return null;
  }
  return { jobDescription: handoff.jobDescription, file: handoff.file };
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
