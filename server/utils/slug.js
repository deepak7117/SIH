/**
 * Converts a destination name into a URL-safe lowercase slug.
 * Mirrors the client-side slug helper so sitemap URLs and deep links match.
 */
export function slugifyPlaceName(name = '') {
  return String(name)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
