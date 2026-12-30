'use client';

import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useForm } from 'react-hook-form';
import { CgNotes } from 'react-icons/cg';
import { FileText, X, Sparkles, Loader2, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { isWebAddress } from '@/lib/applications';
import { clearExtensionHandoff, ExtensionHandoff, requestExtensionHandoff } from '@/lib/extensionHandoff';
import { extractCVText } from '@/lib/extractCVText';
import { Card } from '@/components/lightswind/card';
import { ResumeDetailModal, ResumeDetail } from '@/components/dashboard/ResumeDetailModal';
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/lightswind/form';
import { Textarea } from '@/components/lightswind/textarea';
import { Button } from '@/components/lightswind/button';

interface ResumeTailorFormData {
  resumeFile: File | null;
  jobDescription: string;
}

interface TailorResumeCardProps {
  // Stores a finished analysis and returns the stored record.
  onTailorSuccess?: (detail: ResumeDetail) => Promise<ResumeDetail>;
  onSaveJobDescription?: (resumeId: string, updatedJd: string) => Promise<void>;
  // Rewrites a stored resume and returns the updated record.
  onRewrite?: (resumeId: string) => Promise<ResumeDetail>;
  onWriteCoverLetter?: (resumeId: string) => Promise<ResumeDetail>;
  onSaveCoverLetter?: (resumeId: string, coverLetter: string) => Promise<void>;
  onSaveTailored?: (resumeId: string, tailoredContent: string) => Promise<void>;
  onDelete?: (resumeId: string) => Promise<void>;
  // Stored analyses whose resume can be used again, newest first.
  savedResumes?: ResumeDetail[];
  // Selected when the card first appears.
  initialSavedResume?: ResumeDetail | null;
  className?: string;
}

export function TailorResumeCard({
  onTailorSuccess,
  onSaveJobDescription,
  onRewrite,
  onWriteCoverLetter,
  onSaveCoverLetter,
  onSaveTailored,
  onDelete,
  savedResumes,
  initialSavedResume = null,
  className,
}: TailorResumeCardProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  // A stored resume picked instead of a file.
  const [savedResume, setSavedResume] = useState<ResumeDetail | null>(initialSavedResume);
  const [cvText, setCvText] = useState(initialSavedResume?.resumeContent ?? '');
  const [jobUrl, setJobUrl] = useState('');
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [resumeDetail, setResumeDetail] = useState<ResumeDetail | null>(null);
  const { data: session } = useSession();
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Identifies the latest file choice, so a slow read of an earlier file is ignored.
  const fileSelectionRef = useRef(0);

  const form = useForm<ResumeTailorFormData>({
    defaultValues: {
      resumeFile: null,
      jobDescription: '',
    },
  });

  // The same resume is stored once per job, so offer each distinct text only once.
  const reusableResumes = useMemo(() => {
    const byText = new Map<string, ResumeDetail>();
    for (const resume of savedResumes ?? []) {
      const text = resume.resumeContent.trim();
      if (text && !byText.has(text)) byText.set(text, resume);
    }
    return [...byText.values()];
  }, [savedResumes]);

  const chosen = selectedFile
    ? { name: selectedFile.name, detail: `${(selectedFile.size / 1024).toFixed(1)} KB` }
    : savedResume && {
        name: savedResume.fileName || savedResume.title,
        detail: `Saved résumé from ${savedResume.date}`,
      };

  const handleFileSelect = async (file: File) => {
    const selection = ++fileSelectionRef.current;
    setSavedResume(null);
    setSelectedFile(file);
    setCvText('');
    setFormError('');
    setIsReadingFile(true);
    form.setValue('resumeFile', file, { shouldValidate: true });
    try {
      const text = await extractCVText(file);
      if (selection === fileSelectionRef.current) setCvText(text);
    } catch (error) {
      console.error('[TailorResumeCard] Error extracting CV text:', error);
      if (selection === fileSelectionRef.current) {
        clearFile();
        setFormError(error instanceof Error ? error.message : 'We could not read this file.');
      }
    } finally {
      if (selection === fileSelectionRef.current) setIsReadingFile(false);
    }
  };

  const clearFile = () => {
    setSavedResume(null);
    setSelectedFile(null);
    setCvText('');
    form.setValue('resumeFile', null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const resetFile = () => {
    fileSelectionRef.current++;
    setIsReadingFile(false);
    setFormError('');
    clearFile();
  };

  const handleRemoveFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    resetFile();
  };

  const selectSavedResume = (resume: ResumeDetail) => {
    resetFile();
    setSavedResume(resume);
    setCvText(resume.resumeContent);
  };

  const fillFromExtension = useEffectEvent((handoff: ExtensionHandoff) => {
    form.setValue('jobDescription', handoff.jobDescription);
    setJobUrl(handoff.jobUrl);
    if (handoff.file) handleFileSelect(handoff.file);
  });

  const startsWithSavedResume = initialSavedResume !== null;
  useEffect(() => {
    if (startsWithSavedResume) return;
    return requestExtensionHandoff((handoff) => fillFromExtension(handoff));
  }, [startsWithSavedResume]);

  const closeModal = () => {
    setIsModalOpen(false);
    setResumeDetail(null);
  };

  // The modal may have been closed or reused while the request ran, so match on the id.
  const updateOpenResume = (id: string, changes: Partial<ResumeDetail>) =>
    setResumeDetail((open) => (open?.id === id ? { ...open, ...changes } : open));

  const handleSaveJd = onSaveJobDescription && (async (id: string, jobDescription: string) => {
    await onSaveJobDescription(id, jobDescription);
    updateOpenResume(id, { jobDescription });
  });

  const handleRewrite = onRewrite && (async (id: string) => {
    updateOpenResume(id, await onRewrite(id));
  });

  const handleWriteCoverLetter = onWriteCoverLetter && (async (id: string) => {
    updateOpenResume(id, await onWriteCoverLetter(id));
  });

  const handleSaveCoverLetter = onSaveCoverLetter && (async (id: string, coverLetter: string) => {
    await onSaveCoverLetter(id, coverLetter);
    updateOpenResume(id, { coverLetter });
  });

  const handleSaveTailored = onSaveTailored && (async (id: string, tailoredContent: string) => {
    await onSaveTailored(id, tailoredContent);
    updateOpenResume(id, { tailoredContent });
  });

  const handleReuse = (resume: ResumeDetail) => {
    closeModal();
    selectSavedResume(resume);
    form.setValue('jobDescription', '');
    setJobUrl('');
  };

  const handleDelete = onDelete && (async (id: string) => {
    await onDelete(id);
    closeModal();
  });

  const onSubmit = async (data: ResumeTailorFormData) => {
    if (!cvText) {
      setFormError(reusableResumes.length > 0 ? 'Please upload or choose your résumé first.' : 'Please upload your résumé first.');
      return;
    }
    if (!data.jobDescription.trim()) {
      setFormError('Please paste the job description.');
      return;
    }
    if (jobUrl.trim() && !isWebAddress(jobUrl.trim())) {
      setFormError('The job link must start with http:// or https://');
      return;
    }
    setFormError('');
    setIsSubmitting(true);
    clearExtensionHandoff();

    const initialDetail: ResumeDetail = {
      id: 'tailored-' + Date.now(),
      title: chosen ? `Tailored: ${chosen.name.replace(/\.[^/.]+$/, '')}` : 'AI Tailored Résumé',
      date: new Date().toLocaleDateString(),
      score: null,
      fileName: selectedFile?.name ?? savedResume?.fileName ?? '',
      resumeContent: cvText,
      jobDescription: data.jobDescription,
      jobUrl: jobUrl.trim(),
      aiRecommendations: [],
      aiAnalysis: '',
      isVerified: !!session,
      isLoading: true,
    };
    setResumeDetail(initialDetail);
    setIsModalOpen(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cvData: { content: cvText },
          jobData: { description: data.jobDescription },
        }),
      });

      const aiResult = await response.json().catch(() => null);
      if (!response.ok || !aiResult) {
        throw new Error(aiResult?.error || 'The analysis could not be completed. Please try again.');
      }

      const formattedDetail: ResumeDetail = {
        ...initialDetail,
        score: aiResult.score ?? null,
        aiRecommendations: aiResult.recommendations || [],
        aiAnalysis: aiResult.analysis || '',
        keywords: aiResult.keywords || [],
        company: aiResult.company || '',
        jobTitle: aiResult.jobTitle || '',
        isVerified: aiResult.isVerified ?? !!session,
        isLoading: false,
      };

      setResumeDetail(formattedDetail);
      setIsSuccess(true);
      if (onTailorSuccess) {
        try {
          setResumeDetail(await onTailorSuccess(formattedDetail));
        } catch (error) {
          console.error('Error saving analysis:', error);
          setResumeDetail({
            ...formattedDetail,
            saveError: 'Your analysis is ready, but it could not be saved to your account. Copy anything you need before closing.',
          });
        }
      }
    } catch (error) {
      console.error('Error fetching AI suggestions:', error);
      setResumeDetail({
        ...initialDetail,
        error: error instanceof Error ? error.message : 'Network error. Please try again.',
        isLoading: false,
      });
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setIsSuccess(false), 4000);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const values = form.getValues();
    const currentJd = values.jobDescription || form.watch('jobDescription') || '';
    onSubmit({ ...values, jobDescription: currentJd });
  };

  return (
    <Card className={cn("card-surface p-6 flex flex-col gap-4 bg-[#f1faee] border-2 border-[#1d3557] rounded-xl shadow-[6px_6px_0px_#1d3557] w-full max-w-xl mx-auto", className)}>
      <div className="flex items-center gap-3 pb-3 border-b border-[#1d3557]/15">
        <div className="w-10 h-10 rounded-xl bg-[#e63946] border border-[#1d3557] text-white flex items-center justify-center shadow-[2px_2px_0px_#1d3557]">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#1d3557]">Tailor Your Résumé</h2>
          <p className="text-xs text-[#457b9d] font-medium">
            Upload your résumé and paste a job description for instant AI matching.
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={handleFormSubmit} className="flex flex-col gap-5">
          {/* Drop zone field */}
          <FormField
            control={form.control}
            name="resumeFile"
            render={() => (
              <FormItem className="space-y-1.5">
                <FormLabel className="text-label-sm text-left block text-[#1d3557] font-bold tracking-wider">
                  Upload Résumé
                </FormLabel>
                <FormControl>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) handleFileSelect(file);
                    }}
                    className={`relative rounded-lg border-2 border-dashed flex flex-col items-center justify-center gap-3 py-8 px-4 cursor-pointer transition-all duration-200 ${
                      isDragging
                        ? 'border-[#e63946] bg-[#e63946]/10 scale-[1.01]'
                        : 'border-[#1d3557] bg-[#f8fdf6] hover:border-[#e63946] hover:bg-[#a8dadc]/10'
                    }`}
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept=".pdf,.docx,.txt"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileSelect(file);
                      }}
                    />

                    {chosen ? (
                      <div className="flex items-center gap-3 w-full p-2.5 bg-[#f1faee] rounded-lg border border-[#1d3557] shadow-[2px_2px_0px_#1d3557]">
                        <div className="w-9 h-9 rounded-lg bg-[#e63946]/15 text-[#e63946] flex items-center justify-center shrink-0 border border-[#1d3557]">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="flex flex-col min-w-0 flex-1 text-left">
                          <span className="text-sm font-semibold truncate text-[#1d3557]">
                            {chosen.name}
                          </span>
                          <span className="text-xs text-[#457b9d] font-medium">
                            {chosen.detail}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleRemoveFile}
                          className="p-1 rounded-md hover:bg-[#e63946]/20 text-[#1d3557] transition-colors"
                          title="Remove file"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center text-xl text-[#1d3557] border border-[#1d3557]"
                          style={{ background: '#a8dadc' }}
                        >
                          <CgNotes />
                        </div>
                        <p className="text-body-md text-center text-[#1d3557] font-medium">
                          Drop your résumé here, or{' '}
                          <span className="text-[#e63946] font-bold underline">browse</span>
                        </p>
                        <span className="text-label-sm text-[#457b9d] font-medium">
                          PDF, DOCX, TXT up to 5MB
                        </span>
                      </>
                    )}
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Saved resume picker */}
          {reusableResumes.length > 0 && (
            <div className="space-y-1.5 text-left">
              <label htmlFor="saved-resume" className="text-sm block text-[#1d3557] font-bold tracking-wider">
                Or use a saved résumé
              </label>
              <select
                id="saved-resume"
                value={reusableResumes.find((r) => r.resumeContent.trim() === savedResume?.resumeContent.trim())?.id ?? ''}
                onChange={(e) => {
                  const resume = reusableResumes.find((r) => r.id === e.target.value);
                  if (resume) selectSavedResume(resume);
                  else resetFile();
                }}
                className="w-full rounded-lg border border-[#1d3557] bg-[#f8fdf6] px-3 py-2.5 text-sm text-[#1d3557] outline-none focus:border-[#e63946]"
              >
                <option value="">Choose a résumé</option>
                {reusableResumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.fileName || r.title} ({r.date})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Job description field */}
          <FormField
            control={form.control}
            name="jobDescription"
            render={({ field }) => (
              <FormItem className="space-y-1.5">
                <FormLabel className="text-label-sm text-left block text-[#1d3557] font-bold tracking-wider">
                  Job description
                </FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Paste the job description here..."
                    className="h-28 min-h-[100px] resize-none rounded-lg text-sm bg-[#f8fdf6] text-[#1d3557] border-[#1d3557] focus:border-[#e63946] placeholder:text-[#457b9d]"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Job link, kept for the application tracker */}
          {onTailorSuccess && (
            <div className="space-y-1.5 text-left">
              <label htmlFor="job-link" className="text-sm block text-[#1d3557] font-bold tracking-wider">
                Job link (optional)
              </label>
              <input
                id="job-link"
                inputMode="url"
                placeholder="https://"
                maxLength={2000}
                value={jobUrl}
                onChange={(e) => setJobUrl(e.target.value)}
                className="w-full rounded-lg border border-[#1d3557] bg-[#f8fdf6] px-3 py-2.5 text-sm text-[#1d3557] outline-none focus:border-[#e63946] placeholder:text-[#457b9d]"
              />
            </div>
          )}

          {formError && (
            <p role="alert" className="text-sm font-semibold text-[#e63946] text-left">
              {formError}
            </p>
          )}

          {/* Tailor button */}
          <Button
            type="submit"
            disabled={isSubmitting || isReadingFile}
            className="w-full h-12 bg-[#e63946] hover:bg-[#d32f3c] text-white border border-[#1d3557] shadow-[3px_3px_0px_#1d3557] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_#1d3557] rounded-lg font-bold flex items-center justify-center gap-2 transition-all cursor-pointer text-base"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Tailoring Résumé...
              </>
            ) : isReadingFile ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Reading File...
              </>
            ) : isSuccess ? (
              <>
                <CheckCircle2 className="w-5 h-5 text-white" />
                Résumé Tailored Successfully!
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                Tailor Résumé
              </>
            )}
          </Button>
        </form>
      </Form>
      
      {/* AI Suggestions Modal */}
      <ResumeDetailModal
        resume={resumeDetail}
        isOpen={isModalOpen}
        onClose={closeModal}
        onSaveJobDescription={handleSaveJd}
        onRewrite={handleRewrite}
        onWriteCoverLetter={handleWriteCoverLetter}
        onSaveCoverLetter={handleSaveCoverLetter}
        onSaveTailored={handleSaveTailored}
        onReuse={handleReuse}
        onDelete={handleDelete}
      />
    </Card>
  );
}
