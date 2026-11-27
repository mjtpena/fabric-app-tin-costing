import { useCallback, useMemo } from 'react';
import { AppShell, useApp } from '@x10/shared/runtime';
import { useAsync } from '@x10/shared/lib';
import { Button, DataState, PageHeader } from '@x10/shared/ui';

import { computeTinCost } from '../domain/costing';
import { loadTinCostingData } from '../domain/store';
import type { Schema, Supply } from '../model';

export function FairTableSignPage() {
  const { store } = useApp<Schema>();
  const load = useCallback(() => loadTinCostingData(store), [store]);
  const state = useAsync(load, [load]);

  const cards = useMemo(() => {
    if (!state.data) return [];
    const suppliesById = new Map<string, Supply>(state.data.supplies.map((s) => [s.id, s]));
    return state.data.products.map((p) => {
      const pLines = state.data!.lines.filter((l) => l.tinProductId === p.id);
      const b = computeTinCost(p, pLines, suppliesById, state.data!.rates);
      return { product: p, breakdown: b };
    });
  }, [state.data]);

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PageHeader title="Fair table sign" subtitle="Printable price card with VAT-inclusive prices" />
          <Button variant="secondary" onClick={() => window.print()}>
            Print price card
          </Button>
        </div>

        <DataState state={state} empty={cards.length === 0 ? 'No tins to display.' : undefined}>
          {() => (
            <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
              <div className="border-b border-border pb-4 text-center">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">Winter Bakery Fair</p>
                <h2 className="mt-1 font-serif text-3xl font-normal text-fg">Hand-Packed Gift Tins</h2>
              </div>
              <div className="mt-6 divide-y divide-border">
                {cards.map(({ product, breakdown }) => (
                  <div key={product.id} className="flex items-baseline justify-between gap-4 py-3">
                    <div>
                      <p className="text-base font-semibold text-fg">{product.name}</p>
                      <p className="text-xs text-muted">{product.piecesPerTin} pieces per tin</p>
                    </div>
                    <div className="text-right font-mono">
                      <p className="text-lg font-semibold text-fg">£{breakdown.priceWithVat.toFixed(2)}</p>
                      <p className="text-[11px] text-muted">ex VAT £{product.listPrice.toFixed(2)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DataState>
      </div>
    </AppShell>
  );
}
