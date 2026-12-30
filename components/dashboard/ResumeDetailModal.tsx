'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import {
  X,
  FileText,
  Briefcase,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Tag,
  Save,
  Check,
  Copy,
  Lock,
  Loader2,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type { ApplicationDetails } from '@/lib/applications';
import type { JobKeyword } from '@/lib/keywords';
import { withoutLinkAddresses } from '@/lib/links';
import { CoverLetterPanel } from '@/components/dashboard/CoverLetterPanel';
import { KeywordChecklist } from '@/components/dashboard/KeywordChecklist';
import { TextWithLinks } from '@/components/dashboard/TextWithLinks';
import { TailoredResumePanel } from '@/components/dashboard/TailoredResumePanel';

export interface ResumeDetail extends Partial<ApplicationDetails> {
  id: string;
  title: string;
  date: string;
  // null when there is no score, e.g. while loading or after a failed analysis.
  score: number | null;
  fileName: string;
  resumeContent: string;
  jobDescription: string;
  aiRecommendations: {
    id: string;
    category: string;
    text: string;
    type: 'strength' | 'improvement' | 'keyword';
  }[];
  aiAnalysis?: string;
  // The AI rewrite, in the markdown described in lib/rewrite.ts.
  tailoredContent?: string;
  tailoredChanges?: string[];
  coverLetter?: string;
  // Key terms from the job description; missing on results saved before the checklist existed.
  keywords?: JobKeyword[];
  isVerified?: boolean;
  isLoading?: boolean;
  // True once the record is stored in the user's account.
  isSaved?: boolean;
  // Set when the analysis itself failed.
  error?: string;
  // Set when the analysis worked but could not be stored.
  saveError?: string;
}

interface ResumeDetailModalProps {
  resume: ResumeDetail | null;
  isOpen: boolean;
  onClose: () => void;
  onSaveJobDescription?: (resumeId: string, updatedJd: string) => Promise<void>;
  onRewrite?: (resumeId: string) => Promise<void>;
  onWriteCoverLetter?: (resumeId: string) => Promise<void>;
  onSaveCoverLetter?: (resumeId: string, coverLetter: string) => Promise<void>;
  onSaveTailored?: (resumeId: string, tailoredContent: string) => Promise<void>;
  // Starts a new analysis with this resume and another job.
  onReuse?: (resume: ResumeDetail) => void;
  onDelete?: (resumeId: string) => Promise<void>;
}

function FormattedMarkdown({ content }: { content: string }) {
  if (!content) return null;

  let cleaned = content.replace(/\\n/g, '\n').replace(/\\"/g, '"');
  if (cleaned.startsWith('"') && cleaned.endsWith('"')) {
    cleaned = cleaned.slice(1, -1);
  }

  const lines = cleaned.split('\n');

  return (
    <div className="space-y-2.5 font-sans text-xs text-[#1d3557] leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return null;

        if (trimmed.startsWith('## ') || trimmed.startsWith('### ') || trimmed.startsWith('# ')) {
          const headingText = trimmed.replace(/^#+\s*/, '');
          return (
            <h4
              key={idx}
              className="font-bold text-sm text-[#1d3557] pt-2 pb-1 border-b border-[#1d3557]/15 flex items-center gap-2"
            >
              <span className="w-2 h-2 rounded-full bg-[#e63946]" />
              {headingText}
            </h4>
          );
        }

        if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || /^\d+\.\s/.test(trimmed)) {
          const bulletText = trimmed.replace(/^[-*\d.]+\s*/, '');
          const parts = bulletText.split(/(\*\*.*?\*\*)/g);
          return (
            <div key={idx} className="flex items-start gap-2 pl-2 bg-white/80 p-2 rounded-lg border border-[#1d3557]/10">
              <span className="text-[#e63946] font-bold text-xs mt-0.5">•</span>
              <span className="flex-1">
                {parts.map((part, pIdx) => {
                  if (part.startsWith('**') && part.endsWith('**')) {
                    return <strong key={pIdx} className="font-bold text-[#1d3557]">{part.slice(2, -2)}</strong>;
                  }
                  return part;
                })}
              </span>
            </div>
          );
        }

        const parts = trimmed.split(/(\*\*.*?\*\*)/g);
        return (
          <p key={idx} className="text-xs text-[#1d3557]/90 leading-normal">
            {parts.map((part, pIdx) => {
              if (part.startsWith('**') && part.endsWith('**')) {
                return <strong key={pIdx} className="font-bold text-[#1d3557]">{part.slice(2, -2)}</strong>;
              }
              return part;
            })}
          </p>
        );
      })}
    </div>
  );
}

