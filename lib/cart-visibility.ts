/**
 * Routes where the digital-store cart UI is hidden.
 *
 * The Unscroll landing pages are app-download pages, not store pages: the cart
 * icon and the "Cart khaali hai" drawer only add noise (and an irrelevant
 * commercial signal) there.
 */
const HIDDEN_PREFIXES = ["/unscroll"];

export function isCartHidden(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return HIDDEN_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
