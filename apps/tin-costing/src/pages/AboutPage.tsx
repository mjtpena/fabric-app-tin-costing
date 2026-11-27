import { AppShell } from '@x10/shared/runtime';
import { Callout, PageHeader, Section, Stat, StatStrip } from '@x10/shared/ui';

import { COSTING_CONFIG } from '../domain/config';

export function AboutPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
        <PageHeader title="About Tin Costing" subtitle="Recipe costing, margin pricing, and supply sensitivity" />

        <Section title="The problem">
          <p className="text-sm leading-relaxed text-muted">
            Gift tins are often priced by guesswork. When butter jumps by a third and nobody counts trim loss,
            breakage, packaging, labour, or oven energy, the margin quietly disappears. Tin Costing builds every tin
            price from current supply packs, rounds to charm points, and flags stale tins whenever a key ingredient
            moves more than 10%.
          </p>
        </Section>

        <Section title="Rules and thresholds">
          <StatStrip>
            <Stat label="Stale threshold" value={`>${Math.round(COSTING_CONFIG.STALE_PCT * 100)}%`} />
            <Stat label="Sensitivity shock" value={`+${Math.round(COSTING_CONFIG.SENSITIVITY_SHOCK_PCT * 100)}%`} />
            <Stat label="Charm tolerance" value={`±${Math.round(COSTING_CONFIG.CHARM_TOLERANCE_PCT * 100)}%`} />
            <Stat label="Charm endings" value=".50 / .95" />
          </StatStrip>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-muted">
            <li>
              <strong>Direct &amp; yield-adjusted batch cost:</strong> Σ qty ÷ (1 − trimLossPct) × packPrice ÷ packQty,
              divided by sellable pieces = batchPieces × (1 − breakagePct).
            </li>
            <li>
              <strong>Margin on price (not markup):</strong> price = cost ÷ (1 − margin), rounded to .50 or .95 within
              ±3%, with VAT-inclusive display.
            </li>
            <li>
              <strong>Stale governance:</strong> any supply price move above 10% requires a note, logs a PriceChange,
              and marks every dependent tin stale until re-priced.
            </li>
          </ul>
        </Section>

        <Callout tone="neutral" title="Process support note">
          Tin Costing supports small-batch recipe costing and pricing; it is not accounting or tax advice.
        </Callout>
      </div>
    </AppShell>
  );
}
