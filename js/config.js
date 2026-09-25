// Store settings for Hueloop Pro. Fill in the two checkout links from your Lemon Squeezy
// dashboard (Products → Hueloop Pro → each variant → Share → Checkout URL).

export const PRO = {
  // Where buyers pay (Lemon Squeezy checkout links). Empty: the upgrade screen says
  // checkout is coming soon.
  checkoutMonthly: 'https://hueloop.lemonsqueezy.com/checkout/buy/71a7f229-a16b-4bbc-af07-3cbf5b5d5d50',
  checkoutLifetime: 'https://hueloop.lemonsqueezy.com/checkout/buy/f61f7c10-a2cb-4579-9ec9-e1d34766b4a4',
  // Shown on the upgrade screen.
  priceMonthly: '$4.99',
  priceLifetime: '$29.99',
  // License checks go through the site's own server function (functions/api/license.js).
  licenseApi: '/api/license',
  // Where subscribers manage or cancel their plan and find their license key.
  manageUrl: 'https://app.lemonsqueezy.com/my-orders',
  // Checks the license tokens signed by the license server (its private half is the
  // LICENSE_SIGNING_KEY secret in Cloudflare). Public by design: it can only check, not sign.
  publicKey: { kty: 'EC', crv: 'P-256', x: 'c0fX1DjUSQ4VQFS5-8yI4XFH9DC7pe4z29fUHG23VxM', y: 'oMo51drKQeoBDNahwYhhKENmO7oJ9GKSiyzGkA96gaE' },
};
