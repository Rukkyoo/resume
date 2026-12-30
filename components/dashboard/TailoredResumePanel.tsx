'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, Loader2, Pencil, Save, Wand2 } from 'lucide-react';
import { ExportButtons, ExportFormat } from '@/components/dashboard/ExportButtons';
import { ResumeComparison, ResumePreview } from '@/components/dashboard/ResumeComparison';
import type { ResumeDetail } from '@/components/dashboard/ResumeDetailModal';
import { downloadResume } from '@/lib/exportResume';
import { findMissingLinks } from '@/lib/links';
import { findNewNumbers } from '@/lib/resumeMarkdown';

type Action = 'rewrite' | 'save' | ExportFormat;

interface TailoredResumePanelProps {
  resume: ResumeDetail;
  // Rewrites the resume against the current job description and stores the result.
  onRewrite: () => Promise<void>;
  onSave: (tailoredContent: string) => Promise<void>;
  // Reports whether there are edits that would be lost by closing.
  onDirtyChange: (dirty: boolean) => void;
}

export function TailoredResumePanel({ resume, onRewrite, onSave, onDirtyChange }: TailoredResumePanelProps) {
  const [busy, setBusy] = useState<Action | null>(null);
  const [error, setError] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [confirmRewrite, setConfirmRewrite] = useState(false);
  // Unsaved edits, or null while the text matches the stored version.
  const [draft, setDraft] = useState<string | null>(null);

  const isDirty = draft !== null;
  useEffect(() => {
    onDirtyChange(isDirty);
    return () => onDirtyChange(false);
  }, [isDirty, onDirtyChange]);

  const hasTailored = !!resume.tailoredContent;
  const tailored = draft ?? resume.tailoredContent ?? '';

  const run = async (action: Action) => {
    setBusy(action);
    setError('');
    setConfirmRewrite(false);
    try {
      if (action === 'rewrite') {
        await onRewrite();
        setDraft(null);
        setIsEditing(false);
      } else if (action === 'save') {
        await onSave(tailored);
        setDraft(null);
        setIsEditing(false);
      } else {
        await downloadResume(tailored, resume.title, action);
      }
    } catch (err) {
      console.error(`Tailored resume: ${action} failed:`, err);
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const newNumbers = hasTailored ? findNewNumbers(resume.resumeContent, tailored) : [];
  const missingLinks = hasTailored ? findMissingLinks(resume.resumeContent, tailored) : [];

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
          {hasTailored && (
            <>
              <ExportButtons busy={busy} onExport={run} documentName="tailored résumé" />
              {!isEditing && (
                <button
                  onClick={() => setIsEditing(true)}
                  disabled={busy !== null}
                  className="btn btn-secondary text-xs py-1 px-2.5 gap-1"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
              )}
            </>
          )}
          <button
            onClick={() => (hasTailored ? setConfirmRewrite(true) : run('rewrite'))}
            disabled={busy !== null}
            className="btn btn-primary text-xs py-1 px-2.5 gap-1"
          >
            {busy === 'rewrite' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Wand2 className="w-3.5 h-3.5" />
            )}
            {busy === 'rewrite' ? 'Rewriting…' : hasTailored ? 'Rewrite Again' : 'Rewrite My Résumé'}
          </button>
        </div>
      </div>

      {confirmRewrite && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#1d3557]">
          <span role="alert">A new rewrite replaces this version, including any edits you made.</span>
          <button onClick={() => run('rewrite')} className="btn btn-primary text-xs py-1 px-2.5">
            Replace It
          </button>
          <button onClick={() => setConfirmRewrite(false)} className="btn btn-ghost text-xs py-1 px-2.5">
            Keep This Version
          </button>
        </div>
      )}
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

      {hasTailored ? (
        <>
          <p className="mb-3 flex items-start gap-2 text-xs font-medium text-[#1d3557]">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#e63946]" />
            <span>
              Check every detail before you send this.
              {newNumbers.length > 0 &&
                ` These numbers are not in your original résumé: ${newNumbers.join(', ')}.`}
              {missingLinks.length > 0 &&
                ` These links from your original résumé are missing: ${missingLinks.map(({ text }) => text).join(', ')}.`}
            </span>
          </p>
          {isEditing ? (
            <>
              <p id="resume-editing-help" className="mb-3 text-xs text-[#457b9d]">
                Start a line with <code>##</code> for a section, <code>###</code> for a job or qualification, or{' '}
                <code>-</code> for a bullet. Put <code>**</code> on both sides of words to make them bold.
                Write a link as <code>[text](https://address)</code>.
              </p>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="min-w-0">
                  <label htmlFor="tailored-resume-editor" className="mb-2 block text-xs font-bold text-[#1d3557]">
                    Edit
                  </label>
                  <textarea
                    id="tailored-resume-editor"
                    aria-describedby="resume-editing-help"
                    value={tailored}
                    onChange={(e) =>
                      setDraft(e.target.value === resume.tailoredContent ? null : e.target.value)
                    }
                    readOnly={busy === 'rewrite' || busy === 'save'}
                    className="block w-full h-[420px] resize-none bg-[#f8fdf6] border border-[#1d3557]/30 focus:border-[#e63946] rounded-lg p-3.5 text-xs font-mono text-[#1d3557] leading-relaxed outline-none"
                    data-lenis-prevent
                  />
                </div>
                <div className="min-w-0">
                  <h4 className="mb-2 text-xs font-bold text-[#1d3557]">Preview</h4>
                  <ResumePreview markdown={tailored} />
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  onClick={() => run('save')}
                  disabled={busy !== null || !isDirty || !tailored.trim()}
                  className="btn btn-secondary text-xs py-1 px-2.5 gap-1 disabled:opacity-50"
                >
                  {busy === 'save' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  Save Résumé
                </button>
                <button
                  onClick={() => {
                    setDraft(null);
                    setIsEditing(false);
                  }}
                  disabled={busy !== null}
                  className="btn btn-ghost text-xs py-1 px-2.5"
                >
                  {isDirty ? 'Discard Edits' : 'Done'}
                </button>
                {isDirty && <span className="text-xs font-medium text-[#457b9d]">You have unsaved edits.</span>}
              </div>
            </>
          ) : (
            <ResumeComparison original={resume.resumeContent} tailored={tailored} />
          )}
          {!!resume.tailoredChanges?.length && (
            <div className="mt-4 text-xs text-[#1d3557]">
              <h4 className="mb-1 font-bold">What the AI changed</h4>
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
          You&apos;ll see what changed side by side, then you can edit it and download it as a PDF or Word file.
        </p>
      )}
    </section>
  );
}
