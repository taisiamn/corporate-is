export function prefetchLogin() {
  void import('../pages/LoginPage').catch(() => {})
}

export function prefetchCheckout() {
  void import('../pages/CheckoutPage').catch(() => {})
}
