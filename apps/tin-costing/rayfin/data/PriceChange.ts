import { date, decimal, entity, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.bySub) })
export class PriceChange {
  @uuid()
  id!: string;

  @uuid()
  supplyId!: string;

  @date()
  at!: Date;

  @decimal()
  oldPrice!: number;

  @decimal()
  newPrice!: number;

  @text({ max: 200, optional: true })
  note?: string;

  @text({ max: 120 })
  bySub!: string;
}
