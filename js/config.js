// Store settings for Hueloop Pro. The two checkout links come from the Lemon Squeezy dashboard
// (live mode: Products → each plan → Share → Checkout URL).

export const PRO = {
  // Where buyers pay (Lemon Squeezy checkout links). Empty: the upgrade screen says
  // checkout is coming soon.
  checkoutMonthly: 'https://hueloop.lemonsqueezy.com/checkout/buy/a7e2bbf4-507d-460c-8a0c-cd38037d7e79',
  checkoutLifetime: 'https://hueloop.lemonsqueezy.com/checkout/buy/0e7aa05d-ef8d-4565-94ef-02723ac89be9',
  // Shown on the home page and the upgrade screen, in the store's currency. What buyers pay is set
  // in Lemon Squeezy: keep the two in step. priceMonthlyWas shows crossed out next to the monthly
  // price (empty: no crossed-out price).
  priceMonthly: '€5.99',
  priceMonthlyWas: '€7.99',
  priceLifetime: '€34.99',
  // License checks go through the site's own server function (functions/api/license.js).
  licenseApi: '/api/license',
  // Where subscribers manage or cancel their plan and find their license key.
  manageUrl: 'https://app.lemonsqueezy.com/my-orders',
  // Checks the license tokens signed by the license server (its private half is the
  // LICENSE_SIGNING_KEY secret in Cloudflare). Public by design: it can only check, not sign.
  publicKey: { kty: 'EC', crv: 'P-256', x: 'c0fX1DjUSQ4VQFS5-8yI4XFH9DC7pe4z29fUHG23VxM', y: 'oMo51drKQeoBDNahwYhhKENmO7oJ9GKSiyzGkA96gaE' },
};
