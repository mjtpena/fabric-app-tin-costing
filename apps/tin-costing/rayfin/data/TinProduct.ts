import { decimal, entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class TinProduct {
  @uuid()
  id!: string;

  @text({ min: 3, max: 80 })
  name!: string;

  @text({ max: 120 })
  ownerSub!: string;

  @text({ max: 100 })
  ownerName!: string;

  @int()
  batchPieces!: number;

  @decimal()
  breakagePct!: number;

  @int()
  piecesPerTin!: number;

  @int()
  labourMinPerBatch!: number;

  @decimal()
  packagingCost!: number;

  @decimal()
  targetMarginPct!: number;

  @decimal()
  listPrice!: number;

  @set('draft', 'priced', 'stale')
  status!: 'draft' | 'priced' | 'stale';
}
