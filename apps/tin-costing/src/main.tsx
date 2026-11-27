import { Disc, Info, Printer, ReceiptText, Sliders, TrendingUp } from 'lucide-react';
import { mountApp } from '@x10/shared/runtime';

import { App } from './App';
import { config } from './app.config';
import './index.css';

const icons: Record<string, typeof Disc> = {
  '/': Disc,
  '/price-list': ReceiptText,
  '/what-if': Sliders,
  '/sign': Printer,
  '/ledger': TrendingUp,
  '/about': Info,
};

const nav = config.nav.map((item) => {
  const Icon = icons[item.to];
  return {
    ...item,
    icon: Icon ? <Icon className="h-4 w-4" /> : undefined,
  };
});

mountApp({ ...config, nav }, <App />);
