import { Download, Loader2 } from 'lucide-react';

export type ExportFormat = 'pdf' | 'docx';

interface ExportButtonsProps {
  busy: string | null;
  onExport: (format: ExportFormat) => void;
  // Names the document for screen readers, since a page can show several export buttons.
  documentName: string;
}

export function ExportButtons({ busy, onExport, documentName }: ExportButtonsProps) {
  return (['pdf', 'docx'] as const).map((format) => (
    <button
      key={format}
      onClick={() => onExport(format)}
      disabled={busy !== null}
      aria-label={`Download ${documentName} as ${format.toUpperCase()}`}
      className="btn btn-secondary text-xs py-1 px-2.5 gap-1"
    >
      {busy === format ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : (
        <Download className="w-3.5 h-3.5" />
      )}
      {format.toUpperCase()}
    </button>
  ));
}
