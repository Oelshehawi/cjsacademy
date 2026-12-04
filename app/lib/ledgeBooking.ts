// Browser side of Ledge booking clicks: tells the site's own endpoint which offer's booking
// page was opened. Once per offer per browser session, and it never delays the booking page.
export function sendBookingClick(offer: string) {
  try {
    const key = `ledge_booking:${offer}`;
    if (window.sessionStorage.getItem(key)) return;
    window.sessionStorage.setItem(key, '1');
    const body = new Blob([JSON.stringify({ offer, page: window.location.href })], { type: 'application/json' });
    navigator.sendBeacon('/api/ledge/booking-click', body);
  } catch {
    // Storage or beacons blocked: the booking page still opens.
  }
}
