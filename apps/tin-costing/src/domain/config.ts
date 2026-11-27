/**
 * Tin Costing thresholds and pricing constants.
 */
export const COSTING_CONFIG = {
  /** Supply price change threshold (%) that requires a note and marks dependent tins stale (Rule 5). */
  STALE_PCT: 0.1,
  /** Sensitivity shock percentage (+20%) for tornado ranking (Rule 4). */
  SENSITIVITY_SHOCK_PCT: 0.2,
  /** Charm price rounding tolerance (±3%) around raw target price (Rule 3). */
  CHARM_TOLERANCE_PCT: 0.03,
  /** Supported charm endings (.50 and .95). */
  CHARM_ENDINGS: [0.5, 0.95] as readonly number[],
} as const;
