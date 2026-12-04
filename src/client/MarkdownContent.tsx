import { marked } from 'marked';
import { useEffect, useRef, useState } from 'react';

export type Heading = { id: string; text: string; level: number };

export function TableOfContents({ headings }: { headings: Heading[] }) {
  const [active, setActive] = useState('');

  useEffect(() => {
    if (!headings.length || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]?.target.id) setActive(visible[0].target.id);
    }, { rootMargin: '-88px 0px -72% 0px' });
    headings.forEach(({ id }) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [headings]);

  return <aside className="toc"><div className="toc-title">On this page</div><nav aria-label="Table of contents">{headings.map((heading) => <a aria-current={active === heading.id ? 'location' : undefined} className={`toc-level-${heading.level}`} href={`#${heading.id}`} key={heading.id}>{heading.text}</a>)}</nav></aside>;
}

export const slugifyHeading = (text: string) => text
  .toLowerCase()
  .replace(/<[^>]+>/g, '')
  .replace(/&amp;/g, 'and')
  .replace(/&[^;]+;/g, '')
  .replace(/[^\p{L}\p{N}\s-]/gu, '')
  .trim()
  .replace(/\s+/g, '-');

const escapeHtml = (text: string) => text
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const decodeHtml = (text: string) => text
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'")
  .replace(/&amp;/g, '&');

function highlightCode(source: string, language: string) {
  const patterns = language === 'yaml' || language === 'yml'
    ? /#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|^\s*[\w-]+(?=:)|\b(?:true|false|null|yes|no)\b/gim
    : language === 'json'
      ? /"(?:\\.|[^"\\])*"(?=\s*:)|"(?:\\.|[^"\\])*"|\b(?:true|false|null)\b|-?\b\d+(?:\.\d+)?\b/g
      : language === 'bash' || language === 'sh' || language === 'shell'
        ? /#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|^\s*(?:npm|node|git|cd|mkdir|echo|docker|npx)\b/gm
        : /\b(?:const|let|var|function|return|export|import|from|async|await|if|else|throw|new|class|type|interface|true|false|null)\b|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/g;
  const tokenClass = (token: string) => {
    if (token.startsWith('#')) return 'token-comment';
    if (/^["'`]/.test(token)) return language === 'json' && token.endsWith(':') ? 'token-key' : 'token-string';
    if (/^\s*[\w-]+$/.test(token) && (language === 'yaml' || language === 'yml')) return 'token-key';
    if (/^(true|false|null|yes|no)$/i.test(token) || /^-?\d/.test(token)) return 'token-literal';
    if (/^(npm|node|git|cd|mkdir|echo|docker|npx)$/.test(token)) return 'token-command';
    return 'token-keyword';
  };
  let html = '';
  let cursor = 0;
  for (const match of source.matchAll(patterns)) {
    const token = match[0];
    const index = match.index ?? 0;
    html += escapeHtml(source.slice(cursor, index));
    html += `<span class="${tokenClass(token)}">${escapeHtml(token)}</span>`;
    cursor = index + token.length;
  }
  html += escapeHtml(source.slice(cursor));
  return html;
}

export function parseMarkdown(markdown: string) {
  const headings: Heading[] = [];
  const filenames = Array.from(markdown.matchAll(/^```[\w-]+(?:\s+title=(?:"([^"]+)"|'([^']+)'|([^\s]+)))?[ \t]*$/gm), (match) => match[1] ?? match[2] ?? match[3] ?? '');
  let codeBlockIndex = 0;
  const rawHtml = marked.parse(markdown, { async: false, gfm: true }) as string;
  const usedIds = new Map<string, number>();
  const html = rawHtml
    .replace(/<h([1-4])>(.*?)<\/h\1>/g, (_match, level: string, inner: string) => {
      const text = inner.replace(/<[^>]+>/g, '');
      const base = slugifyHeading(text) || 'section';
      const occurrence = usedIds.get(base) ?? 0;
      usedIds.set(base, occurrence + 1);
      const id = occurrence === 0 ? base : `${base}-${occurrence}`;
      headings.push({ id, text, level: Number(level) });
      return `<h${level} id="${id}"><a class="heading-anchor" href="#${id}" aria-label="Link to ${text}">#</a>${inner}</h${level}>`;
    })
    .replace(/<pre><code(?: class="language-([^"]+)")?>([\s\S]*?)<\/code><\/pre>/g, (_match, language = 'text', code: string) => {
      const escapedLanguage = escapeHtml(language);
      const filename = filenames[codeBlockIndex++] ?? '';
      const highlighted = highlightCode(decodeHtml(code), language);
      return `<div class="code-frame"><div class="code-toolbar"><span>${escapedLanguage.toUpperCase()}</span>${filename ? `<span class="code-filename">${escapeHtml(filename)}</span>` : ''}<button type="button" class="copy-button" data-copy-code aria-label="Copy ${escapedLanguage} code">Copy code</button><span class="copy-status" aria-live="polite"></span></div><pre><code class="language-${escapedLanguage}">${highlighted}</code></pre></div>`;
    })
    .replace(/<blockquote>/g, '<blockquote class="markdown-quote">');
  return { html, headings };
}

export function MarkdownContent({ html }: { html: string }) {
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = contentRef.current;
    if (!container) return;

    const copyCode = (event: Event) => {
      const target = event.target;
      if (!(target instanceof HTMLButtonElement) || !target.matches('[data-copy-code]')) return;
      const code = target.closest('.code-frame')?.querySelector('pre code');
      const status = target.parentElement?.querySelector('.copy-status');
      if (!code || !status) return;
      void navigator.clipboard.writeText(code.textContent ?? '').then(() => {
        target.textContent = 'Copied!';
        status.textContent = 'Code copied to clipboard.';
        window.setTimeout(() => {
          target.textContent = 'Copy code';
          status.textContent = '';
        }, 1600);
      }).catch(() => {
        target.textContent = 'Copy failed';
        status.textContent = 'Clipboard access failed. Select and copy the code manually.';
      });
    };

    container.addEventListener('click', copyCode);
    return () => container.removeEventListener('click', copyCode);
  }, [html]);

  return <div ref={contentRef} className="markdown" dangerouslySetInnerHTML={{ __html: html }} />;
}
