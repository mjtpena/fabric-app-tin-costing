/**
 * App configuration. No React imports here: tools/seed-fabric.mjs loads this file in Node to export seed rows.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  { sub: 'demo-treasurer', name: 'Alex Rivera', email: 'alex@example.com', isAdmin: true, role: 'Treasurer' },
  { sub: 'demo-seller-sam', name: 'Sam Taylor', email: 'sam@example.com', isAdmin: false, role: 'Seller' },
  { sub: 'demo-seller-jordan', name: 'Jordan Lin', email: 'jordan@example.com', isAdmin: false, role: 'Seller' },
];

export const config: AppConfig<Schema> = {
  appId: 'tin-costing',
  title: 'Tin Costing',
  tagline: 'Recipe costing, margin pricing, and supply sensitivity for gift tins',
  accent: 'blue',
  logoPaths: [
    'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z',
    'M12 6.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11Z',
    'M12 3v3.5',
    'M17.5 12h3.5',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Lids', end: true },
    { to: '/price-list', label: 'Price list' },
    { to: '/what-if', label: 'What-if dial' },
    { to: '/sign', label: 'Fair table sign' },
    { to: '/ledger', label: 'Margin ledger' },
    { to: '/about', label: 'About' },
  ],
};
