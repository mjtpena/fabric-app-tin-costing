/**
 * App data types and runtime entity definitions. Keep these in step with rayfin/data/*.ts.
 */
import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export type SupplyUnit = 'g' | 'ml' | 'each';
export type TinStatus = 'draft' | 'priced' | 'stale';

export const limits = {
  supplyName: { min: 2, max: 80 },
  supplier: { max: 60 },
  priceChangeNote: { max: 200 },
  tinName: { min: 3, max: 80 },
  ownerName: { min: 1, max: 100 },
} as const;

export interface Supply {
  id: string;
  name: string;
  unit: SupplyUnit;
  packQty: number;
  packPrice: number;
  trimLossPct: number;
  supplier: string | null;
  updatedAt: string;
  updatedBy: string;
}

export interface PriceChange {
  id: string;
  supplyId: string;
  at: string;
  oldPrice: number;
  newPrice: number;
  note: string | null;
  bySub: string;
}

export interface TinProduct {
  id: string;
  name: string;
  ownerSub: string;
  ownerName: string;
  batchPieces: number;
  breakagePct: number;
  piecesPerTin: number;
  labourMinPerBatch: number;
  packagingCost: number;
  targetMarginPct: number;
  listPrice: number;
  status: TinStatus;
}

export interface TinLine {
  id: string;
  tinProductId: string;
  supplyId: string;
  qty: number;
  ownerSub: string;
}

export interface Rates {
  id: string;
  labourPerHour: number;
  energyPerBatch: number;
  overheadPct: number;
  vatPct: number;
  updatedBy: string;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  Supply: Supply;
  PriceChange: PriceChange;
  TinProduct: TinProduct;
  TinLine: TinLine;
  Rates: Rates;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  Supply: {
    name: 'Supply',
    fields: {
      id: 'uuid',
      name: 'text',
      unit: 'text',
      packQty: 'decimal',
      packPrice: 'decimal',
      trimLossPct: 'decimal',
      supplier: 'text',
      updatedAt: 'date',
      updatedBy: 'text',
    },
  },
  PriceChange: {
    name: 'PriceChange',
    fields: {
      id: 'uuid',
      supplyId: 'uuid',
      at: 'date',
      oldPrice: 'decimal',
      newPrice: 'decimal',
      note: 'text',
      bySub: 'text',
    },
  },
  TinProduct: {
    name: 'TinProduct',
    fields: {
      id: 'uuid',
      name: 'text',
      ownerSub: 'text',
      ownerName: 'text',
      batchPieces: 'int',
      breakagePct: 'decimal',
      piecesPerTin: 'int',
      labourMinPerBatch: 'int',
      packagingCost: 'decimal',
      targetMarginPct: 'decimal',
      listPrice: 'decimal',
      status: 'text',
    },
  },
  TinLine: {
    name: 'TinLine',
    fields: {
      id: 'uuid',
      tinProductId: 'uuid',
      supplyId: 'uuid',
      qty: 'decimal',
      ownerSub: 'text',
    },
  },
  Rates: {
    name: 'Rates',
    fields: {
      id: 'uuid',
      labourPerHour: 'decimal',
      energyPerBatch: 'decimal',
      overheadPct: 'decimal',
      vatPct: 'decimal',
      updatedBy: 'text',
    },
  },
};
