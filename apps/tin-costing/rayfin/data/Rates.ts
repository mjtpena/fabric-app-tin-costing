import { decimal, entity, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create')
@role('authenticated', 'update')
@role('authenticated', 'delete')
export class Rates {
  @uuid()
  id!: string;

  @decimal()
  labourPerHour!: number;

  @decimal()
  energyPerBatch!: number;

  @decimal()
  overheadPct!: number;

  @decimal()
  vatPct!: number;

  @text({ max: 120 })
  updatedBy!: string;
}
