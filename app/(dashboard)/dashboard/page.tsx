'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  Sparkles,
  LogOut,
  Loader2,
  ChevronRight,
  BarChart3,
  Briefcase,
} from 'lucide-react';
import { ROUTES } from '@/lib/constants';
import { ResumeDetailModal, ResumeDetail } from '@/components/dashboard/ResumeDetailModal';
import { ApplicationsPanel } from '@/components/dashboard/ApplicationsPanel';
import type { ApplicationDetails } from '@/lib/applications';
import { TailorResumeCard } from '@/components/dashboard/TailorResumeCard';

// Calls the API and returns its `data`, or throws with the server's message.
async function callApi<T>(url: string, method: string, body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await response.json().catch(() => null);
  if (!response.ok || !json) {
    throw new Error(json?.error || `Request failed with status ${response.status}`);
  }
  return json.data as T;
}

function resumesApi<T>(path = '', method = 'GET', body?: unknown): Promise<T> {
  return callApi<T>(`/api/resumes${path}`, method, body);
}

// The API sends ISO dates; show them in the user's own format.
function withLocalDate(resume: ResumeDetail): ResumeDetail {
  return { ...resume, date: new Date(resume.date).toLocaleDateString() };
}

const TABS = ['resumes', 'tailor', 'applications'] as const;
type Tab = (typeof TABS)[number];

export default function DashboardPage() {
  return (
    <Suspense>
      <Dashboard />
    </Suspense>
  );
}

function Dashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<Tab>(
    TABS.find((tab) => tab === searchParams.get('tab')) ?? 'resumes'
  );
  const [isSigningOut, setIsSigningOut] = useState(false);
  // Everything the user saved: analyses, and jobs added without a resume.
  const [records, setRecords] = useState<ResumeDetail[]>([]);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [selectedResumeId, setSelectedResumeId] = useState<string | null>(null);
  // The saved resume to start the Tailor tab with.
  const [reusedResume, setReusedResume] = useState<ResumeDetail | null>(null);

  useEffect(() => {
    if (status !== 'authenticated') return;
    let cancelled = false;
    resumesApi<ResumeDetail[]>()
      .then((saved) => {
        if (cancelled) return;
        const savedIds = new Set(saved.map((r) => r.id));
        // Keep anything created while the list was still loading.
        setRecords((prev) => [
          ...prev.filter((r) => !savedIds.has(r.id)),
          ...saved.map(withLocalDate),
        ]);
        setLoadState('ready');
      })
      .catch((error) => {
        console.error('Failed to load resumes:', error);
        if (!cancelled) setLoadState('error');
      });
    return () => {
      cancelled = true;
    };
  }, [status, loadAttempt]);

  // redirect unauthenticated users
  if (status === 'unauthenticated') {
    router.replace(ROUTES.signIn);
    return null;
  }

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: 'var(--color-primary)' }} />
      </div>
    );
  }

  const handleSignOut = async () => {
    setIsSigningOut(true);
    await signOut({ callbackUrl: ROUTES.signIn });
  };

  const handleTailorSuccess = async (detail: ResumeDetail) => {
    const saved = withLocalDate(await resumesApi<ResumeDetail>('', 'POST', detail));
    setRecords((prev) => [saved, ...prev.filter((r) => r.id !== saved.id)]);
    return saved;
  };

  const handleSaveJobDescription = async (resumeId: string, updatedJd: string) => {
    await resumesApi(`/${resumeId}`, 'PATCH', { jobDescription: updatedJd });
    setRecords((prev) =>
      prev.map((r) => (r.id === resumeId ? { ...r, jobDescription: updatedJd } : r))
    );
  };

  const generate = async (resumeId: string, document: 'rewrite' | 'cover-letter') => {
    const updated = withLocalDate(await resumesApi<ResumeDetail>(`/${resumeId}/${document}`, 'POST'));
    setRecords((prev) => prev.map((r) => (r.id === resumeId ? updated : r)));
    return updated;
  };

  const handleSaveCoverLetter = async (resumeId: string, coverLetter: string) => {
    await resumesApi(`/${resumeId}`, 'PATCH', { coverLetter });
    setRecords((prev) => prev.map((r) => (r.id === resumeId ? { ...r, coverLetter } : r)));
  };

  const handleSaveTailored = async (resumeId: string, tailoredContent: string) => {
    await resumesApi(`/${resumeId}`, 'PATCH', { tailoredContent });
    setRecords((prev) => prev.map((r) => (r.id === resumeId ? { ...r, tailoredContent } : r)));
  };

  const handleAddApplication = async (details: ApplicationDetails) => {
    const added = withLocalDate(await callApi<ResumeDetail>('/api/applications', 'POST', details));
    setRecords((prev) => [added, ...prev]);
  };

  const handleUpdateApplication = async (id: string, details: Partial<ApplicationDetails>) => {
    const saved = await resumesApi<Partial<ResumeDetail>>(`/${id}`, 'PATCH', details);
    setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, ...saved } : r)));
  };

  const handleReuse = (resume: ResumeDetail) => {
    setSelectedResumeId(null);
    setReusedResume(resume);
    setActiveTab('tailor');
  };

  const handleDelete = async (resumeId: string) => {
    await resumesApi(`/${resumeId}`, 'DELETE');
    setSelectedResumeId((selected) => (selected === resumeId ? null : selected));
    setRecords((prev) => prev.filter((r) => r.id !== resumeId));
  };

  const firstName = session?.user?.name?.split(' ')[0] ?? 'there';
  const resumes = records.filter((r) => r.resumeContent);
  const resumeCount = resumes.length;
  const selectedResume = resumes.find((r) => r.id === selectedResumeId) ?? null;

  const loadStatus = (
    <>
      {loadState === 'loading' && (
        <div className="flex justify-center p-10" role="status" aria-label="Loading your résumés">
          <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--color-primary)' }} />
        </div>
      )}

      {loadState === 'error' && (
        <div className="card-surface p-10 text-center" role="alert">
          <p className="font-semibold" style={{ color: 'var(--color-on-surface)' }}>
            We couldn&apos;t load your résumés
          </p>
          <button
            onClick={() => {
              setLoadState('loading');
              setLoadAttempt((n) => n + 1);
            }}
            className="btn btn-primary text-sm mt-4"
          >
            Try again
          </button>
        </div>
      )}
    </>
  );

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    {
      key: 'resumes',
      label: 'My Résumés',
      icon: <FileText className="w-4 h-4" />,
    },
    {
      key: 'tailor',
      label: 'Tailor Résumé',
      icon: <Sparkles className="w-4 h-4" />,
    },
    {
      key: 'applications',
      label: 'Applications',
      icon: <Briefcase className="w-4 h-4" />,
    },
  ];

  return (
    <div className="flex flex-col gap-8 max-w-3xl mx-auto w-full py-4 px-4 sm:px-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1
            className="text-headline-md"
            style={{ color: 'var(--color-on-surface)' }}
          >
            Hey, {firstName}!
          </h1>
          <p
            className="text-body-md mt-1"
            style={{ color: 'var(--color-text-muted)' }}
          >
            Here&apos;s your résumé command centre.
          </p>
        </div>

        {/* Avatar + logout */}
        <div className="flex items-center gap-3 justify-between">
          {session?.user?.image && (
            <img
              src={session.user.image}
              alt={session.user.name ?? 'User avatar'}
              className="w-9 h-9 rounded-full border-2"
              style={{ borderColor: 'var(--color-outline)' }}
            />
          )}
          <button
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="btn btn-ghost text-sm gap-2"
            id="dashboard-logout-btn"
            style={{ fontSize: '14px', padding: '0.5rem 1rem' }}
          >
            {isSigningOut ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LogOut className="w-4 h-4" />
            )}
            {isSigningOut ? 'Signing out…' : 'Log out'}
          </button>
        </div>
      </div>

      {/* Tab bar */}
      <div
        className="flex rounded-xl  gap-1"
        style={{ backgroundColor: 'var(--color-surface-container)' }}
        role="tablist"
        id="dashboard-tabs"
      >
        {tabs.map((tab) => (
          <button
            key={tab.key}
            role="tab"
            id={`tab-${tab.key}`}
            aria-selected={activeTab === tab.key}
            onClick={() => {
              setReusedResume(null);
              setActiveTab(tab.key);
            }}
            className="relative flex-1 flex items-center justify-center gap-2 py-3 px-1 sm:px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            style={{
              color:
                activeTab === tab.key
                  ? 'var(--color-on-surface)'
                  : 'var(--color-text-muted)',
            }}
          >
            {activeTab === tab.key && (
              <motion.div
                layoutId="active-tab-pill"
                className="absolute inset-0 rounded-lg"
                style={{
                  backgroundColor: 'var(--color-surface)',
                  border: '1px solid var(--color-outline)',
                  boxShadow: 'var(--shadow-sm)',
                }}
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              <span className="hidden sm:inline">{tab.icon}</span>
              {tab.label}
            </span>
          </button>
        ))}
      </div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        {activeTab === 'resumes' && (
          <motion.div
            key="resumes"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-5"
          >
            {/* Stats card */}
            <div className="card-surface p-6">
              <div className="flex items-center gap-4">
                <div
                  className="flex items-center justify-center w-12 h-12 rounded-xl"
                  style={{
                    backgroundColor: 'var(--color-primary)',
                    border: '1px solid var(--color-outline)',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  <BarChart3 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p
                    className="text-label-sm"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    Tailored Résumés
                  </p>
                  <p
                    className="text-headline-md"
                    style={{ color: 'var(--color-on-surface)' }}
                  >
                    {loadState === 'ready' ? resumeCount : '–'}
                  </p>
                </div>
              </div>
            </div>

            {/* Resume list */}
            <div className="flex flex-col gap-3">
              {resumes.map((resume, i) => (
                <motion.div
                  key={resume.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07 }}
                  onClick={() => setSelectedResumeId(resume.id)}
                  className="card-surface p-4 flex items-center justify-between hover:cursor-pointer group hover:translate-y-[-1px] transition-all"
                  id={`resume-card-${resume.id}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 rounded-lg bg-[#dceedd] border border-[#1d3557] text-[#1d3557] group-hover:bg-[#a8dadc] transition-colors">
                      <FileText className="w-5 h-5 shrink-0" />
                    </div>
                    <div className="min-w-0">
                      <p
                        className="font-semibold text-sm truncate"
                        style={{ color: 'var(--color-on-surface)' }}
                      >
                        {resume.title}
                      </p>
                      <p
                        className="text-xs mt-0.5"
                        style={{ color: 'var(--color-text-muted)' }}
                      >
                        {resume.date} • {resume.fileName}
                      </p>
                      {resume.jobDescription.trim() && (
                        <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--color-text-muted)' }}>
                          Job:{' '}
                          {[resume.jobTitle, resume.company].filter(Boolean).join(', ') ||
                            resume.jobDescription.trim().split('\n')[0]}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <ChevronRight
                      className="w-4 h-4 group-hover:translate-x-0.5 transition-transform"
                      style={{ color: 'var(--color-text-muted)' }}
                    />
                  </div>
                </motion.div>
              ))}
            </div>

            {loadStatus}

            {loadState === 'ready' && resumeCount === 0 && (
              <div className="card-surface p-10 text-center">
                <FileText
                  className="w-10 h-10 mx-auto mb-3"
                  style={{ color: 'var(--color-text-muted)' }}
                />
                <p
                  className="font-semibold"
                  style={{ color: 'var(--color-on-surface)' }}
                >
                  No résumés yet
                </p>
                <p
                  className="text-sm mt-1"
                  style={{ color: 'var(--color-text-muted)' }}
                >
                  Switch to the &quot;Tailor Résumé&quot; tab to create your first one.
                </p>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'applications' && (
          <motion.div
            key="applications"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
          >
            {loadState === 'ready' ? (
              <ApplicationsPanel
                records={records}
                onAdd={handleAddApplication}
                onUpdate={handleUpdateApplication}
                onDelete={handleDelete}
                onOpenResume={setSelectedResumeId}
              />
            ) : (
              loadStatus
            )}
          </motion.div>
        )}

        {activeTab === 'tailor' && (
          <motion.div
            key="tailor"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col items-center gap-6"
          >
            <TailorResumeCard
              onTailorSuccess={handleTailorSuccess}
              onSaveJobDescription={handleSaveJobDescription}
              onRewrite={(id) => generate(id, 'rewrite')}
              onWriteCoverLetter={(id) => generate(id, 'cover-letter')}
              onSaveCoverLetter={handleSaveCoverLetter}
              onSaveTailored={handleSaveTailored}
              onDelete={handleDelete}
              savedResumes={resumes}
              initialSavedResume={reusedResume}
            />

            {/* Quick stats footer */}
            {loadState === 'ready' && <div
              className="flex items-center gap-2 text-xs font-medium px-4 py-2 rounded-full"
              style={{
                backgroundColor: 'var(--color-surface-container)',
                color: 'var(--color-text-muted)',
                border: '1px solid var(--color-outline-variant)',
              }}
            >
              <FileText className="w-3.5 h-3.5" />
              You&apos;ve created {resumeCount} tailored{' '}
              {resumeCount === 1 ? 'résumé' : 'résumés'} so far
            </div>}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Resume Detail Modal */}
      <ResumeDetailModal
        resume={selectedResume}
        isOpen={!!selectedResume}
        onClose={() => setSelectedResumeId(null)}
        onSaveJobDescription={handleSaveJobDescription}
        onRewrite={async (id) => {
          await generate(id, 'rewrite');
        }}
        onWriteCoverLetter={async (id) => {
          await generate(id, 'cover-letter');
        }}
        onSaveCoverLetter={handleSaveCoverLetter}
        onSaveTailored={handleSaveTailored}
        onReuse={handleReuse}
        onDelete={handleDelete}
      />
    </div>
  );
}
