// The offers Ledge counts booking clicks for, with their list prices (CAD). Names and prices
// must match Ledge → CJS → Leads → What counts as a lead. The server takes the price from
// here, never from the browser.
import { ONLINE_REVIEW } from '../online-review/config';

export const OTHER_BOOKING = 'Other booking';

export const LEDGE_OFFERS: Record<string, number | null> = {
  'Game Essentials Lesson': 170,
  'Total Game Tune-Up': 750,
  'Complete Player Development Program': 1400,
  'First Lesson Assessment': 99,
  'Game Essentials Lesson (Semi-private)': 90,
  'Total Game Tune-Up (Semi-private)': 425,
  'Complete Player Development Program (Semi-private)': 800,
  [ONLINE_REVIEW.name]: ONLINE_REVIEW.price,
  [OTHER_BOOKING]: null,
};

// The pricing section's package name and type → the Ledge offer name.
export function pricingOffer(packageName: string, packageType: string): string {
  const name = packageType === 'Semi-Private' ? `${packageName} (Semi-private)` : packageName;
  return name in LEDGE_OFFERS ? name : OTHER_BOOKING;
}
