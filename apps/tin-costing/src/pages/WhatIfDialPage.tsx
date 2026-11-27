import { useCallback, useMemo, useState } from 'react';
import { AppShell, useApp } from '@x10/shared/runtime';
import { useAsync } from '@x10/shared/lib';
import {
  DataState,
  Field,
  PageHeader,
  Section,
  Select,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { computePriceShock, computeSensitivity } from '../domain/costing';
import { loadTinCostingData } from '../domain/store';
import type { Schema, Supply } from '../model';

export function WhatIfDialPage() {
  const { store } = useApp<Schema>();
  const load = useCallback(() => loadTinCostingData(store), [store]);
  const state = useAsync(load, [load]);

  const products = state.data?.products ?? [];
  const [productId, setProductId] = useState('');
  const activeProduct = useMemo(
    () => products.find((p) => p.id === productId) ?? products[0] ?? null,
    [products, productId],
  );

  const suppliesById = useMemo(
    () => new Map<string, Supply>((state.data?.supplies ?? []).map((s) => [s.id, s])),
    [state.data],
  );

  const productLines = useMemo(
    () => (state.data?.lines ?? []).filter((l) => l.tinProductId === activeProduct?.id),
    [state.data, activeProduct],
  );

  const sensitivity = useMemo(() => {
    if (!activeProduct || !state.data) return [];
    return computeSensitivity(activeProduct, productLines, suppliesById, state.data.rates);
  }, [activeProduct, productLines, suppliesById, state.data]);

  const [supplyId, setSupplyId] = useState('');
  const activeSupplyId = useMemo(
    () => (sensitivity.some((s) => s.supplyId === supplyId) ? supplyId : sensitivity[0]?.supplyId ?? ''),
    [sensitivity, supplyId],
  );
  const [shockPct, setShockPct] = useState(20);

  const shock = useMemo(() => {
    if (!activeProduct || !state.data || !activeSupplyId) return null;
    return computePriceShock(activeProduct, productLines, suppliesById, state.data.rates, activeSupplyId, shockPct / 100);
  }, [activeProduct, productLines, suppliesById, state.data, activeSupplyId, shockPct]);

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
        <PageHeader title="What-if dial" subtitle="Supply price shock and +20% sensitivity tornado" />

        <DataState state={state} empty={products.length === 0 ? 'No products yet.' : undefined}>
          {() =>
            activeProduct && shock ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Tin product" htmlFor="wi-product">
                    <Select id="wi-product" value={activeProduct.id} onChange={(e) => setProductId(e.target.value)}>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Shock supply" htmlFor="wi-supply">
                    <Select id="wi-supply" value={activeSupplyId} onChange={(e) => setSupplyId(e.target.value)}>
                      {sensitivity.map((s) => (
                        <option key={s.supplyId} value={s.supplyId}>
                          {s.supplyName}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>

                <Section title={`Price-shock dial (${shockPct >= 0 ? '+' : ''}${shockPct}%)`}>
                  <Field label={`Supply price change: ${shockPct >= 0 ? '+' : ''}${shockPct}%`} htmlFor="wi-slider">
                    <input
                      id="wi-slider"
                      type="range"
                      min={-30}
                      max={80}
                      step={5}
                      value={shockPct}
                      onChange={(e) => setShockPct(Number(e.target.value))}
                      className="w-full accent-[var(--accent-9)]"
                    />
                  </Field>
                  <div className="mt-4">
                    <StatStrip>
                      <Stat label="New cost / tin" value={`£${shock.newCostPerTin.toFixed(2)}`} />
                      <Stat label="Delta / tin" value={`${shock.deltaPerTin >= 0 ? '+' : ''}£${shock.deltaPerTin.toFixed(2)}`} />
                      <Stat label="New margin" value={`${Math.round(shock.newMarginPct * 100)}%`} />
                      <Stat label="Break-even price" value={`£${shock.breakEvenPrice.toFixed(2)}`} />
                    </StatStrip>
                  </div>
                </Section>

                <Section title="Sensitivity tornado (+20% per supply, ranked)">
                  <TableWrap>
                    <Table>
                      <thead>
                        <tr>
                          <Th>Rank</Th>
                          <Th>Supply</Th>
                          <Th numeric>Base cost / tin</Th>
                          <Th numeric>+20% impact / tin</Th>
                          <Th numeric>Margin after +20%</Th>
                        </tr>
                      </thead>
                      <tbody>
                        {sensitivity.map((row, idx) => (
                          <Tr key={row.supplyId} data-testid={`sens-rank-${idx + 1}`}>
                            <Td className="font-mono text-muted">#{idx + 1}</Td>
                            <Td className="font-medium text-fg">{row.supplyName}</Td>
                            <Td numeric>£{row.baseTinCost.toFixed(2)}</Td>
                            <Td numeric>+£{row.deltaPerTin.toFixed(2)}</Td>
                            <Td numeric>{Math.round(row.newMarginPct * 100)}%</Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                </Section>
              </>
            ) : null
          }
        </DataState>
      </div>
    </AppShell>
  );
}
