// Runs on the ResumeAI site only, and passes messages between the page and the extension.
window.addEventListener('message', async (event) => {
  if (event.source !== window || event.data?.source !== 'resumeai-site') return;
  const { type } = event.data;
  try {
    if (type === 'clear') {
      await chrome.runtime.sendMessage({ type });
    } else if (type === 'request') {
      const handoff = await chrome.runtime.sendMessage({ type });
      if (handoff) {
        window.postMessage({ source: 'resumeai-extension', ...handoff }, window.location.origin);
      }
    }
  } catch {
    // The extension was updated or removed while this page was open.
  }
});
