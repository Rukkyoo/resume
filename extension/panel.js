// The site address is set once, in manifest.json.
const SITE_URL = chrome.runtime.getManifest().content_scripts[0].matches[0].replace(/\/\*$/, '');
const MAX_FILE_BYTES = 5 * 1024 * 1024;

const form = document.getElementById('form');
const jobInput = document.getElementById('job');
const resumeInput = document.getElementById('resume');
const submitButton = document.getElementById('submit');
const statusText = document.getElementById('status');

function showStatus(message, isError = false) {
  statusText.textContent = message;
  statusText.classList.toggle('error', isError);
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function findProblem(jobDescription, file) {
  if (!jobDescription) return 'Please paste the job description.';
  if (file && !/\.(pdf|docx|txt)$/i.test(file.name)) return 'Please choose a PDF, DOCX or TXT file.';
  if (file && file.size > MAX_FILE_BYTES) return 'This file is larger than the 5 MB limit.';
  return '';
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const jobDescription = jobInput.value.trim();
  const file = resumeInput.files[0];
  const problem = findProblem(jobDescription, file);
  if (problem) {
    showStatus(problem, true);
    return;
  }

  submitButton.disabled = true;
  showStatus('');
  try {
    await chrome.storage.session.set({
      handoff: {
        jobDescription,
        file: file ? { name: file.name, dataUrl: await readAsDataUrl(file) } : null,
        createdAt: Date.now(),
      },
    });
    const [currentTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    await chrome.tabs.create({
      url: `${SITE_URL}/tailor`,
      index: currentTab ? currentTab.index + 1 : undefined,
    });
    // The resume stays selected, ready for the next job.
    jobInput.value = '';
    showStatus('Opened in a new tab.');
  } catch (error) {
    console.error('Could not send to ResumeAI:', error);
    showStatus('Something went wrong. Please choose your résumé again and retry.', true);
  } finally {
    submitButton.disabled = false;
  }
});
