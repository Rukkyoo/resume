import { MAX_FILE_SIZE_BYTES, MAX_FILE_SIZE_MB } from '@/lib/constants';

async function readPdf(data: ArrayBuffer): Promise<string> {
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

  const pdfDoc = await pdfjsLib.getDocument({ data: new Uint8Array(data) }).promise;
  let text = '';
  for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const content = await page.getTextContent();
    for (const item of content.items) {
      if ('str' in item) text += item.str + (item.hasEOL ? '\n' : ' ');
    }
    text += '\n';
  }
  return text.replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n');
}

async function readDocx(data: ArrayBuffer): Promise<string> {
  const { default: mammoth } = await import('mammoth');
  const { value } = await mammoth.extractRawText({ arrayBuffer: data });
  return value;
}

// Extracts a PDF, DOCX or TXT resume's text in the browser; every error thrown has a message fit to show the user.
export async function extractCVText(file: File): Promise<string> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (extension !== 'pdf' && extension !== 'docx' && extension !== 'txt') {
    throw new Error('Unsupported file type. Please upload a PDF, DOCX or TXT file.');
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(`This file is larger than the ${MAX_FILE_SIZE_MB} MB limit.`);
  }

  let text: string;
  try {
    if (extension === 'txt') {
      text = await file.text();
    } else {
      const data = await file.arrayBuffer();
      text = extension === 'pdf' ? await readPdf(data) : await readDocx(data);
    }
  } catch (error) {
    console.error('[extractCVText] Could not read file:', error);
    throw new Error('We could not read this file. It may be damaged or password-protected.');
  }

  if (!text.trim()) {
    throw new Error('We found no text in this file. If it is a scanned image, please upload a text version.');
  }
  return text.trim();
}
