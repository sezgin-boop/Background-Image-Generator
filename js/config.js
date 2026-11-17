// Store settings for Hueloop Pro. The two checkout links come from the Lemon Squeezy dashboard
// (live mode: Products → each plan → Share → Checkout URL).

export const PRO = {
  // Where buyers pay (Lemon Squeezy checkout links). Empty: the upgrade screen says
  // checkout is coming soon.
  checkoutMonthly: 'https://hueloop.lemonsqueezy.com/checkout/buy/a7e2bbf4-507d-460c-8a0c-cd38037d7e79',
  checkoutLifetime: 'https://hueloop.lemonsqueezy.com/checkout/buy/0e7aa05d-ef8d-4565-94ef-02723ac89be9',
  // Shown on the home page and the upgrade screen, in the store's currency. What buyers pay is set
  // in Lemon Squeezy: keep the two in step. priceMonthlyTag is a small tag on the monthly plan, and
  // priceMonthlyWas an earlier price shown crossed out next to it (empty: none). In the EU a
  // crossed-out price must be the lowest one charged in the 30 days before.
  priceMonthly: '€5.99',
  priceMonthlyTag: 'Launch price',
  priceMonthlyWas: '',
  priceLifetime: '€34.99',
  // A time-limited deal on Pro (js/deal.js): the checkout links carry this discount code, and the
  // pop-up card (js/ui/nudge.js) offers it to people who showed interest in Pro. Make the same code
  // in Lemon Squeezy first (Store → Discounts: this code, this percent, both products, ending on
  // this date); an empty code offers no deal anywhere.
  deal: { code: '', percent: 30, name: 'Holiday deal', ends: '2027-01-07T00:00:00+02:00' },
  // License checks go through the site's own server function (functions/api/license.js).
  licenseApi: '/api/license',
  // Where subscribers manage or cancel their plan and find their license key.
  manageUrl: 'https://app.lemonsqueezy.com/my-orders',
  // Shown to members for help with billing or a license (the same address as on the legal pages).
  supportEmail: 'sezginkyazim@gmail.com',
  // Checks the license tokens signed by the license server (its private half is the
  // LICENSE_SIGNING_KEY secret in Cloudflare). Public by design: it can only check, not sign.
  publicKey: { kty: 'EC', crv: 'P-256', x: 'c0fX1DjUSQ4VQFS5-8yI4XFH9DC7pe4z29fUHG23VxM', y: 'oMo51drKQeoBDNahwYhhKENmO7oJ9GKSiyzGkA96gaE' },
};
