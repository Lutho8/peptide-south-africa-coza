import { BookOpen, ExternalLink } from 'lucide-react';
import type { Peptide } from '@/data/peptides';
import { getPeptideEvidence } from '@/data/researchEvidence';
import { isSafeEvidenceUrl } from '@/lib/evidenceCompanion';

export function CompoundResearchGuide({ peptide }: { peptide: Peptide }) {
  const evidence = getPeptideEvidence(peptide);
  const isRetatrutide = peptide.id === 'retatrutide';
  const sourceUrl = evidence.sourceUrl;
  const rows = [
    {
      label: 'Evidence at a glance',
      description: evidence.label,
    },
    {
      label: isRetatrutide ? 'What the study found' : 'What the evidence covers',
      description: isRetatrutide
        ? 'A randomised phase 2 trial enrolled adults with obesity or overweight and a weight-related condition. Participants receiving retatrutide lost more weight on average than those receiving placebo. Digestive side effects were the most common adverse events.'
        : evidence.note,
    },
    {
      label: 'How to interpret it',
      description: isRetatrutide
        ? 'These results apply to the trial preparation and participants. They do not establish a dose, mixing method or syringe setting for a separately supplied vial.'
        : 'Check the formulation, route and population in the source. A finding for one formulation or indication can have limited relevance to another.',
    },
  ];

  return (
    <section aria-label={`Research reference guide for ${peptide.name}`} className="rounded-2xl border border-primary/25 bg-card p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
        <BookOpen className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        Research reference guide
      </h2>
      <dl className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border">
        {rows.map(({ label, description }) => (
          <div key={label} className="grid gap-1 px-3 py-3 sm:grid-cols-[minmax(8rem,1fr)_2fr] sm:gap-4">
            <dt className="text-sm font-semibold text-foreground">{label}</dt>
            <dd className="text-sm leading-relaxed text-muted-foreground">{description}</dd>
          </div>
        ))}
      </dl>
      {sourceUrl && isSafeEvidenceUrl(sourceUrl) && (
        <a className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary underline" href={sourceUrl} target="_blank" rel="noopener noreferrer">
          {evidence.sourceLabel || 'Read the linked source'} <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
        </a>
      )}
    </section>
  );
}
