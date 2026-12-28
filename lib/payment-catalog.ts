/** Canonical offer for new prepaid checkout; legacy annual purchases are unchanged. */
export const MONTHLY_PASS = {
  id: 'premium_monthly',
  version: 1,
  amountPaise: 9900,
  currency: 'INR',
  durationDays: 30,
} as const;

export function getPurchasableOffer(plan: unknown) {
  return plan === MONTHLY_PASS.id ? MONTHLY_PASS : null;
}

export function formatOfferPrice(amountPaise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 2,
    minimumFractionDigits: amountPaise % 100 === 0 ? 0 : 2,
  }).format(amountPaise / 100);
}

/** Fail closed. No live key may create an order on this implementation. */
export function isTestCheckoutEnabled(config: {
  mode?: string;
  keyId?: string;
  keySecret?: string;
  webhookSecret?: string;
  databaseUrl?: string;
  stagingDatabaseUrl?: string;
}): boolean {
  const { mode, keyId, keySecret, webhookSecret, databaseUrl, stagingDatabaseUrl } = config;
  return mode === 'test' &&
    Boolean(keyId?.startsWith('rzp_test_') && keySecret && webhookSecret &&
      databaseUrl && stagingDatabaseUrl && databaseUrl === stagingDatabaseUrl);
}

/** All sandbox callers must use the same isolated configuration. */
export function makeOrderReceipt(uuid: string): string {
  return `gp_${uuid}`;
}
