'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, Check, Copy, Loader2, Mail, Save } from 'lucide-react';
import { ExportButtons, ExportFormat } from '@/components/dashboard/ExportButtons';
import type { ResumeDetail } from '@/components/dashboard/ResumeDetailModal';
import { downloadCoverLetter } from '@/lib/exportResume';
import { findNewNumbers } from '@/lib/resumeMarkdown';

interface CoverLetterPanelProps {
  resume: ResumeDetail;
  // Writes a letter for the current job description and stores it.
  onGenerate: () => Promise<void>;
  onSave: (coverLetter: string) => Promise<void>;
  // Reports whether there are edits that would be lost by closing.
  onDirtyChange: (dirty: boolean) => void;
}

export function CoverLetterPanel({ resume, onGenerate, onSave, onDirtyChange }: CoverLetterPanelProps) {
  const [busy, setBusy] = useState<'generate' | 'save' | ExportFormat | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  // Unsaved edits, or null while the text matches the stored letter.
  const [draft, setDraft] = useState<string | null>(null);

  const isDirty = draft !== null;
  useEffect(() => {
    onDirtyChange(isDirty);
    return () => onDirtyChange(false);
  }, [isDirty, onDirtyChange]);

  const letter = draft ?? resume.coverLetter ?? '';
  const hasLetter = !!resume.coverLetter;
  const newNumbers = findNewNumbers(`${resume.resumeContent}\n${resume.jobDescription}`, letter);

  const run = async (action: 'generate' | 'save' | ExportFormat) => {
    setBusy(action);
    setError('');
    try {
      if (action === 'generate') {
        await onGenerate();
        setDraft(null);
      } else if (action === 'save') {
        await onSave(letter);
        setDraft(null);
      } else {
        await downloadCoverLetter(letter, `Cover letter - ${resume.title}`, action);
      }
    } catch (err) {
      console.error(`Cover letter: ${action} failed:`, err);
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(letter);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Copying was blocked by your browser.');
    }
  };

  return (
    <section
      aria-labelledby="cover-letter-heading"
      className="rounded-xl border-2 border-[#1d3557] bg-white p-5 shadow-[4px_4px_0px_#1d3557]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1d3557]/15 mb-4">
        <div>
          <h3 id="cover-letter-heading" className="font-bold text-[#1d3557] text-base">
            Cover Letter
          </h3>
          <p className="text-xs text-[#457b9d]">Written for this job from the experience in your résumé.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {hasLetter && <ExportButtons busy={busy} onExport={run} documentName="cover letter" />}
          <button
            onClick={() => run('generate')}
            disabled={busy !== null}
            className="btn btn-primary text-xs py-1 px-2.5 gap-1"
          >
            {busy === 'generate' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Mail className="w-3.5 h-3.5" />
            )}
            {busy === 'generate' ? 'Writing…' : hasLetter ? 'Write a New One' : 'Write Cover Letter'}
          </button>
        </div>
      </div>

      {busy === 'generate' && (
        <p role="status" className="mb-3 text-xs font-medium text-[#457b9d]">
          This can take up to a minute.
        </p>
      )}
      {error && (
        <p role="alert" className="mb-3 text-xs font-semibold text-[#e63946]">
          {error}
        </p>
      )}

      {hasLetter ? (
        <>
          <p className="mb-3 flex items-start gap-2 text-xs font-medium text-[#1d3557]">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#e63946]" />
            <span>
              Read it through and make it sound like you before you send it.
              {newNumbers.length > 0 &&
                ` These numbers are not in your résumé or the job description: ${newNumbers.join(', ')}.`}
            </span>
          </p>
          <textarea
            aria-labelledby="cover-letter-heading"
            value={letter}
            onChange={(e) => setDraft(e.target.value)}
            readOnly={busy === 'generate' || busy === 'save'}
            rows={16}
            className="w-full bg-[#f8fdf6] border border-[#1d3557]/30 focus:border-[#e63946] rounded-lg p-3.5 text-xs text-[#1d3557] leading-relaxed outline-none"
            data-lenis-prevent
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              onClick={() => run('save')}
              disabled={busy !== null || !isDirty || !letter.trim()}
              className="btn btn-secondary text-xs py-1 px-2.5 gap-1 disabled:opacity-50"
            >
              {busy === 'save' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              Save Letter
            </button>
            <button onClick={handleCopy} className="btn btn-ghost text-xs py-1 px-2.5 gap-1">
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Letter'}
            </button>
            {isDirty && (
              <span className="text-xs font-medium text-[#457b9d]">You have unsaved edits.</span>
            )}
          </div>
        </>
      ) : (
        <p className="text-xs text-[#457b9d] font-medium">
          You can edit the letter here, then copy it or download it as a PDF or Word file.
        </p>
      )}
    </section>
  );
}
