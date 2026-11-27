import { useCallback, useMemo, useState } from 'react';
import { AppShell, useApp } from '@x10/shared/runtime';
import { useAsync, usePolling } from '@x10/shared/lib';
import {
  Badge,
  DataState,
  Legend,
  LensBar,
  StagePage,
  Table,
  TableWrap,
  Td,
  Th,
  TodayPanel,
  Tr,
  ViewAsSwitch,
  ViewToggle,
  useHotkeys,
  type TodayItem,
} from '@x10/shared/ui';

import { TinLidSvg, type LidLens, type TinLidSummary } from '../components/TinLidSvg';
import { computeSensitivity, computeTinCost } from '../domain/costing';
import { loadTinCostingData } from '../domain/store';
import type { Schema, Supply } from '../model';

const LENSES: Array<{ value: LidLens; label: string; hotkey: string }> = [
  { value: 'share', label: 'Cost share', hotkey: '1' },
  { value: 'margin', label: 'Margin %', hotkey: '2' },
  { value: 'change', label: 'Price change', hotkey: '3' },
  { value: 'sensitivity', label: 'Sensitivity', hotkey: '4' },
  { value: 'labour', label: 'Labour', hotkey: '5' },
];

const ROLE_OPTIONS = [
  { value: 'treasurer', label: 'Treasurer' },
  { value: 'seller', label: 'My tins' },
] as const;

