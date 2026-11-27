import { useMemo } from 'react';
import { useThemeColors } from '@x10/shared/ui';

import type { TinCostBreakdown } from '../domain/costing';
import type { TinProduct } from '../model';

export type LidLens = 'share' | 'margin' | 'change' | 'sensitivity' | 'labour';

export interface TinLidSummary {
  product: TinProduct;
  breakdown: TinCostBreakdown;
  prevTotalCost: number;
  topSensitivityDelta: number;
  topSensitivityName: string;
}

export interface TinLidSvgProps {
  items: TinLidSummary[];
  activeId: string;
  lens: LidLens;
  lidOpen: boolean;
  onSelect: (id: string) => void;
  onToggleOpen: () => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcPath(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const span = Math.min(359.5, Math.max(0.5, endAngle - startAngle));
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, startAngle + span);
  const largeArc = span > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

const INGREDIENT_PALETTE = ['#2563eb', '#3b82f6', '#60a5fa', '#0284c7', '#6366f1', '#0ea5e9', '#818cf8'];

function lensPillText(item: TinLidSummary, lens: LidLens): string {
  const { breakdown, product, prevTotalCost, topSensitivityDelta } = item;
  switch (lens) {
    case 'share':
      return `£${product.listPrice.toFixed(2)}`;
    case 'margin':
      return `${Math.round(breakdown.actualMarginPct * 100)}%`;
    case 'change': {
      const diff = breakdown.totalCostPerTin - prevTotalCost;
      return `${diff >= 0 ? '+' : ''}£${diff.toFixed(2)}`;
    }
    case 'sensitivity':
      return `+£${topSensitivityDelta.toFixed(2)}`;
    case 'labour':
      return `${Math.round((breakdown.labourCost / Math.max(0.01, product.listPrice)) * 100)}% lab`;
  }
}

export function TinLidSvg({
  items,
  activeId,
  lens,
  lidOpen,
  onSelect,
  onToggleOpen,
}: TinLidSvgProps) {
  const colors = useThemeColors();
  const dark = colors.dark;
  const accentColor = Array.isArray(colors.accent) ? (colors.accent[8] ?? '#2563eb') : String(colors.accent);

  const active = useMemo(
    () => items.find((i) => i.product.id === activeId) ?? items[0] ?? null,
    [items, activeId],
  );

  // Order rack lids by actual margin ascending (weakest products first)
  const rackItems = useMemo(
    () => [...items].sort((a, b) => a.breakdown.actualMarginPct - b.breakdown.actualMarginPct),
    [items],
  );

  const width = 940;
  const height = 560;
  const cx = lidOpen ? 290 : 470;
  const cy = 225;
  const lidR = 172;

  const segments = useMemo(() => {
    if (!active) return [];
    const price = Math.max(0.01, active.product.listPrice);
    const { breakdown } = active;
    const raw: Array<{ label: string; value: number; color: string; ring: 'inner' | 'mid' | 'outer' }> = [];

    breakdown.ingredientLines.forEach((line, idx) => {
      raw.push({
        label: line.supplyName,
        value: line.tinCost,
        color: INGREDIENT_PALETTE[idx % INGREDIENT_PALETTE.length],
        ring: 'inner',
      });
    });

    raw.push({ label: 'Packaging', value: breakdown.packagingCost, color: '#64748b', ring: 'mid' });
    raw.push({ label: 'Labour', value: breakdown.labourCost, color: '#0891b2', ring: 'mid' });
    raw.push({ label: 'Energy', value: breakdown.energyCost, color: '#0284c7', ring: 'mid' });
    raw.push({ label: 'Overhead', value: breakdown.overheadCost, color: '#475569', ring: 'mid' });

    const marginVal = Math.max(0, breakdown.marginAmount);
    raw.push({
      label: breakdown.marginAmount < 0 ? 'Loss' : 'Margin',
      value: marginVal,
      color: breakdown.marginAmount < 0 ? colors.bad : accentColor,
      ring: 'outer',
    });

    const totalBase = Math.max(price, breakdown.totalCostPerTin);
    let cursor = 0;
    return raw.map((seg) => {
      const share = seg.value / totalBase;
      const startAngle = cursor;
      const endAngle = cursor + share * 360;
      cursor = endAngle;
      return { ...seg, share, startAngle, endAngle };
    });
  }, [active, accentColor, colors.bad]);

  const totalSharePct = Math.round(segments.reduce((acc, s) => acc + s.share, 0) * 100);
  const ghostCostAngle = active
    ? Math.min(358, (active.prevTotalCost / Math.max(0.01, active.product.listPrice)) * 360)
    : 0;

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden p-3 sm:p-6">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-full max-h-[620px] w-full max-w-[960px] select-none"
        role="img"
        aria-label="Embossed biscuit tin lid showing cost and margin rings"
      >
        <defs>
          <radialGradient id="tin-metal" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor={dark ? '#334155' : '#f8fafc'} />
            <stop offset="55%" stopColor={dark ? '#1e293b' : '#e2e8f0'} />
            <stop offset="100%" stopColor={dark ? '#0f172a' : '#cbd5e1'} />
          </radialGradient>
          <linearGradient id="tin-sheen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={dark ? 0.14 : 0.65} />
            <stop offset="50%" stopColor="#ffffff" stopOpacity={0} />
            <stop offset="100%" stopColor="#94a3b8" stopOpacity={dark ? 0.15 : 0.25} />
          </linearGradient>
        </defs>

        {active && (
          <g
            data-testid={`active-lid-${active.product.id}`}
            data-arc-sum={totalSharePct}
            data-cost={active.breakdown.totalCostPerTin.toFixed(2)}
            data-price={active.product.listPrice.toFixed(2)}
            onClick={onToggleOpen}
            className="cursor-pointer"
          >
            {/* Shadow under tin */}
            <ellipse cx={cx} cy={cy + 14} rx={lidR + 6} ry={lidR} fill={dark ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.12)'} />

            {/* Rolled metal rim */}
            <circle cx={cx} cy={cy} r={lidR} fill="url(#tin-metal)" stroke={dark ? '#475569' : '#94a3b8'} strokeWidth={5} />
            <circle cx={cx} cy={cy} r={lidR - 8} fill="none" stroke={dark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.8)'} strokeWidth={2} />
            <circle cx={cx} cy={cy} r={lidR - 2} fill="url(#tin-sheen)" pointerEvents="none" />

            {/* Ghost outline of last month's total cost */}
            {ghostCostAngle > 1 && (
              <path
                d={arcPath(cx, cy, lidR - 22, 0, ghostCostAngle)}
                fill="none"
                stroke={dark ? 'rgba(226,232,240,0.45)' : 'rgba(51,65,85,0.45)'}
                strokeWidth={2}
                strokeDasharray="4 4"
              />
            )}

            {/* Concentric ring arcs summing to 100% of price */}
            {segments.map((seg, i) => {
              const r = seg.ring === 'outer' ? lidR - 30 : seg.ring === 'mid' ? lidR - 54 : lidR - 78;
              return (
                <path
                  key={`${seg.label}-${i}`}
                  d={arcPath(cx, cy, r, seg.startAngle, seg.endAngle)}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={18}
                  strokeLinecap="butt"
                  opacity={seg.ring === 'outer' ? 0.95 : 0.88}
                />
              );
            })}

            {/* Center embossed medallion */}
            <circle
              cx={cx}
              cy={cy}
              r={68}
              fill={dark ? '#1e293b' : '#ffffff'}
              stroke={dark ? '#475569' : '#cbd5e1'}
              strokeWidth={1.5}
            />
            <text x={cx} y={cy - 18} textAnchor="middle" fontSize={11} fontWeight={600} fill={colors.muted}>
              {active.product.status === 'stale' ? 'STALE · RE-PRICE' : active.breakdown.marginAmount < 0 ? 'UNDER COST' : 'MARGIN'}
            </text>
            <text
              x={cx}
              y={cy + 10}
              textAnchor="middle"
              fontSize={26}
              fontWeight={700}
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill={active.breakdown.marginAmount < 0 ? colors.bad : colors.text}
            >
              {Math.round(active.breakdown.actualMarginPct * 100)}%
            </text>
            <text x={cx} y={cy + 30} textAnchor="middle" fontSize={11} fontFamily="monospace" fill={colors.muted}>
              £{active.breakdown.totalCostPerTin.toFixed(2)} / £{active.product.listPrice.toFixed(2)}
            </text>
            <text x={cx} y={cy + 46} textAnchor="middle" fontSize={10} fill={accentColor}>
              {lidOpen ? 'Click to close lid' : 'Click to lift lid'}
            </text>
          </g>
        )}

        {/* Open lid interior: ingredient lines revealed beside the lifted lid */}
        {active && lidOpen && (
          <g>
            <rect
              x={510}
              y={64}
              width={390}
              height={320}
              rx={16}
              fill={dark ? 'rgba(15,23,42,0.85)' : 'rgba(255,255,255,0.92)'}
              stroke={dark ? '#334155' : '#cbd5e1'}
              strokeWidth={1.5}
            />
            <text x={534} y={96} fontSize={14} fontWeight={700} fill={colors.text}>
              Inside: {active.product.name}
            </text>
            <text x={534} y={114} fontSize={11} fill={colors.muted}>
              {active.product.piecesPerTin} pcs/tin · {active.breakdown.tinsPerBatch.toFixed(1)} tins/batch
            </text>
            {active.breakdown.ingredientLines.slice(0, 6).map((line, idx) => (
              <g key={line.supplyId} transform={`translate(534, ${142 + idx * 28})`}>
                <circle cx={6} cy={-4} r={4.5} fill={INGREDIENT_PALETTE[idx % INGREDIENT_PALETTE.length]} />
                <text x={18} y={0} fontSize={12} fill={colors.text}>
                  {line.supplyName}
                </text>
                <text x={342} y={0} textAnchor="end" fontSize={12} fontFamily="monospace" fill={colors.text}>
                  £{line.tinCost.toFixed(2)}
                </text>
              </g>
            ))}
            <line x1={534} y1={322} x2={876} y2={322} stroke={dark ? '#334155' : '#e2e8f0'} />
            <text x={534} y={346} fontSize={12} fontWeight={600} fill={colors.muted}>
              Pack + Labour + Energy + Overhead
            </text>
            <text x={876} y={346} textAnchor="end" fontSize={12} fontWeight={600} fontFamily="monospace" fill={colors.text}>
              £{(active.breakdown.packagingCost + active.breakdown.labourCost + active.breakdown.energyCost + active.breakdown.overheadCost).toFixed(2)}
            </text>
          </g>
        )}

        {/* Hanging rack of small lids ordered by margin */}
        <line x1={36} y1={432} x2={width - 36} y2={432} stroke={dark ? '#334155' : '#cbd5e1'} strokeWidth={3} strokeLinecap="round" />
        <text x={40} y={422} fontSize={10.5} fontWeight={600} fill={colors.muted} letterSpacing="0.06em">
          TIN RACK · ORDERED BY MARGIN (WEAKEST LEFT)
        </text>

        {rackItems.map((item, idx) => {
          const count = Math.max(1, rackItems.length);
          const step = Math.min(112, (width - 120) / Math.max(1, count - 1));
          const startX = (width - step * (count - 1)) / 2;
          const rx = count === 1 ? width / 2 : startX + idx * step;
          const ry = 486;
          const isSelected = item.product.id === active?.product.id;
          const marginPct = item.breakdown.actualMarginPct;
          const underCost = item.breakdown.marginAmount < 0;
          const belowTarget = marginPct < item.product.targetMarginPct;

          return (
            <g
              key={item.product.id}
              data-testid={`rack-lid-${item.product.id}`}
              role="button"
              tabIndex={0}
              aria-label={`${item.product.name}, ${Math.round(marginPct * 100)}% margin`}
              onClick={() => onSelect(item.product.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(item.product.id);
                }
              }}
              className="cursor-pointer outline-none"
            >
              <line x1={rx} y1={432} x2={rx} y2={ry - 32} stroke={dark ? '#475569' : '#94a3b8'} strokeWidth={1.5} />
              <circle
                cx={rx}
                cy={ry}
                r={32}
                fill="url(#tin-metal)"
                stroke={
                  isSelected
                    ? accentColor
                    : underCost
                      ? colors.bad
                      : belowTarget || item.product.status === 'stale'
                        ? colors.warn
                        : dark
                          ? '#475569'
                          : '#94a3b8'
                }
                strokeWidth={isSelected ? 3 : 2}
              />
              <text
                x={rx}
                y={ry + 4}
                textAnchor="middle"
                fontSize={11}
                fontWeight={700}
                fontFamily="monospace"
                fill={underCost ? colors.bad : colors.text}
              >
                {lensPillText(item, lens)}
              </text>
              <text x={rx} y={ry + 48} textAnchor="middle" fontSize={10} fontWeight={isSelected ? 700 : 500} fill={colors.text}>
                {item.product.name.length > 14 ? `${item.product.name.slice(0, 13)}…` : item.product.name}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
