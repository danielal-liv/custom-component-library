import { useEffect, useRef, useState } from 'react';
import type { Entry } from './data';
import type { Code } from './edits';
import { copyText } from './CodeBlock';
import { CodePanel, buildPrompt } from './PromptPanel';
import { tagLabel, tagsFor } from './tags';

const tryHref = (name: string) => `?try=${encodeURIComponent(name)}`;
const tagHref = (tag: string) => `./?tag=${encodeURIComponent(tag)}`;

function CopyPromptButton({ entry, code }: { entry: Entry; code?: Code | null }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<number>();
  useEffect(() => () => clearTimeout(timer.current), []);
  const onCopy = async () => {
    if (!code) return;
    const ok = await copyText(buildPrompt(entry, code));
    setState(ok ? 'copied' : 'failed');
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), 2000);
  };
  return (
    <button type="button" className="g-btn g-btn--primary g-cta" disabled={!code} onClick={onCopy} aria-live="polite">
      {state === 'copied' ? 'Prompt copied ✓' : state === 'failed' ? 'Copy failed' : 'Copy prompt'}
    </button>
  );
}

// Short description and filter chips, shown under the component title
export function ShowcaseAbout({ entry }: { entry: Entry }) {
  const tags = tagsFor(entry);
  return (
    <div className="g-showcase__about">
      {entry.job && <p className="g-detail__job">{entry.job}</p>}
      {tags.length > 0 && (
        <ul className="g-showcase__tags" aria-label="Filters">
          {tags.map((t) => (
            <li key={t}>
              <a className="g-tag g-tag--link" href={tagHref(t)}>{tagLabel(t)}</a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function ShowcasePanel({ entry, code }: { entry: Entry; code?: Code | null }) {
  const [showCode, setShowCode] = useState(false);
  return (
    <aside className="g-showcase" aria-label="Use this component">
      <div className="g-showcase__ctas">
        <CopyPromptButton entry={entry} code={code} />
        <a className="g-btn g-btn--ghost g-cta" href={tryHref(entry.name)} target="_blank" rel="noreferrer">
          Try it out ↗
        </a>
        <button
          type="button"
          className="g-btn g-btn--ghost g-cta"
          aria-expanded={showCode}
          aria-controls="g-showcase-code"
          disabled={!code}
          onClick={() => setShowCode((x) => !x)}
        >
          {showCode ? 'Hide code' : 'Code'}
        </button>
      </div>

      {showCode && (
        <div id="g-showcase-code" className="g-showcase__code">
          <CodePanel code={code} />
        </div>
      )}
    </aside>
  );
}
