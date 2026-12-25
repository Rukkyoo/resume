'use client';

import { useState } from 'react';
import { AlertCircle, Download, Loader2, Wand2 } from 'lucide-react';
import type { ResumeDetail } from '@/components/dashboard/ResumeDetailModal';
import { downloadResume } from '@/lib/exportResume';
import { findNewNumbers, parseResumeMarkdown, ResumeBlock } from '@/lib/resumeMarkdown';

const BLOCK_STYLES: Record<ResumeBlock['type'], string> = {
  name: 'text-base font-bold',
  section: 'text-sm font-bold pt-3 pb-1 border-b border-[#1d3557]/15',
  entry: 'font-bold pt-1.5',
  bullet: 'pl-4 relative before:content-["•"] before:absolute before:left-1 before:text-[#e63946]',
  text: '',
};

function ResumePreview({ markdown }: { markdown: string }) {
  return (
    <div className="space-y-1">
      {parseResumeMarkdown(markdown).map((block, i) => (
        <p key={i} className={BLOCK_STYLES[block.type]}>
          {block.runs.map((run, j) => (run.bold ? <strong key={j}>{run.text}</strong> : run.text))}
        </p>
      ))}
    </div>
  );
}

interface TailoredResumePanelProps {
  resume: ResumeDetail;
  // Rewrites the resume against the current job description and stores the result.
  onRewrite: () => Promise<void>;
}

export function TailoredResumePanel({ resume, onRewrite }: TailoredResumePanelProps) {
  const [busy, setBusy] = useState<'rewrite' | 'pdf' | 'docx' | null>(null);
  const [error, setError] = useState('');
  const tailored = resume.tailoredContent;

  const run = async (action: 'rewrite' | 'pdf' | 'docx') => {
    setBusy(action);
    setError('');
    try {
      if (action === 'rewrite') await onRewrite();
      else if (tailored) await downloadResume(tailored, resume.title, action);
    } catch (err) {
      console.error(`Tailored resume: ${action} failed:`, err);
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const newNumbers = tailored ? findNewNumbers(resume.resumeContent, tailored) : [];
  const columnClass =
    'bg-[#f8fdf6] border border-[#1d3557]/20 rounded-lg p-3.5 text-xs text-[#1d3557] leading-relaxed max-h-[420px] overflow-y-auto';

  return (
    <section
      aria-labelledby="tailored-resume-heading"
      className="rounded-xl border-2 border-[#1d3557] bg-white p-5 shadow-[4px_4px_0px_#1d3557]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1d3557]/15 mb-4">
        <div>
          <h3 id="tailored-resume-heading" className="font-bold text-[#1d3557] text-base">
            Tailored Résumé
          </h3>
          <p className="text-xs text-[#457b9d]">
            Your résumé, rewritten for this job using only your own experience.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {tailored &&
            (['pdf', 'docx'] as const).map((format) => (
              <button
                key={format}
                onClick={() => run(format)}
                disabled={busy !== null}
                className="btn btn-secondary text-xs py-1 px-2.5 gap-1"
              >
                {busy === format ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                {format.toUpperCase()}
              </button>
            ))}
          <button
            onClick={() => run('rewrite')}
            disabled={busy !== null}
            className="btn btn-primary text-xs py-1 px-2.5 gap-1"
          >
            {busy === 'rewrite' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Wand2 className="w-3.5 h-3.5" />
            )}
            {busy === 'rewrite' ? 'Rewriting…' : tailored ? 'Rewrite Again' : 'Rewrite My Résumé'}
          </button>
        </div>
      </div>

      {busy === 'rewrite' && (
        <p role="status" className="mb-3 text-xs font-medium text-[#457b9d]">
          This can take up to a minute.
        </p>
      )}
      {error && (
        <p role="alert" className="mb-3 text-xs font-semibold text-[#e63946]">
          {error}
        </p>
      )}

      {tailored ? (
        <>
          <p className="mb-3 flex items-start gap-2 text-xs font-medium text-[#1d3557]">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#e63946]" />
            <span>
              Check every detail before you send this.
              {newNumbers.length > 0 &&
                ` These numbers are not in your original résumé: ${newNumbers.join(', ')}.`}
            </span>
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <h4 className="mb-2 text-xs font-bold text-[#1d3557]">Before</h4>
              <div className={`${columnClass} whitespace-pre-wrap`} data-lenis-prevent tabIndex={0}>
                {resume.resumeContent}
              </div>
            </div>
            <div>
              <h4 className="mb-2 text-xs font-bold text-[#1d3557]">After</h4>
              <div className={columnClass} data-lenis-prevent tabIndex={0} data-testid="tailored-resume">
                <ResumePreview markdown={tailored} />
              </div>
            </div>
          </div>
          {!!resume.tailoredChanges?.length && (
            <div className="mt-4 text-xs text-[#1d3557]">
              <h4 className="mb-1 font-bold">What changed</h4>
              <ul className="list-disc pl-5 space-y-1">
                {resume.tailoredChanges.map((change, i) => (
                  <li key={i}>{change}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      ) : (
        <p className="text-xs text-[#457b9d] font-medium">
          You&apos;ll see the before and after side by side, then you can download it as a PDF or Word file.
        </p>
      )}
    </section>
  );
}
