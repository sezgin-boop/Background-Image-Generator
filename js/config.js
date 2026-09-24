// Store settings for Hueloop Pro. Fill in the two checkout links from your Lemon Squeezy
// dashboard (Products → Hueloop Pro → each variant → Share → Checkout URL).

export const PRO = {
  // Where buyers pay. Leave empty until the store is set up: the upgrade screen then says
  // checkout is coming soon.
  checkoutMonthly: '',
  checkoutLifetime: '',
  // Shown on the upgrade screen.
  priceMonthly: '$4.99',
  priceLifetime: '$29.99',
  // License checks go through the site's own server function (functions/api/license.js).
  licenseApi: '/api/license',
  // Where subscribers manage or cancel their plan and find their license key.
  manageUrl: 'https://app.lemonsqueezy.com/my-orders',
};
