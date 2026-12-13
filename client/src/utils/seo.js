const DEFAULT_TITLE = 'Digital Memory Lane — AI Heritage Guides & Indian Tourism Portal';
const DEFAULT_DESCRIPTION =
  "Explore India's timeless temples, forts, caves, and river ghats on Digital Memory Lane with AI heritage guides, multilingual audio narration, and nearby discovery.";

/**
 * Converts a destination name into a URL-safe lowercase slug.
 * Must stay aligned with server/utils/slug.js.
 */
export function slugifyPlaceName(name = '') {
  return String(name)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function upsertMeta(attrName, attrValue, content) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href) {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function updatePlaceJsonLd(place, canonicalUrl) {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById('place-jsonld');

  if (!place) {
    if (existing) existing.remove();
    return;
  }

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'TouristAttraction',
    name: place.name,
    description: place.description || place.detailedDescription || DEFAULT_DESCRIPTION,
    url: canonicalUrl,
    image: place.image || `${window.location.origin}/og-image.png`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: place.location || 'India',
      addressCountry: 'IN',
    },
  };

  if (place.rating && place.reviews) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(place.rating),
      reviewCount: Number(place.reviews),
      bestRating: 5,
    };
  }

  const scriptEl = existing || document.createElement('script');
  scriptEl.id = 'place-jsonld';
  scriptEl.type = 'application/ld+json';
  scriptEl.textContent = JSON.stringify(schema);
  if (!existing) {
    document.head.appendChild(scriptEl);
  }
}

/**
 * Updates document title, meta description, canonical link, Open Graph / Twitter
 * tags, robots directive, and TouristAttraction JSON-LD for the active view/place.
 */
export function updatePageSeo({ place = null, activeView = 'home' } = {}) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const origin = window.location.origin;

  if (activeView === 'admin' || activeView === 'user') {
    const viewTitle =
      activeView === 'admin'
        ? 'Admin Dashboard — Digital Memory Lane'
        : 'Traveler Dashboard — Digital Memory Lane';
    document.title = viewTitle;
    upsertMeta('name', 'robots', 'noindex, nofollow');
    upsertMeta('name', 'description', DEFAULT_DESCRIPTION);
    upsertCanonical(`${origin}/`);
    updatePlaceJsonLd(null, `${origin}/`);
    return;
  }

  upsertMeta(
    'name',
    'robots',
    'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
  );

  if (place) {
    const slug = slugifyPlaceName(place.name);
    const placeUrl = slug ? `${origin}/places/${slug}` : `${origin}/`;
    const title = `${place.name}${place.location ? ` (${place.location})` : ''} — Digital Memory Lane`;
    const description = (
      place.description ||
      place.detailedDescription ||
      DEFAULT_DESCRIPTION
    ).slice(0, 160);
    const image = place.image || `${origin}/og-image.png`;

    document.title = title;
    upsertMeta('name', 'description', description);
    upsertCanonical(placeUrl);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', placeUrl);
    upsertMeta('property', 'og:image', image);
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', image);
    updatePlaceJsonLd(place, placeUrl);
    return;
  }

  const homeUrl = `${origin}/`;
  const defaultOgImage = `${origin}/og-image.png`;
  document.title = DEFAULT_TITLE;
  upsertMeta('name', 'description', DEFAULT_DESCRIPTION);
  upsertCanonical(homeUrl);
  upsertMeta('property', 'og:title', DEFAULT_TITLE);
  upsertMeta('property', 'og:description', DEFAULT_DESCRIPTION);
  upsertMeta('property', 'og:url', homeUrl);
  upsertMeta('property', 'og:image', defaultOgImage);
  upsertMeta('name', 'twitter:title', DEFAULT_TITLE);
  upsertMeta('name', 'twitter:description', DEFAULT_DESCRIPTION);
  upsertMeta('name', 'twitter:image', defaultOgImage);
  updatePlaceJsonLd(null, homeUrl);
}
