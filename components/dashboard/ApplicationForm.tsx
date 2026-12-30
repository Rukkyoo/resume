'use client';

import { useId, useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  APPLICATION_STATUSES,
  ApplicationDetails,
  ApplicationStatus,
  STATUS_LABELS,
  isWebAddress,
  today,
} from '@/lib/applications';

interface ApplicationFormProps {
  initial: ApplicationDetails;
  submitLabel: string;
  onSubmit: (details: ApplicationDetails) => Promise<void>;
  onCancel: () => void;
}

const LABEL_CLASS = 'mb-1 block text-xs font-bold text-[#1d3557]';

export function ApplicationForm({ initial, submitLabel, onSubmit, onCancel }: ApplicationFormProps) {
  const [details, setDetails] = useState(initial);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const id = useId();

  const update = (changes: Partial<ApplicationDetails>) => setDetails((prev) => ({ ...prev, ...changes }));

  const handleStatusChange = (applicationStatus: ApplicationStatus) =>
    update({
      applicationStatus,
      ...(applicationStatus === 'applied' && !details.appliedOn && { appliedOn: today() }),
    });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!details.jobTitle.trim() && !details.company.trim()) {
      setError('Please enter a job title or company.');
      return;
    }
    if (details.jobUrl.trim() && !isWebAddress(details.jobUrl.trim())) {
      setError('The job link must start with http:// or https://');
      return;
    }
    setError('');
    setIsSaving(true);
    try {
      await onSubmit(details);
    } catch (err) {
      console.error('Failed to save application:', err);
      setError(err instanceof Error ? err.message : 'It could not be saved. Please try again.');
      setIsSaving(false);
    }
  };

  const textField = (field: 'jobTitle' | 'company' | 'jobUrl', label: string, maxLength: number) => (
    <div>
      <label htmlFor={`${id}-${field}`} className={LABEL_CLASS}>
        {label}
      </label>
      <input
        id={`${id}-${field}`}
        className="input-field text-sm"
        inputMode={field === 'jobUrl' ? 'url' : undefined}
        placeholder={field === 'jobUrl' ? 'https://' : undefined}
        maxLength={maxLength}
        value={details[field]}
        onChange={(e) => update({ [field]: e.target.value })}
      />
    </div>
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
      <div className="grid sm:grid-cols-2 gap-3">
        {textField('jobTitle', 'Job title', 200)}
        {textField('company', 'Company', 200)}
        <div>
          <label htmlFor={`${id}-status`} className={LABEL_CLASS}>
            Status
          </label>
          <select
            id={`${id}-status`}
            className="input-field text-sm"
            value={details.applicationStatus}
            onChange={(e) => handleStatusChange(e.target.value as ApplicationStatus)}
          >
            {APPLICATION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-applied`} className={LABEL_CLASS}>
            Date applied
          </label>
          <input
            id={`${id}-applied`}
            type="date"
            className="input-field text-sm"
            value={details.appliedOn}
            onChange={(e) => update({ appliedOn: e.target.value })}
          />
        </div>
      </div>
      {textField('jobUrl', 'Job link', 2000)}
      <div>
        <label htmlFor={`${id}-notes`} className={LABEL_CLASS}>
          Notes
        </label>
        <textarea
          id={`${id}-notes`}
          className="input-field text-sm"
          rows={3}
          maxLength={5000}
          value={details.notes}
          onChange={(e) => update({ notes: e.target.value })}
        />
      </div>

      {error && (
        <p role="alert" className="text-xs font-semibold text-[#e63946]">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={isSaving} className="btn btn-primary text-xs py-1.5 px-3 gap-1">
          {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {submitLabel}
        </button>
        <button type="button" onClick={onCancel} disabled={isSaving} className="btn btn-ghost text-xs py-1.5 px-3">
          Cancel
        </button>
      </div>
    </form>
  );
}
