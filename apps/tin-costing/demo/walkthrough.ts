import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  appId: 'tin-costing',
  title: 'Tin Costing',
  scenes: [
    {
      name: 'The tin lid',
      path: '/',
      say: [
        'Gift tins at the winter fair are often priced by guesswork, and when butter jumps thirty-eight percent, the margin disappears overnight.',
        'Tin Costing turns each product into an embossed biscuit-tin lid: inner arcs show every ingredient, middle arcs show packaging, labour, energy and overhead, and the outer ring shows margin.',
        'A dashed ghost outline marks last month’s cost, while the rack below orders every tin from weakest margin to strongest.',
      ],
      act: async (page) => {
        await page.waitForSelector('[data-testid^="active-lid-"]');
      },
    },
    {
      name: 'Lenses and Today',
      path: '/',
      say: [
        'Switching to the Sensitivity lens shows which tins move most when an ingredient spikes.',
        'In the Today panel, Dark Chocolate Florentines is flagged as priced under cost; selecting it brings its lid into focus.',
      ],
      act: async (page) => {
        await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Sensitivity/ }).click();
        await page.getByRole('button', { name: /Dark Chocolate Florentines priced under cost/ }).click();
      },
    },
    {
      name: 'What-if dial',
      path: '/what-if',
      say: [
        'On the What-if dial, the sensitivity tornado ranks Unsalted Butter first for All-Butter Shortbread.',
        'Dragging the price-shock dial immediately shows the new cost per tin, margin, and break-even price.',
      ],
      act: async (page) => {
        await page.waitForSelector('[data-testid="sens-rank-1"]');
      },
    },
    {
      name: 'Price list governance',
      path: '/price-list',
      say: [
        'When the treasurer updates a supply price by more than ten percent, a note is required, a PriceChange record is written, and every dependent tin is marked stale until re-priced.',
      ],
      act: async (page) => {
        await page.getByLabel('New pack price (£)').fill('4.20');
      },
    },
  ],
};
