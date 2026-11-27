import { decimal, entity, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class TinLine {
  @uuid()
  id!: string;

  @uuid()
  tinProductId!: string;

  @uuid()
  supplyId!: string;

  @decimal()
  qty!: number;

  @text({ max: 120 })
  ownerSub!: string;
}
