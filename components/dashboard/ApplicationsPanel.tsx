'use client';

import { useState } from 'react';
import { Briefcase, ExternalLink, FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import { ApplicationForm } from '@/components/dashboard/ApplicationForm';
import type { ResumeDetail } from '@/components/dashboard/ResumeDetailModal';
import {
  APPLICATION_STATUSES,
  ApplicationDetails,
  ApplicationStatus,
  STATUS_LABELS,
  isWebAddress,
  needsFollowUp,
  today,
} from '@/lib/applications';

const EMPTY_DETAILS: ApplicationDetails = {
  company: '',
  jobTitle: '',
  jobUrl: '',
  applicationStatus: 'saved',
  appliedOn: '',
  notes: '',
};

function toDetails(record: ResumeDetail): ApplicationDetails {
  return {
    company: record.company ?? '',
    jobTitle: record.jobTitle ?? '',
    jobUrl: record.jobUrl ?? '',
    applicationStatus: record.applicationStatus ?? 'saved',
    appliedOn: record.appliedOn ?? '',
    notes: record.notes ?? '',
  };
}

interface ApplicationRowProps {
  record: ResumeDetail;
  onUpdate: (id: string, details: Partial<ApplicationDetails>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onOpenResume: (id: string) => void;
}

function ApplicationRow({ record, onUpdate, onDelete, onOpenResume }: ApplicationRowProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const details = toDetails(record);
  const hasResume = !!record.resumeContent;
  const heading = details.jobTitle || details.company || record.jobDescription.trim().split('\n')[0] || record.title;

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      console.error('Application update failed:', err);
      setError('That could not be saved. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleStatusChange = (applicationStatus: ApplicationStatus) =>
    run(() =>
      onUpdate(record.id, {
        applicationStatus,
        ...(applicationStatus === 'applied' && !details.appliedOn && { appliedOn: today() }),
      })
    );

  return (
    <li className="card-surface p-4 flex flex-col gap-3" data-testid="application">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-sm text-[#1d3557] truncate">{heading}</h3>
          <p className="text-xs mt-0.5 text-[#457b9d]">
            {[
              details.jobTitle && details.company,
              details.appliedOn
                ? `Applied ${new Date(`${details.appliedOn}T00:00:00`).toLocaleDateString()}`
                : `Added ${record.date}`,
            ]
              .filter(Boolean)
              .join(' • ')}
          </p>
          {needsFollowUp(details, today()) && (
            <p className="text-xs mt-1 font-semibold text-[#c1121f]">Applied over 2 weeks ago. Consider following up.</p>
          )}
        </div>
        <select
          aria-label={`Status of ${heading}`}
          value={details.applicationStatus}
          disabled={busy || isEditing}
          onChange={(e) => handleStatusChange(e.target.value as ApplicationStatus)}
          className="shrink-0 rounded-lg border border-[#1d3557] bg-[#a8dadc]/50 px-2.5 py-1.5 text-xs font-bold text-[#1d3557]"
        >
          {APPLICATION_STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </div>

      {isEditing ? (
        <ApplicationForm
          initial={details}
          submitLabel="Save"
          onCancel={() => setIsEditing(false)}
          onSubmit={async (changes) => {
            await onUpdate(record.id, changes);
            setIsEditing(false);
          }}
        />
      ) : (
        <>
          {details.notes && (
            <p className="text-xs text-[#1d3557] whitespace-pre-wrap break-words">{details.notes}</p>
          )}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-[#1d3557]">
            {hasResume && (
              <button onClick={() => onOpenResume(record.id)} className="inline-flex items-center gap-1 hover:underline cursor-pointer">
                <FileText className="w-3.5 h-3.5" /> Open résumé
              </button>
            )}
            {isWebAddress(details.jobUrl) && (
              <a href={details.jobUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:underline">
                <ExternalLink className="w-3.5 h-3.5" /> View job
              </a>
            )}
            <button onClick={() => setIsEditing(true)} disabled={busy} className="inline-flex items-center gap-1 hover:underline cursor-pointer">
              <Pencil className="w-3.5 h-3.5" /> Edit details
            </button>
            {confirmDelete ? (
              <span className="inline-flex flex-wrap items-center gap-2">
                <span role="alert">
                  {hasResume ? 'Delete this job and its résumé, analysis and cover letter?' : 'Delete this job?'}
                </span>
                <button onClick={() => run(() => onDelete(record.id))} disabled={busy} className="text-[#c1121f] hover:underline cursor-pointer">
                  Yes, delete
                </button>
                <button onClick={() => setConfirmDelete(false)} disabled={busy} className="hover:underline cursor-pointer">
                  Keep it
                </button>
              </span>
            ) : (
              <button onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1 hover:underline cursor-pointer">
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            )}
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="text-xs font-semibold text-[#e63946]">
          {error}
        </p>
      )}
    </li>
  );
}

interface ApplicationsPanelProps {
  records: ResumeDetail[];
  onAdd: (details: ApplicationDetails) => Promise<void>;
  onUpdate: (id: string, details: Partial<ApplicationDetails>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onOpenResume: (id: string) => void;
}

export function ApplicationsPanel({ records, onAdd, onUpdate, onDelete, onOpenResume }: ApplicationsPanelProps) {
  const [filter, setFilter] = useState<ApplicationStatus | 'all'>('all');
  const [isAdding, setIsAdding] = useState(false);

  const statusOf = (record: ResumeDetail) => record.applicationStatus ?? 'saved';
  const visible = filter === 'all' ? records : records.filter((r) => statusOf(r) === filter);
  const filters = [
    { key: 'all' as const, label: 'All', count: records.length },
    ...APPLICATION_STATUSES.map((status) => ({
      key: status,
      label: STATUS_LABELS[status],
      count: records.filter((r) => statusOf(r) === status).length,
    })),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
          {filters.map(({ key, label, count }) => (
            <button
              key={key}
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className={`rounded-full border border-[#1d3557] px-3 py-1 text-xs font-semibold cursor-pointer ${
                filter === key ? 'bg-[#1d3557] text-white' : 'bg-[#f8fdf6] text-[#1d3557]'
              }`}
            >
              {label} ({count})
            </button>
          ))}
        </div>
        {!isAdding && (
          <button onClick={() => setIsAdding(true)} className="btn btn-primary text-xs py-1.5 px-3 gap-1">
            <Plus className="w-3.5 h-3.5" /> Add Job
          </button>
        )}
      </div>

      {isAdding && (
        <div className="card-surface p-4">
          <ApplicationForm
            initial={EMPTY_DETAILS}
            submitLabel="Add Job"
            onCancel={() => setIsAdding(false)}
            onSubmit={async (details) => {
              await onAdd(details);
              setIsAdding(false);
              setFilter('all');
            }}
          />
        </div>
      )}

      {visible.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {visible.map((record) => (
            <ApplicationRow
              key={record.id}
              record={record}
              onUpdate={onUpdate}
              onDelete={onDelete}
              onOpenResume={onOpenResume}
            />
          ))}
        </ul>
      ) : (
        <div className="card-surface p-10 text-center text-[#1d3557]">
          <Briefcase className="w-10 h-10 mx-auto mb-3 text-[#457b9d]" />
          <p className="font-semibold">{records.length ? 'No jobs with this status' : 'No jobs yet'}</p>
          {!records.length && (
            <p className="text-sm mt-1 text-[#457b9d]">
              Jobs you tailor a résumé for appear here. You can also add one yourself.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
