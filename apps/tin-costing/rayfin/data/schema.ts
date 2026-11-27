import { AppMarker } from './AppMarker.js';
import { Person } from './Person.js';
import { PriceChange } from './PriceChange.js';
import { Rates } from './Rates.js';
import { Supply } from './Supply.js';
import { TinLine } from './TinLine.js';
import { TinProduct } from './TinProduct.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  Supply: Supply;
  PriceChange: PriceChange;
  TinProduct: TinProduct;
  TinLine: TinLine;
  Rates: Rates;
};

export const schema = [Person, AppMarker, Supply, PriceChange, TinProduct, TinLine, Rates];
