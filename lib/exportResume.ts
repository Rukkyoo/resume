import type { Content } from 'pdfmake/interfaces';
import { parseResumeMarkdown } from '@/lib/resumeMarkdown';

async function toPdf(markdown: string, title: string): Promise<Blob> {
  // The PDF font covers these alphabets only; anything else would print as empty boxes.
  if (/[^\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Common}\p{Script=Inherited}]/u.test(markdown)) {
    throw new Error('PDF export does not support this alphabet yet. Please download the DOCX instead.');
  }

  const [{ default: pdfMake }, { default: fonts }] = await Promise.all([
    import('pdfmake/build/pdfmake'),
    import('pdfmake/build/vfs_fonts'),
  ]);
  pdfMake.addVirtualFileSystem(fonts);

  const content = parseResumeMarkdown(markdown).map((block): Content => {
    const text = block.runs.map((run) => ({ text: run.text, bold: run.bold || undefined }));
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

async function toDocx(markdown: string, title: string): Promise<Blob> {
  const { Document, HeadingLevel, Packer, Paragraph, TextRun } = await import('docx');

  const children = parseResumeMarkdown(markdown).map((block) => {
    const runs = (size: number, bold = false) =>
      block.runs.map((run) => new TextRun({ text: run.text, bold: bold || run.bold, size, color: '000000' }));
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
export async function downloadResume(markdown: string, title: string, format: 'pdf' | 'docx') {
  const blob = await (format === 'pdf' ? toPdf(markdown, title) : toDocx(markdown, title));
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${title.replace(/[\\/:*?"<>|]+/g, '').trim() || 'Tailored resume'}.${format}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
