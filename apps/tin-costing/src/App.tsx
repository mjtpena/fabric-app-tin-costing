import { Route, Routes } from 'react-router-dom';

import { AboutPage } from './pages/AboutPage';
import { FairTableSignPage } from './pages/FairTableSignPage';
import { HomePage } from './pages/HomePage';
import { MarginLedgerPage } from './pages/MarginLedgerPage';
import { PriceListPage } from './pages/PriceListPage';
import { WhatIfDialPage } from './pages/WhatIfDialPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/price-list" element={<PriceListPage />} />
      <Route path="/what-if" element={<WhatIfDialPage />} />
      <Route path="/sign" element={<FairTableSignPage />} />
      <Route path="/ledger" element={<MarginLedgerPage />} />
      <Route path="/about" element={<AboutPage />} />
    </Routes>
  );
}