export function ResumeDetailModal({
  resume,
  isOpen,
  onClose,
  onSaveJobDescription,
  onRewrite,
  onWriteCoverLetter,
  onSaveCoverLetter,
  onSaveTailored,
  onReuse,
  onDelete,
}: ResumeDetailModalProps) {
  const [editableJd, setEditableJd] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [copiedResume, setCopiedResume] = useState(false);
  // Holds the id being deleted, so the prompt never carries over to another resume.
  const [deletion, setDeletion] = useState<{ id: string; state: 'confirm' | 'deleting' | 'error' } | null>(null);
  // What to do once the user agrees to lose unsaved edits.
  const [pendingLeave, setPendingLeave] = useState<'close' | 'reuse' | null>(null);
  const unsavedPanels = useRef(new Set<string>());
  const { data: session } = useSession();

  const markUnsaved = (panel: string, dirty: boolean) => {
    if (dirty) unsavedPanels.current.add(panel);
    else unsavedPanels.current.delete(panel);
  };
  const markTailoredUnsaved = useCallback((dirty: boolean) => markUnsaved('tailored', dirty), []);
  const markLetterUnsaved = useCallback((dirty: boolean) => markUnsaved('letter', dirty), []);

  const isUserLoggedIn = resume?.isVerified ?? !!session;

  // Pause Lenis smooth scroll while modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      if (typeof window !== 'undefined' && (window as any).lenis) {
        (window as any).lenis.stop();
      }
    } else {
      document.body.style.overflow = '';
      if (typeof window !== 'undefined' && (window as any).lenis) {
        (window as any).lenis.start();
      }
    }

    return () => {
      document.body.style.overflow = '';
      if (typeof window !== 'undefined' && (window as any).lenis) {
        (window as any).lenis.start();
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (resume?.jobDescription !== undefined) {
      setEditableJd(resume.jobDescription);
    }
  }, [resume?.id, resume?.jobDescription]);

  if (!resume) return null;

  const canSaveJd = !!onSaveJobDescription && !!resume.isSaved;

  const handleSaveJd = async () => {
    if (!onSaveJobDescription) return;
    setSaveState('saving');
    try {
      await onSaveJobDescription(resume.id, editableJd);
      setSaveState('saved');
      setTimeout(() => setSaveState((s) => (s === 'saved' ? 'idle' : s)), 2000);
    } catch {
      setSaveState('error');
    }
  };

  // The AI reads the stored job description, so store any unsaved edits before it runs.
  const withCurrentJd = (generate: (resumeId: string) => Promise<void>) => async () => {
    if (onSaveJobDescription && editableJd !== resume.jobDescription) {
      await onSaveJobDescription(resume.id, editableJd);
    }
    await generate(resume.id);
  };

  const deleteState = deletion?.id === resume.id ? deletion.state : null;

  const handleDelete = async () => {
    if (!onDelete) return;
    const id = resume.id;
    setDeletion({ id, state: 'deleting' });
    try {
      await onDelete(id);
      setDeletion(null);
      setSaveState('idle');
    } catch (error) {
      console.error('Failed to delete resume:', error);
      setDeletion({ id, state: 'error' });
    }
  };

  const leave = (action: 'close' | 'reuse') => {
    setPendingLeave(null);
    setDeletion(null);
    setSaveState('idle');
    if (action === 'reuse') onReuse?.(resume);
    else onClose();
  };

  const requestLeave = (action: 'close' | 'reuse') => {
    const hasUnsavedJd = canSaveJd && editableJd !== resume.jobDescription;
    if (hasUnsavedJd || unsavedPanels.current.size > 0) {
      setDeletion(null);
      setPendingLeave(action);
    } else {
      leave(action);
    }
  };

  const handleClose = () => requestLeave('close');

  const handleCopyResume = () => {
    navigator.clipboard.writeText(resume.resumeContent);
    setCopiedResume(true);
    setTimeout(() => setCopiedResume(false), 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          data-lenis-prevent
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-[#1d3557]/60 backdrop-blur-xs"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 1, y: 0 }}
            transition={{ type: 'spring', duration: 0.3, bounce: 0.15 }}
            className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-[#f1faee] border-2 border-[#1d3557] shadow-[8px_8px_0px_#1d3557] overflow-hidden z-10 my-auto"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 sm:p-6 border-b-2 border-[#1d3557] bg-[#eaf5e8] shrink-0">
              <div className="flex items-center gap-3 min-w-0 pr-4">
                <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#e63946] border-2 border-[#1d3557] text-white shadow-[2px_2px_0px_#1d3557] shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-lg sm:text-xl font-bold text-[#1d3557] truncate">
                      {resume.title}
                    </h2>
                    {resume.score !== null && (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#a8dadc] text-[#1d3557] border border-[#1d3557]">
                        Match Score: {resume.score}%
                      </span>
                    )}
                    {resume.isLoading && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#e63946]/10 text-[#e63946] border border-[#e63946]/30 animate-pulse">
                        <Loader2 className="w-3 h-3 animate-spin" /> AI Analyzing...
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-medium text-[#457b9d] mt-0.5">
                    Tailored on {resume.date} • {resume.fileName}
                  </p>
                </div>
              </div>

              <button
                onClick={handleClose}
                className="p-2 rounded-xl border-2 border-[#1d3557] bg-white text-[#1d3557] hover:bg-[#e63946] hover:text-white transition-colors cursor-pointer shrink-0 shadow-[2px_2px_0px_#1d3557] active:translate-x-[1px] active:translate-y-[1px]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content - Scrollable Body */}
            <div
              className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 min-h-0"
              data-lenis-prevent
            >
              {/* Grid Layout for Resume & Editable Job Description */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Uploaded Resume Section */}
                <div className="flex flex-col rounded-xl border-2 border-[#1d3557] bg-white p-4 shadow-[4px_4px_0px_#1d3557]">
                  <div className="flex items-center justify-between pb-3 border-b border-[#1d3557]/15 mb-3">
                    <div className="flex items-center gap-2 font-bold text-[#1d3557] text-sm">
                      <FileText className="w-4 h-4 text-[#e63946]" />
                      Uploaded Résumé
                    </div>
                    <button
                      onClick={handleCopyResume}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#457b9d] hover:text-[#1d3557] transition-colors cursor-pointer"
                    >
                      {copiedResume ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-green-600" />
                          <span className="text-green-600">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy Text
                        </>
                      )}
                    </button>
                  </div>
                  <div
                    className="bg-[#f8fdf6] border border-[#1d3557]/20 rounded-lg p-3.5 text-xs font-mono text-[#1d3557] whitespace-pre-wrap leading-relaxed max-h-[220px] overflow-y-auto"
                    data-lenis-prevent
                  >
                    {resume.resumeContent ? <TextWithLinks text={resume.resumeContent} /> : 'No extracted CV text available.'}
                  </div>
                </div>

                {/* Editable Job Description Section */}
                <div className="flex flex-col rounded-xl border-2 border-[#1d3557] bg-white p-4 shadow-[4px_4px_0px_#1d3557]">
                  <div className="flex items-center justify-between pb-3 border-b border-[#1d3557]/15 mb-3">
                    <div className="flex items-center gap-2 font-bold text-[#1d3557] text-sm">
                      <Briefcase className="w-4 h-4 text-[#457b9d]" />
                      Target Job Description
                    </div>
                    {canSaveJd && (
                      <button
                        onClick={handleSaveJd}
                        disabled={saveState === 'saving'}
                        className="btn btn-primary text-xs py-1 px-2.5 gap-1 shadow-[2px_2px_0px_#1d3557]"
                      >
                        {saveState === 'saved' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Save className="w-3.5 h-3.5" />
                        )}
                        {saveState === 'saved' ? 'Saved' : saveState === 'saving' ? 'Saving…' : 'Save Changes'}
                      </button>
                    )}
                  </div>
                  <textarea
                    value={editableJd}
                    readOnly={!canSaveJd}
                    onChange={(e) => setEditableJd(e.target.value)}
                    placeholder="Paste or edit the job description here..."
                    className="w-full bg-[#f8fdf6] border border-[#1d3557]/30 focus:border-[#e63946] rounded-lg p-3 text-xs font-sans text-[#1d3557] leading-relaxed resize-none min-h-[160px] max-h-[220px] outline-none transition-all overflow-y-auto"
                    rows={8}
                    data-lenis-prevent
                  />
                  {saveState === 'error' && (
                    <p role="alert" className="mt-2 text-xs font-semibold text-[#e63946]">
                      Your changes couldn&apos;t be saved. Please try again.
                    </p>
                  )}
                </div>
              </div>

              {resume.saveError && (
                <p role="alert" className="rounded-xl border-2 border-[#e63946] bg-[#e63946]/5 p-4 text-sm font-semibold text-[#1d3557]">
                  {resume.saveError}
                </p>
              )}

              {/* AI Loading State */}
              {resume.isLoading ? (
                <div className="rounded-xl border-2 border-[#1d3557] bg-white p-8 shadow-[4px_4px_0px_#1d3557] flex flex-col items-center justify-center py-10 gap-3 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-[#e63946]/10 border-2 border-[#e63946] flex items-center justify-center text-[#e63946] animate-bounce">
                    <Sparkles className="w-6 h-6 animate-pulse" />
                  </div>
                  <h3 className="font-bold text-[#1d3557] text-base flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#e63946]" />
                    Analyzing CV & Job Description with Gemini AI...
                  </h3>
                  <p className="text-xs text-[#457b9d] max-w-md font-medium">
                    Generating surgical ATS alignment scores, identifying key missing terms, and building actionable bullet point recommendations.
                  </p>
                </div>
              ) : resume.error ? (
                <div role="alert" className="rounded-xl border-2 border-[#e63946] bg-white p-6 text-center">
                  <h3 className="font-bold text-[#1d3557] text-base">Analysis failed</h3>
                  <p className="mt-1 text-sm text-[#457b9d]">{resume.error}</p>
                </div>
              ) : (
                <>
                  {!!resume.keywords?.length && (
                    <KeywordChecklist
                      keywords={resume.keywords}
                      resumeText={withoutLinkAddresses(resume.resumeContent)}
                      tailoredText={resume.tailoredContent && withoutLinkAddresses(resume.tailoredContent)}
                    />
                  )}

                  {onRewrite && onSaveTailored && resume.isSaved && (
                    <TailoredResumePanel
                      key={`tailored-${resume.id}`}
                      resume={resume}
                      onRewrite={withCurrentJd(onRewrite)}
                      onSave={(content) => onSaveTailored(resume.id, content)}
                      onDirtyChange={markTailoredUnsaved}
                    />
                  )}

                  {onWriteCoverLetter && onSaveCoverLetter && resume.isSaved && (
                    <CoverLetterPanel
                      key={`letter-${resume.id}`}
                      resume={resume}
                      onGenerate={withCurrentJd(onWriteCoverLetter)}
                      onSave={(letter) => onSaveCoverLetter(resume.id, letter)}
                      onDirtyChange={markLetterUnsaved}
                    />
                  )}

                  {/* Detailed AI Analysis Markdown View */}
                  {resume.aiAnalysis && (
                    <div className="rounded-xl border-2 border-[#1d3557] bg-white p-5 shadow-[4px_4px_0px_#1d3557]">
                      <div className="flex items-center gap-2.5 pb-3 border-b border-[#1d3557]/15 mb-3">
                        <div className="p-1.5 rounded-lg bg-[#a8dadc] border border-[#1d3557] text-[#1d3557]">
                          <Sparkles className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-bold text-[#1d3557] text-base">
                            AI Detailed CV & JD Analysis
                          </h3>
                          <p className="text-xs text-[#457b9d]">
                            Generated using Google Gemini AI reasoning model.
                          </p>
                        </div>
                      </div>
                      <div className="bg-[#f8fdf6] border border-[#1d3557]/20 rounded-lg p-4 text-xs font-sans text-[#1d3557] max-h-[320px] overflow-y-auto" data-lenis-prevent>
                        <FormattedMarkdown content={resume.aiAnalysis} />
                      </div>
                    </div>
                  )}

                  {/* AI Recommendations Cards Section */}
                  {resume.aiRecommendations && resume.aiRecommendations.length > 0 && (
                    <div className="rounded-xl border-2 border-[#1d3557] bg-white p-5 shadow-[4px_4px_0px_#1d3557]">
                      <div className="flex items-center justify-between pb-4 border-b border-[#1d3557]/15 mb-4">
                        <div className="flex items-center gap-2.5">
                          <div className="p-1.5 rounded-lg bg-[#a8dadc] border border-[#1d3557] text-[#1d3557]">
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="font-bold text-[#1d3557] text-base">
                              AI Optimization Pointers
                            </h3>
                            <p className="text-xs text-[#457b9d]">
                              Key actionable recommendations tailored to your profile.
                            </p>
                          </div>
                        </div>
                        {!isUserLoggedIn && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-[#e63946]/10 text-[#e63946] px-2.5 py-1 rounded-md border border-[#e63946]/30">
                            <Lock className="w-3 h-3" /> Preview Snippet
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {resume.aiRecommendations.map((rec) => (
                          <div
                            key={rec.id}
                            className="p-3.5 rounded-xl border border-[#1d3557] bg-[#f8fdf6] flex flex-col justify-between"
                          >
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <span
                                  className={`badge text-[10px] py-0.5 px-2 ${
                                    rec.type === 'strength'
                                      ? 'badge-success'
                                      : rec.type === 'improvement'
                                      ? 'badge-primary'
                                      : 'badge-muted'
                                  }`}
                                >
                                  {rec.type === 'strength' && (
                                    <CheckCircle2 className="w-3 h-3 inline mr-1" />
                                  )}
                                  {rec.type === 'improvement' && (
                                    <AlertCircle className="w-3 h-3 inline mr-1" />
                                  )}
                                  {rec.type === 'keyword' && (
                                    <Tag className="w-3 h-3 inline mr-1" />
                                  )}
                                  {rec.category}
                                </span>
                              </div>
                              <FormattedMarkdown content={rec.text} />
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Locked Banner for Unverified Users */}
                      {!isUserLoggedIn && (
                        <div className="mt-4 p-5 rounded-xl border-2 border-dashed border-[#e63946] bg-[#e63946]/5 text-center flex flex-col items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#e63946] text-white flex items-center justify-center border border-[#1d3557] shadow-[2px_2px_0px_#1d3557]">
                            <Lock className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="font-bold text-[#1d3557] text-sm">Full AI Suggestions Locked</h4>
                            <p className="text-xs text-[#457b9d] mt-1 max-w-md mx-auto font-medium">
                              Log in or create a free account to unlock complete AI CV analysis, ATS keyword matching, and tailored bullet point suggestions.
                            </p>
                          </div>
                          <div className="flex gap-3 mt-1 flex-wrap justify-center">
                            <Link
                              href="/sign-in"
                              className="btn bg-[#e63946] hover:bg-[#d32f3c] text-white text-xs font-bold px-4 py-2 rounded-lg border border-[#1d3557] shadow-[2px_2px_0px_#1d3557]"
                            >
                              Sign In to Unlock
                            </Link>
                            <Link
                              href="/sign-up"
                              className="btn bg-[#a8dadc] hover:bg-[#96c8ca] text-[#1d3557] text-xs font-bold px-4 py-2 rounded-lg border border-[#1d3557] shadow-[2px_2px_0px_#1d3557]"
                            >
                              Create Free Account
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex flex-wrap items-center justify-end p-4 border-t-2 border-[#1d3557] bg-[#eaf5e8] gap-3 shrink-0">
              {pendingLeave && (
                <div className="mr-auto flex flex-wrap items-center gap-2 text-xs font-semibold text-[#1d3557]">
                  <span role="alert">You have unsaved edits. Leave without saving them?</span>
                  <button onClick={() => leave(pendingLeave)} className="btn btn-primary text-xs px-3 py-2">
                    Discard and Leave
                  </button>
                  <button onClick={() => setPendingLeave(null)} className="btn btn-ghost text-xs px-3 py-2">
                    Keep Editing
                  </button>
                </div>
              )}
              {!pendingLeave && onDelete && resume.isSaved && (
                <div className="mr-auto flex flex-wrap items-center gap-2 text-xs font-semibold text-[#1d3557]">
                  {deleteState === null ? (
                    <button
                      onClick={() => setDeletion({ id: resume.id, state: 'confirm' })}
                      className="btn btn-ghost text-xs px-3 py-2 gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  ) : (
                    <>
                      <span role="alert">
                        {deleteState === 'error'
                          ? 'It could not be deleted. Try again?'
                          : 'Delete this résumé, its analysis and its job in Applications permanently?'}
                      </span>
                      <button
                        onClick={handleDelete}
                        disabled={deleteState === 'deleting'}
                        className="btn btn-primary text-xs px-3 py-2"
                      >
                        {deleteState === 'deleting' ? 'Deleting…' : 'Yes, Delete'}
                      </button>
                      <button
                        onClick={() => setDeletion(null)}
                        disabled={deleteState === 'deleting'}
                        className="btn btn-ghost text-xs px-3 py-2"
                      >
                        Keep It
                      </button>
                    </>
                  )}
                </div>
              )}
              {!pendingLeave && onReuse && resume.isSaved && resume.resumeContent.trim() && (
                <button
                  onClick={() => requestLeave('reuse')}
                  className="btn btn-secondary text-xs px-3 py-2 gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Tailor to Another Job
                </button>
              )}
              <button
                onClick={handleClose}
                className="btn btn-primary text-xs px-5 py-2 shadow-[2px_2px_0px_#1d3557]"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