export function HomePage() {
  const { store, me } = useApp<Schema>();
  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<LidLens>('share');
  const [roleView, setRoleView] = useState<'treasurer' | 'seller'>(me.isAdmin ? 'treasurer' : 'seller');
  const [activeId, setActiveId] = useState<string>('');
  const [lidOpen, setLidOpen] = useState(false);

  const load = useCallback(() => loadTinCostingData(store), [store]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  useHotkeys({
    '1': () => setLens('share'),
    '2': () => setLens('margin'),
    '3': () => setLens('change'),
    '4': () => setLens('sensitivity'),
    '5': () => setLens('labour'),
    v: () => setRoleView((r) => (r === 'treasurer' ? 'seller' : 'treasurer')),
  });

  const summaries = useMemo<TinLidSummary[]>(() => {
    if (!state.data) return [];
    const suppliesById = new Map<string, Supply>(state.data.supplies.map((s) => [s.id, s]));

    // Build previous-month price map from PriceChange history
    const prevPrices = new Map<string, number>();
    for (const pc of state.data.priceChanges) {
      prevPrices.set(pc.supplyId, pc.oldPrice);
    }

    const visible =
      roleView === 'seller'
        ? state.data.products.filter((p) => p.ownerSub === me.sub)
        : state.data.products;

    return visible.map((product) => {
      const pLines = state.data!.lines.filter((l) => l.tinProductId === product.id);
      const breakdown = computeTinCost(product, pLines, suppliesById, state.data!.rates);
      const prev = computeTinCost(product, pLines, suppliesById, state.data!.rates, prevPrices);
      const sens = computeSensitivity(product, pLines, suppliesById, state.data!.rates);
      return {
        product,
        breakdown,
        prevTotalCost: prev.totalCostPerTin,
        topSensitivityDelta: sens[0]?.deltaPerTin ?? 0,
        topSensitivityName: sens[0]?.supplyName ?? '—',
      };
    });
  }, [state.data, roleView, me.sub]);

  const resolvedActiveId = useMemo(() => {
    if (summaries.some((s) => s.product.id === activeId)) return activeId;
    return summaries[0]?.product.id ?? '';
  }, [summaries, activeId]);

  const todayItems = useMemo<TodayItem[]>(() => {
    const items: TodayItem[] = [];
    for (const s of summaries) {
      if (s.breakdown.marginAmount < 0) {
        items.push({
          id: s.product.id,
          title: `${s.product.name} priced under cost`,
          meta: `Cost £${s.breakdown.totalCostPerTin.toFixed(2)} vs list £${s.product.listPrice.toFixed(2)}`,
          severity: 'bad',
        });
      } else if (s.product.status === 'stale') {
        items.push({
          id: s.product.id,
          title: `${s.product.name} is stale`,
          meta: `Re-price after supply jump · top driver ${s.topSensitivityName}`,
          severity: 'warn',
        });
      } else if (s.breakdown.actualMarginPct < s.product.targetMarginPct) {
        items.push({
          id: s.product.id,
          title: `${s.product.name} below target margin`,
          meta: `${Math.round(s.breakdown.actualMarginPct * 100)}% vs ${Math.round(s.product.targetMarginPct * 100)}% target`,
          severity: 'warn',
        });
      }
    }
    return items.slice(0, 5);
  }, [summaries]);

  const legendItems = [
    { label: 'Margin (outer ring)', swatch: 'var(--accent-9)' },
    { label: 'Ingredients (inner ring)', swatch: '#3b82f6' },
    { label: 'Pack / labour / overhead', swatch: '#64748b' },
    { label: 'Last month ghost outline', swatch: '#94a3b8' },
  ];

  const stageContent = (
    <div className="relative flex h-full w-full flex-col lg:w-[calc(100%-var(--side-w,0px))]">
      <DataState state={state} empty={summaries.length === 0 ? 'No tins in this view.' : undefined}>
        {() => (
          <TinLidSvg
            items={summaries}
            activeId={resolvedActiveId}
            lens={lens}
            lidOpen={lidOpen}
            onSelect={(id) => {
              setActiveId(id);
              setLidOpen(false);
            }}
            onToggleOpen={() => setLidOpen((o) => !o)}
          />
        )}
      </DataState>
    </div>
  );

  const listContent = (
    <div className="mx-auto max-w-5xl p-4 sm:p-6">
      <DataState state={state} empty={summaries.length === 0 ? 'No tins in this view.' : undefined}>
        {() => (
          <TableWrap>
            <Table>
              <thead>
                <tr>
                  <Th>Tin product</Th>
                  <Th>Status</Th>
                  <Th numeric>Cost / tin</Th>
                  <Th numeric>List price</Th>
                  <Th numeric>Margin</Th>
                  <Th numeric>Target</Th>
                  <Th>Top driver (+20%)</Th>
                </tr>
              </thead>
              <tbody>
                {summaries.map((s) => (
                  <Tr
                    key={s.product.id}
                    data-testid={`tin-row-${s.product.id}`}
                    onClick={() => {
                      setActiveId(s.product.id);
                      setView('stage');
                    }}
                    className="cursor-pointer"
                  >
                    <Td className="font-medium text-fg">{s.product.name}</Td>
                    <Td>
                      <Badge
                        tone={
                          s.breakdown.marginAmount < 0
                            ? 'bad'
                            : s.product.status === 'stale'
                              ? 'warn'
                              : 'ok'
                        }
                      >
                        {s.breakdown.marginAmount < 0 ? 'Under cost' : s.product.status}
                      </Badge>
                    </Td>
                    <Td numeric data-testid={`tin-cost-${s.product.id}`}>
                      £{s.breakdown.totalCostPerTin.toFixed(2)}
                    </Td>
                    <Td numeric data-testid={`tin-price-${s.product.id}`}>
                      £{s.product.listPrice.toFixed(2)}
                    </Td>
                    <Td numeric>{Math.round(s.breakdown.actualMarginPct * 100)}%</Td>
                    <Td numeric>{Math.round(s.product.targetMarginPct * 100)}%</Td>
                    <Td className="text-muted">
                      {s.topSensitivityName} (+£{s.topSensitivityDelta.toFixed(2)})
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </TableWrap>
        )}
      </DataState>
    </div>
  );

  return (
    <AppShell immersive>
      <StagePage
        label="The tin lid"
        view={view}
        title="The tin lid"
        meta={`${summaries.length} tins`}
        breadcrumb={[{ label: 'Lids', onClick: () => setLidOpen(false) }]}
        topRight={<ViewToggle value={view} onChange={setView} stageLabel="Lids" glass={view === 'stage'} />}
        lenses={<LensBar lenses={LENSES} value={lens} onChange={setLens} />}
        legend={<Legend title="Lid rings" items={legendItems} collapsible />}
        bottomRight={
          <ViewAsSwitch
            options={[...ROLE_OPTIONS]}
            value={roleView}
            onChange={(v) => setRoleView(v as 'treasurer' | 'seller')}
          />
        }
        side={
          <TodayPanel
            bare
            items={todayItems}
            activeId={resolvedActiveId}
            onSelect={(item) => {
              setActiveId(item.id);
              setView('stage');
            }}
          />
        }
        sideCount={todayItems.length}
        stage={stageContent}
        list={listContent}
      />
    </AppShell>
  );
}
