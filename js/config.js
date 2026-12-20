// Store settings for Hueloop Pro. The two checkout links come from the Lemon Squeezy dashboard
// (live mode: Products → each plan → Share → Checkout URL).

export const PRO = {
  // Where buyers pay (Lemon Squeezy checkout links). Empty: the upgrade screen says
  // checkout is coming soon.
  checkoutMonthly: 'https://hueloop.lemonsqueezy.com/checkout/buy/a7e2bbf4-507d-460c-8a0c-cd38037d7e79',
  checkoutLifetime: 'https://hueloop.lemonsqueezy.com/checkout/buy/0e7aa05d-ef8d-4565-94ef-02723ac89be9',
  // Stripe's payment links (Managed Payments, live), for when sales move from Lemon Squeezy: they
  // take over from the two above when `sales` is 'stripe' (checkoutUrl in js/deal.js). Not before
  // the webhook is set up (functions/api/stripe), or a buyer would pay without getting Pro.
  sales: 'lemonsqueezy',
  stripeMonthly: 'https://buy.stripe.com/bJeeVc4Lw4Qjb6Ocw587K03',
  stripeLifetime: 'https://buy.stripe.com/00wbJ0cdY0A3deW2Vv87K02',
  // Shown on the home page and the upgrade screen, in the store's currency. What buyers pay is set
  // in Lemon Squeezy: keep the two in step. priceMonthlyTag is a small tag on the monthly plan, and
  // priceMonthlyWas an earlier price shown crossed out next to it (empty: none). In the EU a
  // crossed-out price must be the lowest one charged in the 30 days before.
  priceMonthly: '€5.99',
  priceMonthlyTag: 'Launch price',
  priceMonthlyWas: '',
  priceLifetime: '€34.99',
  // License checks go through the site's own server function (functions/api/license.js).
  licenseApi: '/api/license',
  // Where subscribers manage or cancel their plan and find their license key.
  manageUrl: 'https://app.lemonsqueezy.com/my-orders',
  // Where Stripe buyers manage their subscription (Stripe's customer portal login link; signed-in
  // buyers go straight to theirs). The sandbox's for now: the live one replaces it when sales move.
  manageUrlStripe: 'https://billing.stripe.com/p/login/test_8x2eVc4Mm2Kx0Sk9oq5sA00',
  // Shown to members for help with billing or a license (the same address as on the legal pages).
  supportEmail: 'sezginkyazim@gmail.com',
  // Checks the license tokens signed by the license server (its private half is the
  // LICENSE_SIGNING_KEY secret in Cloudflare). Public by design: it can only check, not sign.
  publicKey: { kty: 'EC', crv: 'P-256', x: 'c0fX1DjUSQ4VQFS5-8yI4XFH9DC7pe4z29fUHG23VxM', y: 'oMo51drKQeoBDNahwYhhKENmO7oJ9GKSiyzGkA96gaE' },
};
