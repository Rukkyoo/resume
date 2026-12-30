'use client';

import { useMemo, useState } from 'react';
import { LinkOrText } from '@/components/dashboard/TextWithLinks';
import { splitLinks, withoutLinkAddresses } from '@/lib/links';
import { parseResumeMarkdown, ResumeBlock } from '@/lib/resumeMarkdown';
import { compareTexts, TextRange } from '@/lib/textDiff';

const BLOCK_STYLES: Record<ResumeBlock['type'], string> = {
  name: 'text-base font-bold',
  section: 'text-sm font-bold pt-3 pb-1 border-b border-[#1d3557]/15',
  entry: 'font-bold pt-1.5',
  bullet: 'pl-4 relative before:content-["•"] before:absolute before:left-1 before:text-[#e63946]',
  text: '',
  paragraph: '',
};

const COLUMN_CLASS =
  'bg-[#f8fdf6] border border-[#1d3557]/20 rounded-lg p-3.5 text-xs text-[#1d3557] leading-relaxed max-h-[420px] overflow-y-auto';
const ADDED_CLASS = 'rounded-sm bg-[#a8dadc]/70 text-inherit underline decoration-[#1d3557]/50 underline-offset-2';
const REMOVED_CLASS = 'rounded-sm bg-[#e63946]/15 text-inherit line-through decoration-[#e63946]/60';

interface MarkedTextProps {
  text: string;
  // Where `text` starts within the full text that the ranges refer to.
  offset?: number;
  ranges: TextRange[];
  className: string;
}

function MarkedText({ text, offset = 0, ranges, className }: MarkedTextProps) {
  const parts: React.ReactNode[] = [];
  let position = 0;
  for (const range of ranges) {
    const start = Math.max(range.start - offset, position);
    const end = Math.min(range.end - offset, text.length);
    if (start >= end) continue;
    parts.push(text.slice(position, start), <mark key={start} className={className}>{text.slice(start, end)}</mark>);
    position = end;
  }
  return <>{parts}{text.slice(position)}</>;
}

// Joins the visible text of all blocks, and records where each run starts in it.
function layOut(blocks: ResumeBlock[]) {
  let text = '';
  const offsets = blocks.map((block) => {
    const starts = block.runs.map((run) => {
      const start = text.length;
      text += run.text;
      return start;
    });
    text += '\n';
    return starts;
  });
  return { text, offsets };
}

interface ResumePreviewProps {
  markdown: string;
  ranges?: TextRange[];
}

export function ResumePreview({ markdown, ranges = [] }: ResumePreviewProps) {
  const blocks = parseResumeMarkdown(markdown);
  const { offsets } = layOut(blocks);
  return (
    <div className={COLUMN_CLASS} data-lenis-prevent tabIndex={0} data-testid="tailored-resume">
      <div className="space-y-1">
        {blocks.map((block, i) => (
          <p key={i} className={BLOCK_STYLES[block.type]}>
            {block.runs.map((run, j) => {
              const text = (
                <LinkOrText key={j} link={run.link}>
                  <MarkedText text={run.text} offset={offsets[i][j]} ranges={ranges} className={ADDED_CLASS} />
                </LinkOrText>
              );
              return run.bold ? <strong key={j}>{text}</strong> : text;
            })}
          </p>
        ))}
      </div>
    </div>
  );
}

interface OriginalTextProps {
  text: string;
  ranges: TextRange[];
}

function OriginalText({ text, ranges }: OriginalTextProps) {
  const parts = splitLinks(text);
  return parts.map((part, i) => (
    <LinkOrText key={i} link={part.link}>
      <MarkedText
        text={part.text}
        offset={parts.slice(0, i).reduce((length, previous) => length + previous.text.length, 0)}
        ranges={ranges}
        className={REMOVED_CLASS}
      />
    </LinkOrText>
  ));
}

interface ResumeComparisonProps {
  original: string;
  // The tailored resume, in markdown.
  tailored: string;
}

export function ResumeComparison({ original, tailored }: ResumeComparisonProps) {
  const [showChanges, setShowChanges] = useState(true);
  const changes = useMemo(
    () => compareTexts(withoutLinkAddresses(original), layOut(parseResumeMarkdown(tailored)).text),
    [original, tailored]
  );

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#1d3557]">
        <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={showChanges}
            onChange={(e) => setShowChanges(e.target.checked)}
            className="accent-[#e63946]"
          />
          Highlight changes
        </label>
        {showChanges && (
          <span>
            <mark className={REMOVED_CLASS}>Removed</mark> and <mark className={ADDED_CLASS}>new</mark> wording.
            Text that only moved is not marked.
          </span>
        )}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="min-w-0">
          <h4 className="mb-2 text-xs font-bold text-[#1d3557]">Before</h4>
          <div className={`${COLUMN_CLASS} whitespace-pre-wrap`} data-lenis-prevent tabIndex={0} data-testid="original-resume">
            <OriginalText text={original} ranges={showChanges ? changes.removed : []} />
          </div>
        </div>
        <div className="min-w-0">
          <h4 className="mb-2 text-xs font-bold text-[#1d3557]">After</h4>
          <ResumePreview markdown={tailored} ranges={showChanges ? changes.added : []} />
        </div>
      </div>
    </div>
  );
}
