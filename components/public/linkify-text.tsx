import type { ReactNode } from "react";

const URL_RE = /(https?:\/\/[^\s<>"']+)/g;

function trimTrailingPunctuation(url: string): { url: string; trailing: string } {
  let clean = url;
  let trailing = "";
  while (/[),.;:!?]+$/.test(clean)) {
    const ch = clean.slice(-1);
    clean = clean.slice(0, -1);
    trailing = ch + trailing;
  }
  return { url: clean, trailing };
}

export function LinkifyText({
  text,
  className,
  linkClassName = "text-accent underline-offset-2 hover:underline break-all",
}: {
  text: string;
  className?: string;
  linkClassName?: string;
}) {
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  const re = new RegExp(URL_RE);

  while ((match = re.exec(text)) !== null) {
    const raw = match[1];
    const { url, trailing } = trimTrailingPunctuation(raw);
    const start = match.index;

    if (start > lastIndex) {
      parts.push(text.slice(lastIndex, start));
    }

    if (url) {
      parts.push(
        <a
          key={`${start}-${url}`}
          href={url}
          target="_blank"
          rel="noreferrer noopener"
          className={linkClassName}
        >
          {url}
        </a>,
      );
    } else {
      parts.push(raw);
    }

    if (trailing) parts.push(trailing);
    lastIndex = start + raw.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return <p className={className}>{parts.length > 0 ? parts : text}</p>;
}
