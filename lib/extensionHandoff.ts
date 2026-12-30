export interface ExtensionHandoff {
  jobDescription: string;
  // Address of the job post, or empty.
  jobUrl: string;
  file: File | null;
}

function toFile(value: unknown): File | null {
  const { name, dataUrl } = (value ?? {}) as Record<string, unknown>;
  if (typeof name !== 'string' || typeof dataUrl !== 'string') return null;
  try {
    const bytes = Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(',') + 1)), (c) => c.charCodeAt(0));
    return new File([bytes], name);
  } catch {
    return null;
  }
}

function send(type: 'request' | 'clear') {
  window.postMessage({ source: 'resumeai-site', type }, window.location.origin);
}

// Asks the Chrome extension, if installed, for a waiting job and resume. Returns a function that stops listening.
export function requestExtensionHandoff(onReceive: (handoff: ExtensionHandoff) => void): () => void {
  const handleMessage = (event: MessageEvent) => {
    if (event.source !== window || event.data?.source !== 'resumeai-extension') return;
    window.removeEventListener('message', handleMessage);
    const { jobDescription, jobUrl, file } = event.data;
    if (typeof jobDescription !== 'string') return;
    onReceive({ jobDescription, jobUrl: typeof jobUrl === 'string' ? jobUrl : '', file: toFile(file) });
  };
  window.addEventListener('message', handleMessage);
  send('request');
  return () => window.removeEventListener('message', handleMessage);
}

// Tells the extension that its job and resume have been used.
export function clearExtensionHandoff() {
  send('clear');
}
