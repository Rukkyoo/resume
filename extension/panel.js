// The site address is set once, in manifest.json.
const SITE_URL = chrome.runtime.getManifest().content_scripts[0].matches[0].replace(/\/\*$/, '');
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_JOB_LENGTH = 30_000;

const byId = (id) => document.getElementById(id);
const jobInput = byId('job');
const linkInput = byId('link');
const resumeInput = byId('resume');
const rememberInput = byId('remember');
const submitButton = byId('submit');
const statusText = byId('status');

// The chosen file as { name, dataUrl }, or null.
let resume = null;

function showStatus(message, isError = false) {
  statusText.textContent = message;
  statusText.classList.toggle('error', isError);
}

function isWebAddress(value) {
  return /^https?:\/\//i.test(value) && URL.canParse(value);
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

// Chrome only reveals a tab's address after the user clicks the extension's icon on it.
function getJobLink(tab) {
  const url = tab?.url ?? '';
  return isWebAddress(url) && !url.startsWith(`${SITE_URL}/`) ? url : '';
}

// Keeps unfinished text if the panel closes; Chrome forgets it when the browser closes.
function saveDraft() {
  return chrome.storage.session.set({ draft: { job: jobInput.value, link: linkInput.value } });
}

function showResume(chosen) {
  resume = chosen;
  resumeInput.value = '';
  resumeInput.hidden = !!chosen;
  byId('chosen').hidden = !chosen;
  byId('chosen-name').textContent = chosen?.name ?? '';
}

async function storeResume() {
  if (rememberInput.checked && resume) await chrome.storage.local.set({ resume });
  else await chrome.storage.local.remove('resume');
}

async function restore() {
  const [{ draft }, { resume: remembered }] = await Promise.all([
    chrome.storage.session.get('draft'),
    chrome.storage.local.get('resume'),
  ]);
  if (draft && !jobInput.value) {
    jobInput.value = draft.job;
    linkInput.value = draft.link;
  }
  if (remembered && !resume) {
    rememberInput.checked = true;
    showResume(remembered);
  }
}

byId('use-selection').addEventListener('click', async () => {
  try {
    const tab = await getCurrentTab();
    const frames = await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      func: () => String(window.getSelection() ?? ''),
    });
    const text = frames
      .map((frame) => (frame.result ?? '').trim())
      .reduce((longest, next) => (next.length > longest.length ? next : longest), '');
    if (!text) {
      showStatus('Select the job description on the page first.', true);
      return;
    }
    jobInput.value = text.slice(0, MAX_JOB_LENGTH);
    linkInput.value = getJobLink(tab);
    await saveDraft();
    showStatus(text.length > MAX_JOB_LENGTH ? 'The text was too long, so the end was cut off.' : 'Text added.');
  } catch (error) {
    console.warn('Could not read the selection:', error);
    showStatus('Click the ResumeAI icon in the toolbar while on this page, then try again. Some pages only allow pasting.', true);
  }
});

jobInput.addEventListener('paste', async () => {
  if (linkInput.value) return;
  linkInput.value = getJobLink(await getCurrentTab());
  await saveDraft();
});

jobInput.addEventListener('input', saveDraft);
linkInput.addEventListener('input', saveDraft);

resumeInput.addEventListener('change', async () => {
  const file = resumeInput.files[0];
  if (!file) return;
  let problem = '';
  if (!/\.(pdf|docx|txt)$/i.test(file.name)) problem = 'Please choose a PDF, DOCX or TXT file.';
  else if (file.size > MAX_FILE_BYTES) problem = 'This file is larger than the 5 MB limit.';
  if (problem) {
    resumeInput.value = '';
    showStatus(problem, true);
    return;
  }

  submitButton.disabled = true;
  showStatus('');
  try {
    showResume({ name: file.name, dataUrl: await readAsDataUrl(file) });
    if (rememberInput.checked) await storeResume();
  } catch (error) {
    console.error('Could not read or store the resume:', error);
    showStatus(resume ? 'Your résumé could not be remembered.' : 'This file could not be read.', true);
  } finally {
    submitButton.disabled = false;
  }
});

rememberInput.addEventListener('change', async () => {
  try {
    await storeResume();
  } catch (error) {
    console.error('Could not store the resume:', error);
    rememberInput.checked = false;
    showStatus('Your résumé could not be remembered.', true);
  }
});

byId('remove').addEventListener('click', async () => {
  showResume(null);
  rememberInput.checked = false;
  await storeResume();
  resumeInput.focus();
});

byId('form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const jobDescription = jobInput.value.trim();
  const jobUrl = linkInput.value.trim();
  if (!jobDescription) {
    showStatus('Please add the job description.', true);
    return;
  }
  if (jobUrl && !isWebAddress(jobUrl)) {
    showStatus('The job link must start with http:// or https://', true);
    return;
  }

  submitButton.disabled = true;
  showStatus('');
  try {
    await chrome.storage.session.set({
      handoff: { jobDescription, jobUrl, file: resume, createdAt: Date.now() },
    });
    const tab = await getCurrentTab();
    await chrome.tabs.create({
      url: `${SITE_URL}/tailor`,
      index: tab ? tab.index + 1 : undefined,
    });
    // The resume stays chosen, ready for the next job.
    jobInput.value = '';
    linkInput.value = '';
    await saveDraft();
    showStatus('Opened in a new tab.');
  } catch (error) {
    console.error('Could not send to ResumeAI:', error);
    showStatus('Something went wrong. Please try again.', true);
  } finally {
    submitButton.disabled = false;
  }
});

restore();
