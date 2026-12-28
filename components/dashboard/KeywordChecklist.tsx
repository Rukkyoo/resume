import { Check, X } from 'lucide-react';
import { hasKeyword, JobKeyword } from '@/lib/keywords';

interface KeywordChecklistProps {
  keywords: JobKeyword[];
  resumeText: string;
  tailoredText?: string;
}

export function KeywordChecklist({ keywords, resumeText, tailoredText }: KeywordChecklistProps) {
  const matched = keywords.filter((k) => hasKeyword(resumeText, k));
  const missing = keywords.filter((k) => !hasKeyword(resumeText, k));
  const tailoredCount = tailoredText ? keywords.filter((k) => hasKeyword(tailoredText, k)).length : null;

  const groups = [
    { title: 'In your résumé', items: matched, found: true },
    { title: 'Missing', items: missing, found: false },
  ];

  return (
    <section
      aria-labelledby="keyword-checklist-heading"
      className="rounded-xl border-2 border-[#1d3557] bg-white p-5 shadow-[4px_4px_0px_#1d3557]"
    >
      <div className="pb-3 border-b border-[#1d3557]/15 mb-4">
        <h3 id="keyword-checklist-heading" className="font-bold text-[#1d3557] text-base">
          Keyword Checklist
        </h3>
        <p className="text-xs text-[#457b9d]">
          Your résumé mentions {matched.length} of {keywords.length} key terms from the job description.
          {tailoredCount !== null && ` The tailored version mentions ${tailoredCount}.`}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {groups.map(({ title, items, found }) => (
          <div key={title}>
            <h4 className="mb-2 text-xs font-bold text-[#1d3557]">
              {title} ({items.length})
            </h4>
            {items.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {items.map(({ term }) => (
                  <li
                    key={term}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium text-[#1d3557] ${
                      found ? 'border-[#1d3557]/40 bg-[#a8dadc]/50' : 'border-[#e63946]/50 bg-[#e63946]/5'
                    }`}
                  >
                    {found ? (
                      <Check className="w-3 h-3" aria-hidden />
                    ) : (
                      <X className="w-3 h-3 text-[#e63946]" aria-hidden />
                    )}
                    {term}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#457b9d]">None</p>
            )}
          </div>
        ))}
      </div>

      {missing.length > 0 && (
        <p className="mt-4 text-xs font-medium text-[#457b9d]">
          Add a missing term only if you really have that skill or experience.
        </p>
      )}
    </section>
  );
}
