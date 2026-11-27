import { date, decimal, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create')
@role('authenticated', 'update')
@role('authenticated', 'delete')
export class Supply {
  @uuid()
  id!: string;

  @text({ min: 2, max: 80 })
  name!: string;

  @set('g', 'ml', 'each')
  unit!: 'g' | 'ml' | 'each';

  @decimal()
  packQty!: number;

  @decimal()
  packPrice!: number;

  @decimal()
  trimLossPct!: number;

  @text({ max: 60, optional: true })
  supplier?: string;

  @date()
  updatedAt!: Date;

  @text({ max: 120 })
  updatedBy!: string;
}
