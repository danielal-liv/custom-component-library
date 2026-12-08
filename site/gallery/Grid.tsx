import { useEffect, useMemo, useState } from 'react';
import { StudioLogo } from './StudioLogo';
import { SHOW_REVIEW, metaLine, type Entry } from './data';
import { matchesSearch, matchesTag, statusFilters, matchesStatus, readFilters, writeFilters, type Filters } from './filters';
import Badges from './Badges';
import { useCatalog } from './catalog';
import { authorOf, relativeTime, type VersionSummary } from './edits';
import NewComponent from './NewComponent';
import { TAGS } from './tags';
import Thumb from './Thumb';
import { statusOf, useMe, useStates, useStatuses, type WorkState } from './workflow';

function StatusFilterSelect({ value, counts, options, onChange }: {
  value: Filters['status'];
  counts: Record<string, number>;
  options: ReturnType<typeof statusFilters>;
  onChange: (v: Filters['status']) => void;
}) {
  return (
    <select className="g-filter-select" aria-label="Filter by status" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{`${o.label} (${counts[o.value] ?? 0})`}</option>
      ))}
    </select>
  );
}

function TagChips({ value, counts, onChange }: { value: string; counts: Record<string, number>; onChange: (tag: string) => void }) {
  const options = [{ key: '', label: 'All' }, ...TAGS];
  return (
    <div className="g-tagbar" role="group" aria-label="Filter by type">
      {options.map((t) => (
        <button
          key={t.key}
          type="button"
          className="g-tag"
          aria-pressed={t.key === value}
          disabled={t.key !== value && !counts[t.key]}
          onClick={() => onChange(t.key)}
        >
          {t.label}
          <span className="g-tag__count">{counts[t.key] ?? 0}</span>
        </button>
      ))}
    </div>
  );
}

function Card({ entry, edit, state }: { entry: Entry; edit?: VersionSummary; state?: WorkState }) {
  const muted = SHOW_REVIEW && statusOf(state) === 'rejected';
  return (
    <li>
      <a className={`g-card${muted ? ' g-card--muted' : ''}`} href={`?view=${encodeURIComponent(entry.name)}`}>
        <Thumb name={entry.name} title={entry.title} hasVersion={!!edit} scroll={entry.thumbnailScroll} />
        <div className="g-card__body">
          <h2 className="g-card__title">{entry.title}</h2>
          {SHOW_REVIEW && (
            <>
              {metaLine(entry) && <p className="g-card__meta">{metaLine(entry)}</p>}
              {entry.job && <p className="g-card__job">{entry.job}</p>}
              <Badges state={state ?? null} />
              {edit && (
                <span className="g-pill g-pill--edited g-card__edited" title={`Edited by ${authorOf(edit)} · ${relativeTime(edit.createdAt)}`}>
                  {entry.inRepo ? 'Edited' : 'New'}
                </span>
              )}
            </>
          )}
        </div>
      </a>
    </li>
  );
}

export default function Grid() {
  const [filters, setFilters] = useState<Filters>(readFilters);
  const { entries: all, versions } = useCatalog();
  const states = useStates();
  const me = useMe();
  const statuses = useStatuses();
  // The public gallery leaves out components the team has archived
  const entries = useMemo(
    () => (SHOW_REVIEW ? all : all.filter((e) => statusOf(states[e.name]) !== 'rejected')),
    [all, states],
  );
  const filterOptions = useMemo(() => {
    const options = statusFilters(statuses);
    const stale = !options.some((o) => o.value === filters.status);
    return stale ? [...options, { value: filters.status, label: filters.status }] : options;
  }, [statuses, filters.status]);
  const found = useMemo(() => entries.filter((e) => matchesSearch(e, filters.q)), [entries, filters.q]);
  const byStatus = useMemo(
    () => (SHOW_REVIEW ? found.filter((e) => matchesStatus(filters.status, states[e.name], me)) : found),
    [found, filters.status, states, me],
  );
  const shown = useMemo(() => byStatus.filter((e) => matchesTag(e, filters.tag)), [byStatus, filters.tag]);
  const counts = useMemo(
    () => Object.fromEntries(filterOptions.map((o) => [o.value, found.filter((e) => matchesStatus(o.value, states[e.name], me)).length])),
    [filterOptions, found, states, me],
  );
  const tagCounts = useMemo(
    () => Object.fromEntries([{ key: '' }, ...TAGS].map((t) => [t.key, byStatus.filter((e) => matchesTag(e, t.key)).length])),
    [byStatus],
  );
  const set = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));

  useEffect(() => writeFilters(filters), [filters]);
  useEffect(() => {
    document.title = 'Custom Component Library';
  }, []);

  return (
    <main className="g-page">
      <header className="g-header">
        <StudioLogo className="g-header__logo" />
        <h1 className="g-header__title">Custom Component Library</h1>
        {SHOW_REVIEW && (
          <p className="g-header__count">
            {shown.length === entries.length ? `${entries.length} components` : `${shown.length} of ${entries.length} components`}
          </p>
        )}
        {SHOW_REVIEW && <NewComponent taken={(name) => entries.some((e) => e.name === name)} />}
        <p className="g-header__intro">
          Ready-made custom components for Wix Studio sites: heroes, galleries, cards, buttons and more. Open any one to
          see it live, then copy its prompt to build it on your own site.
        </p>
      </header>

      <div className="g-filters" role="search">
        <input
          type="search"
          className="g-search"
          placeholder="Search components"
          aria-label="Search components"
          value={filters.q}
          onChange={(e) => set({ q: e.target.value })}
        />
        <TagChips value={filters.tag} counts={tagCounts} onChange={(tag) => set({ tag })} />
        {SHOW_REVIEW && <StatusFilterSelect value={filters.status} counts={counts} options={filterOptions} onChange={(status) => set({ status })} />}
      </div>

      {shown.length ? (
        <ul className="g-grid">
          {shown.map((e) => <Card key={e.name} entry={e} edit={versions[e.name]} state={states[e.name]} />)}
        </ul>
      ) : (
        <p className="g-empty">No components match these filters.</p>
      )}
    </main>
  );
}
