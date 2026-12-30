import { splitLinks } from '@/lib/links';

interface LinkOrTextProps {
  link?: string;
  children: React.ReactNode;
}

export function LinkOrText({ link, children }: LinkOrTextProps) {
  if (!link) return <>{children}</>;
  return (
    <a href={link} title={link} target="_blank" rel="noopener noreferrer" className="text-[#1d5fa8] underline underline-offset-2">
      {children}
    </a>
  );
}

// Shows resume text with its links clickable.
export function TextWithLinks({ text }: { text: string }) {
  return splitLinks(text).map((part, i) => (
    <LinkOrText key={i} link={part.link}>
      {part.text}
    </LinkOrText>
  ));
}
