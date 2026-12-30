import { MAX_FILE_SIZE_BYTES, MAX_FILE_SIZE_MB } from '@/lib/constants';
import { formatLink } from '@/lib/links';
import { joinPdfText, readPdfLinks } from '@/lib/pdfLinks';

async function readPdf(data: ArrayBuffer): Promise<string> {
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

  const pdfDoc = await pdfjsLib.getDocument({ data: new Uint8Array(data) }).promise;
  let text = '';
  for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const [content, annotations] = await Promise.all([page.getTextContent(), page.getAnnotations()]);
    const items = content.items.filter((item) => 'str' in item);
    text += joinPdfText(items, readPdfLinks(annotations)) + '\n';
  }
  return text.replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n');
}

async function readDocx(data: ArrayBuffer): Promise<string> {
  const { default: mammoth } = await import('mammoth');
  const { value } = await mammoth.convertToHtml(
    { arrayBuffer: data },
    { convertImage: mammoth.images.imgElement(async () => ({ src: '' })) }
  );

  // A parsed document is inert: its scripts never run and its images never load.
  const { body } = new DOMParser().parseFromString(value, 'text/html');
  for (const anchor of body.querySelectorAll('a[href]')) {
    const link = formatLink(anchor.textContent ?? '', anchor.getAttribute('href') ?? '');
    if (link) anchor.replaceWith(link);
  }
  for (const lineBreak of body.querySelectorAll('br')) lineBreak.replaceWith('\n');
  for (const block of body.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li')) block.append('\n\n');
  return (body.textContent ?? '').replace(/\n{3,}/g, '\n\n');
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
