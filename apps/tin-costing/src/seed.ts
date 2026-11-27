import type { DataStore } from '@x10/shared/data';
import type { SeedContext } from '@x10/shared/runtime';

import type { Schema, SupplyUnit } from './model';

const DAY = 86_400_000;

function daysAgo(now: Date, days: number): string {
  return new Date(now.getTime() - days * DAY).toISOString();
}

/**
 * Deterministic seed for Tin Costing:
 * - 30 supplies including Unsalted Butter up 38% three weeks ago
 * - 8 tin products (2 below target margin, 1 stale, 1 priced under cost)
 * - Rates row
 */
export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const [treasurer, sellerSam, sellerJordan] = ctx.people;
  const supplyRepo = store.repo('Supply');
  const changeRepo = store.repo('PriceChange');
  const productRepo = store.repo('TinProduct');
  const lineRepo = store.repo('TinLine');
  const ratesRepo = store.repo('Rates');

  await ratesRepo.create({
    labourPerHour: 22.0,
    energyPerBatch: 1.6,
    overheadPct: 0.1,
    vatPct: 0.2,
    updatedBy: treasurer.displayName,
  });

  const supplySpecs: Array<{
    key: string;
    name: string;
    unit: SupplyUnit;
    packQty: number;
    packPrice: number;
    trimLossPct: number;
    supplier: string;
  }> = [
    { key: 'butter', name: 'Unsalted Butter', unit: 'g', packQty: 250, packPrice: 3.45, trimLossPct: 0.02, supplier: 'Meadow Dairy' },
    { key: 'flour', name: 'Plain Flour', unit: 'g', packQty: 1000, packPrice: 1.6, trimLossPct: 0.03, supplier: 'Stone Mill' },
    { key: 'caster', name: 'Caster Sugar', unit: 'g', packQty: 1000, packPrice: 2.1, trimLossPct: 0.01, supplier: 'Stone Mill' },
    { key: 'brown', name: 'Dark Muscovado Sugar', unit: 'g', packQty: 500, packPrice: 2.4, trimLossPct: 0.02, supplier: 'Stone Mill' },
    { key: 'icing', name: 'Icing Sugar', unit: 'g', packQty: 500, packPrice: 1.5, trimLossPct: 0.03, supplier: 'Stone Mill' },
    { key: 'eggs', name: 'Free-Range Eggs', unit: 'each', packQty: 12, packPrice: 4.2, trimLossPct: 0.02, supplier: 'Hilltop Farm' },
    { key: 'darkChoc', name: '70% Dark Chocolate', unit: 'g', packQty: 500, packPrice: 7.8, trimLossPct: 0.04, supplier: 'Cacao Works' },
    { key: 'whiteChoc', name: 'White Chocolate Couverture', unit: 'g', packQty: 500, packPrice: 7.4, trimLossPct: 0.04, supplier: 'Cacao Works' },
    { key: 'cocoa', name: 'Dutch-Process Cocoa', unit: 'g', packQty: 250, packPrice: 4.6, trimLossPct: 0.02, supplier: 'Cacao Works' },
    { key: 'almond', name: 'Ground Almonds', unit: 'g', packQty: 500, packPrice: 6.9, trimLossPct: 0.02, supplier: 'Orchard Nuts' },
    { key: 'hazelnut', name: 'Roasted Hazelnuts', unit: 'g', packQty: 500, packPrice: 8.5, trimLossPct: 0.05, supplier: 'Orchard Nuts' },
    { key: 'pistachio', name: 'Shelled Pistachios', unit: 'g', packQty: 250, packPrice: 9.2, trimLossPct: 0.04, supplier: 'Orchard Nuts' },
    { key: 'cranberry', name: 'Dried Cranberries', unit: 'g', packQty: 500, packPrice: 4.8, trimLossPct: 0.02, supplier: 'Orchard Nuts' },
    { key: 'peel', name: 'Candied Orange Peel', unit: 'g', packQty: 250, packPrice: 3.9, trimLossPct: 0.03, supplier: 'Citrus Guild' },
    { key: 'ginger', name: 'Stem Ginger in Syrup', unit: 'g', packQty: 350, packPrice: 4.5, trimLossPct: 0.05, supplier: 'Spice House' },
    { key: 'treacle', name: 'Black Treacle', unit: 'g', packQty: 450, packPrice: 2.3, trimLossPct: 0.04, supplier: 'Spice House' },
    { key: 'golden', name: 'Golden Syrup', unit: 'g', packQty: 450, packPrice: 2.1, trimLossPct: 0.04, supplier: 'Spice House' },
    { key: 'honey', name: 'Wildflower Honey', unit: 'g', packQty: 340, packPrice: 4.9, trimLossPct: 0.03, supplier: 'Hilltop Farm' },
    { key: 'vanilla', name: 'Vanilla Bean Paste', unit: 'ml', packQty: 100, packPrice: 12.5, trimLossPct: 0.02, supplier: 'Spice House' },
    { key: 'cardamom', name: 'Ground Cardamom', unit: 'g', packQty: 50, packPrice: 4.2, trimLossPct: 0.01, supplier: 'Spice House' },
    { key: 'cinnamon', name: 'Ceylon Cinnamon', unit: 'g', packQty: 100, packPrice: 3.1, trimLossPct: 0.01, supplier: 'Spice House' },
    { key: 'gingerPow', name: 'Ground Ginger', unit: 'g', packQty: 100, packPrice: 2.4, trimLossPct: 0.01, supplier: 'Spice House' },
    { key: 'salt', name: 'Flaky Sea Salt', unit: 'g', packQty: 250, packPrice: 3.2, trimLossPct: 0, supplier: 'Coast Salt' },
    { key: 'cream', name: 'Double Cream', unit: 'ml', packQty: 600, packPrice: 3.3, trimLossPct: 0.03, supplier: 'Meadow Dairy' },
    { key: 'oats', name: 'Jumbo Rolled Oats', unit: 'g', packQty: 1000, packPrice: 1.9, trimLossPct: 0.01, supplier: 'Stone Mill' },
    { key: 'espresso', name: 'Espresso Powder', unit: 'g', packQty: 100, packPrice: 5.4, trimLossPct: 0.01, supplier: 'Roast Guild' },
    { key: 'peppermint', name: 'Peppermint Extract', unit: 'ml', packQty: 50, packPrice: 3.8, trimLossPct: 0.01, supplier: 'Spice House' },
    { key: 'lemon', name: 'Unwaxed Lemons', unit: 'each', packQty: 6, packPrice: 2.6, trimLossPct: 0.1, supplier: 'Citrus Guild' },
    { key: 'marzipan', name: 'Almond Marzipan', unit: 'g', packQty: 500, packPrice: 5.2, trimLossPct: 0.03, supplier: 'Orchard Nuts' },
    { key: 'jam', name: 'Raspberry Conserve', unit: 'g', packQty: 340, packPrice: 3.4, trimLossPct: 0.04, supplier: 'Hilltop Farm' },
  ];

  const byKey = new Map<string, string>();
  for (const s of supplySpecs) {
    const created = await supplyRepo.create({
      name: s.name,
      unit: s.unit,
      packQty: s.packQty,
      packPrice: s.packPrice,
      trimLossPct: s.trimLossPct,
      supplier: s.supplier,
      updatedAt: s.key === 'butter' ? daysAgo(ctx.now, 21) : daysAgo(ctx.now, 45),
      updatedBy: treasurer.displayName,
    });
    byKey.set(s.key, created.id);
  }

  // Butter up 38% three weeks ago (2.50 -> 3.45)
  await changeRepo.create({
    supplyId: byKey.get('butter')!,
    at: daysAgo(ctx.now, 21),
    oldPrice: 2.5,
    newPrice: 3.45,
    note: 'Winter dairy wholesale surcharge (+38%)',
    bySub: treasurer.sub,
  });
  await changeRepo.create({
    supplyId: byKey.get('darkChoc')!,
    at: daysAgo(ctx.now, 14),
    oldPrice: 6.8,
    newPrice: 7.8,
    note: 'Cocoa bean harvest adjustment (+14.7%)',
    bySub: treasurer.sub,
  });

  // 8 Tin Products
  const addTin = async (
    spec: Omit<Schema['TinProduct'], 'id'>,
    ingredients: Array<[string, number]>,
  ) => {
    const p = await productRepo.create(spec);
    for (const [key, qty] of ingredients) {
      await lineRepo.create({
        tinProductId: p.id,
        supplyId: byKey.get(key)!,
        qty,
        ownerSub: spec.ownerSub,
      });
    }
    return p;
  };

  // 1. All-Butter Shortbread Tin (stale after butter jump, butter is #1 sensitivity)
  await addTin(
    {
      name: 'All-Butter Shortbread Tin',
      ownerSub: treasurer.sub,
      ownerName: treasurer.displayName,
      batchPieces: 48,
      breakagePct: 0.04,
      piecesPerTin: 12,
      labourMinPerBatch: 30,
      packagingCost: 1.5,
      targetMarginPct: 0.42,
      listPrice: 12.95,
      status: 'stale',
    },
    [
      ['butter', 500],
      ['flour', 700],
      ['caster', 240],
      ['salt', 12],
    ],
  );

  // 2. Spiced Gingerbread Stars (healthy margin)
  await addTin(
    {
      name: 'Spiced Gingerbread Stars',
      ownerSub: treasurer.sub,
      ownerName: treasurer.displayName,
      batchPieces: 60,
      breakagePct: 0.05,
      piecesPerTin: 15,
      labourMinPerBatch: 35,
      packagingCost: 1.4,
      targetMarginPct: 0.45,
      listPrice: 13.5,
      status: 'priced',
    },
    [
      ['flour', 600],
      ['butter', 220],
      ['brown', 250],
      ['treacle', 180],
      ['gingerPow', 20],
      ['cinnamon', 15],
    ],
  );

  // 3. Pistachio Cranberry Biscotti (below target margin)
  await addTin(
    {
      name: 'Pistachio Cranberry Biscotti',
      ownerSub: sellerSam.sub,
      ownerName: sellerSam.displayName,
      batchPieces: 40,
      breakagePct: 0.05,
      piecesPerTin: 10,
      labourMinPerBatch: 45,
      packagingCost: 1.6,
      targetMarginPct: 0.42,
      listPrice: 13.95,
      status: 'priced',
    },
    [
      ['flour', 500],
      ['pistachio', 220],
      ['cranberry', 180],
      ['caster', 260],
      ['eggs', 4],
      ['vanilla', 15],
    ],
  );

  // 4. Dark Chocolate Florentines (priced UNDER cost!)
  await addTin(
    {
      name: 'Dark Chocolate Florentines',
      ownerSub: sellerSam.sub,
      ownerName: sellerSam.displayName,
      batchPieces: 36,
      breakagePct: 0.08,
      piecesPerTin: 12,
      labourMinPerBatch: 50,
      packagingCost: 1.8,
      targetMarginPct: 0.4,
      listPrice: 9.5,
      status: 'priced',
    },
    [
      ['darkChoc', 400],
      ['almond', 300],
      ['butter', 200],
      ['cream', 250],
      ['peel', 180],
      ['golden', 150],
    ],
  );

  // 5. Cardamom Butter Sablés (healthy margin)
  await addTin(
    {
      name: 'Cardamom Butter Sablés',
      ownerSub: treasurer.sub,
      ownerName: treasurer.displayName,
      batchPieces: 52,
      breakagePct: 0.04,
      piecesPerTin: 12,
      labourMinPerBatch: 30,
      packagingCost: 1.5,
      targetMarginPct: 0.4,
      listPrice: 13.95,
      status: 'priced',
    },
    [
      ['butter', 360],
      ['flour', 540],
      ['icing', 180],
      ['cardamom', 18],
      ['eggs', 2],
    ],
  );

  // 6. Hazelnut Espresso Crescents (below target margin)
  await addTin(
    {
      name: 'Hazelnut Espresso Crescents',
      ownerSub: sellerJordan.sub,
      ownerName: sellerJordan.displayName,
      batchPieces: 44,
      breakagePct: 0.06,
      piecesPerTin: 11,
      labourMinPerBatch: 40,
      packagingCost: 1.55,
      targetMarginPct: 0.42,
      listPrice: 12.5,
      status: 'priced',
    },
    [
      ['hazelnut', 300],
      ['butter', 280],
      ['flour', 420],
      ['icing', 160],
      ['espresso', 20],
    ],
  );

  // 7. Stem Ginger Oat Rounds (healthy margin)
  await addTin(
    {
      name: 'Stem Ginger Oat Rounds',
      ownerSub: sellerJordan.sub,
      ownerName: sellerJordan.displayName,
      batchPieces: 48,
      breakagePct: 0.04,
      piecesPerTin: 12,
      labourMinPerBatch: 25,
      packagingCost: 1.35,
      targetMarginPct: 0.44,
      listPrice: 11.95,
      status: 'priced',
    },
    [
      ['oats', 400],
      ['flour', 300],
      ['butter', 240],
      ['ginger', 220],
      ['golden', 160],
    ],
  );

  // 8. Raspberry Linzer Rounds (healthy margin)
  await addTin(
    {
      name: 'Raspberry Linzer Rounds',
      ownerSub: treasurer.sub,
      ownerName: treasurer.displayName,
      batchPieces: 40,
      breakagePct: 0.05,
      piecesPerTin: 10,
      labourMinPerBatch: 35,
      packagingCost: 1.5,
      targetMarginPct: 0.4,
      listPrice: 14.5,
      status: 'priced',
    },
    [
      ['flour', 450],
      ['almond', 200],
      ['butter', 260],
      ['jam', 240],
      ['icing', 120],
      ['lemon', 2],
    ],
  );
}
