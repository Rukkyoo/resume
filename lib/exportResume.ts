import type { Content } from 'pdfmake/interfaces';
import { parseLetter, parseResumeMarkdown, ResumeBlock } from '@/lib/resumeMarkdown';

const LINK_COLOR = '0563C1';

async function toPdf(blocks: ResumeBlock[], title: string): Promise<Blob> {
  const allText = blocks.flatMap((block) => block.runs.map((run) => run.text)).join('');
  // The PDF font covers these alphabets only; anything else would print as empty boxes.
  if (/[^\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Common}\p{Script=Inherited}]/u.test(allText)) {
    throw new Error('PDF export does not support this alphabet yet. Please download the DOCX instead.');
  }

  const [{ default: pdfMake }, { default: fonts }] = await Promise.all([
    import('pdfmake/build/pdfmake'),
    import('pdfmake/build/vfs_fonts'),
  ]);
  pdfMake.addVirtualFileSystem(fonts);

  const content = blocks.map((block): Content => {
    const text = block.runs.map((run) => ({
      text: run.text,
      bold: run.bold || undefined,
      ...(run.link && { link: run.link, color: `#${LINK_COLOR}`, decoration: 'underline' as const }),
    }));
    switch (block.type) {
      case 'name':
        return { text, fontSize: 20, bold: true, margin: [0, 0, 0, 4] };
      case 'section':
        return { text, fontSize: 13, bold: true, margin: [0, 12, 0, 4], headlineLevel: 1 };
      case 'entry':
        return { text, bold: true, margin: [0, 6, 0, 2], headlineLevel: 1 };
      case 'bullet':
        return { ul: [{ text }], margin: [8, 0, 0, 2] };
      case 'text':
        return { text, margin: [0, 0, 0, 3] };
      case 'paragraph':
        return { text, margin: [0, 0, 0, 10] };
    }
  });

  return pdfMake
    .createPdf({
      info: { title },
      pageSize: 'A4',
      pageMargins: [48, 48, 48, 48],
      defaultStyle: { fontSize: 10.5, lineHeight: 1.2 },
      content,
      // Never leave a heading alone at the bottom of a page.
      pageBreakBefore: (node, nodes) =>
        node.headlineLevel === 1 && nodes.getFollowingNodesOnPage().length === 0,
    })
    .getBlob();
}

async function toDocx(blocks: ResumeBlock[], title: string): Promise<Blob> {
  const { Document, ExternalHyperlink, HeadingLevel, Packer, Paragraph, TextRun } = await import('docx');

  const children = blocks.map((block) => {
    const runs = (size: number, bold = false) =>
      block.runs.map((run) => {
        const style = { text: run.text, bold: bold || run.bold, size };
        return run.link
          ? new ExternalHyperlink({ link: run.link, children: [new TextRun({ ...style, color: LINK_COLOR, underline: {} })] })
          : new TextRun({ ...style, color: '000000' });
      });
    switch (block.type) {
      case 'name':
        return new Paragraph({ heading: HeadingLevel.TITLE, children: runs(40, true), spacing: { after: 80 } });
      case 'section':
        return new Paragraph({ heading: HeadingLevel.HEADING_1, children: runs(26, true), spacing: { before: 240, after: 80 }, keepNext: true });
      case 'entry':
        return new Paragraph({ heading: HeadingLevel.HEADING_2, children: runs(21, true), spacing: { before: 120, after: 40 }, keepNext: true });
      case 'bullet':
        return new Paragraph({ bullet: { level: 0 }, children: runs(21), spacing: { after: 40 } });
      case 'text':
        return new Paragraph({ children: runs(21), spacing: { after: 60 } });
      case 'paragraph':
        return new Paragraph({ children: runs(21), spacing: { after: 200 } });
    }
  });

  return Packer.toBlob(
    new Document({
      title,
      styles: { default: { document: { run: { font: 'Calibri' } } } },
      sections: [
        { properties: { page: { margin: { top: 960, bottom: 960, left: 960, right: 960 } } }, children },
      ],
    })
  );
}

// Creates the file in the browser and downloads it.
async function download(blocks: ResumeBlock[], title: string, format: 'pdf' | 'docx') {
  const blob = await (format === 'pdf' ? toPdf(blocks, title) : toDocx(blocks, title));
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${title.replace(/[\\/:*?"<>|]+/g, '').trim() || 'Tailored resume'}.${format}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function downloadResume(markdown: string, title: string, format: 'pdf' | 'docx') {
  return download(parseResumeMarkdown(markdown), title, format);
}

export function downloadCoverLetter(letter: string, title: string, format: 'pdf' | 'docx') {
  return download(parseLetter(letter), title, format);
}
