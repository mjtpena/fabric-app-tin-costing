import { useCallback, useMemo, useState } from 'react';
import { AppShell, useApp } from '@x10/shared/runtime';
import { useAsync } from '@x10/shared/lib';
import {
  Badge,
  Button,
  DataState,
  InlineError,
  PageHeader,
  Section,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { computeTinCost, priceFromMargin } from '../domain/costing';
import { loadTinCostingData, repriceProduct } from '../domain/store';
import type { Schema, Supply, TinProduct } from '../model';

export function MarginLedgerPage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadTinCostingData(store), [store]);
  const state = useAsync(load, [load]);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const rows = useMemo(() => {
    if (!state.data) return [];
    const suppliesById = new Map<string, Supply>(state.data.supplies.map((s) => [s.id, s]));
    return state.data.products.map((p) => {
      const pLines = state.data!.lines.filter((l) => l.tinProductId === p.id);
      const breakdown = computeTinCost(p, pLines, suppliesById, state.data!.rates);
      const suggested = priceFromMargin(breakdown.totalCostPerTin, p.targetMarginPct, state.data!.rates.vatPct);
      return { product: p, breakdown, suggested };
    });
  }, [state.data]);

  const avgMargin =
    rows.length > 0 ? rows.reduce((acc, r) => acc + r.breakdown.actualMarginPct, 0) / rows.length : 0;
  const staleCount = rows.filter((r) => r.product.status === 'stale').length;
  const underCostCount = rows.filter((r) => r.breakdown.marginAmount < 0).length;

  const onApplySuggested = async (product: TinProduct, price: number) => {
    setError(null);
    setNotice(null);
    setBusyId(product.id);
    try {
      await repriceProduct(store, me, product, price);
      await state.reload();
      setNotice(`Re-priced "${product.name}" to £${price.toFixed(2)}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not re-price product');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
        <PageHeader title="Margin ledger" subtitle="Actual margins vs charm-rounded target prices" />

        {error && <InlineError error={error} />}
        {notice && <Badge tone="ok">{notice}</Badge>}

        <DataState state={state} empty={rows.length === 0 ? 'No tins yet.' : undefined}>
          {() => (
            <>
              <StatStrip>
                <Stat label="Average margin" value={`${Math.round(avgMargin * 100)}%`} />
                <Stat label="Stale tins" value={String(staleCount)} />
                <Stat label="Under cost" value={String(underCostCount)} />
              </StatStrip>

              <Section title="All gift tins">
                <TableWrap>
                  <Table>
                    <thead>
                      <tr>
                        <Th>Tin</Th>
                        <Th>Status</Th>
                        <Th numeric>Cost</Th>
                        <Th numeric>List</Th>
                        <Th numeric>Actual</Th>
                        <Th numeric>Suggested charm</Th>
                        <Th>Action</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map(({ product, breakdown, suggested }) => {
                        const canReprice = product.ownerSub === me.sub || me.isAdmin;
                        return (
                          <Tr key={product.id}>
                            <Td className="font-medium text-fg">{product.name}</Td>
                            <Td>
                              <Badge
                                tone={
                                  breakdown.marginAmount < 0
                                    ? 'bad'
                                    : product.status === 'stale'
                                      ? 'warn'
                                      : 'ok'
                                }
                              >
                                {breakdown.marginAmount < 0 ? 'Under cost' : product.status}
                              </Badge>
                            </Td>
                            <Td numeric>£{breakdown.totalCostPerTin.toFixed(2)}</Td>
                            <Td numeric>£{product.listPrice.toFixed(2)}</Td>
                            <Td numeric>{Math.round(breakdown.actualMarginPct * 100)}%</Td>
                            <Td numeric>£{suggested.charmPrice.toFixed(2)}</Td>
                            <Td>
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={!canReprice || busyId === product.id}
                                onClick={() => onApplySuggested(product, suggested.charmPrice)}
                              >
                                Apply £{suggested.charmPrice.toFixed(2)}
                              </Button>
                            </Td>
                          </Tr>
                        );
                      })}
                    </tbody>
                  </Table>
                </TableWrap>
              </Section>
            </>
          )}
        </DataState>
      </div>
    </AppShell>
  );
}
