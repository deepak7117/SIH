import express from 'express';
import mongoose from 'mongoose';
import Place from '../models/Place.js';
import { slugifyPlaceName } from '../utils/slug.js';

const router = express.Router();

function resolveOrigin(req) {
  const protoHeader = req.headers['x-forwarded-proto'];
  const hostHeader = req.headers['x-forwarded-host'] || req.get('host');
  const proto = (typeof protoHeader === 'string' ? protoHeader.split(',')[0].trim() : '') || req.protocol || 'https';
  const host = (typeof hostHeader === 'string' ? hostHeader.split(',')[0].trim() : '') || 'digitalmemory.in';
  return `${proto}://${host}`;
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatDate(dateValue) {
  const d = dateValue ? new Date(dateValue) : new Date();
  if (Number.isNaN(d.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }
  return d.toISOString().slice(0, 10);
}

export function handleRobotsTxt(req, res) {
  const origin = resolveOrigin(req);
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /admin',
    'Disallow: /dashboard',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
  res.status(200).send(body);
}

export async function handleSitemapXml(req, res) {
  const origin = resolveOrigin(req);
  const today = new Date().toISOString().slice(0, 10);

  const urls = [
    {
      loc: `${origin}/`,
      lastmod: today,
      changefreq: 'daily',
      priority: '1.0',
    },
  ];

  // Fetch published places from MongoDB if connected; wait briefly if still connecting.
  try {
    if (mongoose.connection.readyState === 2) {
      await Promise.race([
        mongoose.connection.asPromise(),
        new Promise((resolve) => setTimeout(resolve, 2500)),
      ]);
    }

    if (mongoose.connection.readyState === 1) {
      const places = await Place.find({ isPublished: { $ne: false } })
        .select('name updatedAt createdAt')
        .sort({ updatedAt: -1 })
        .lean()
        .maxTimeMS(3000);

      const seenSlugs = new Set();
      for (const place of places) {
        const slug = slugifyPlaceName(place.name);
        if (!slug || seenSlugs.has(slug)) continue;
        seenSlugs.add(slug);

        urls.push({
          loc: `${origin}/places/${slug}`,
          lastmod: formatDate(place.updatedAt || place.createdAt),
          changefreq: 'weekly',
          priority: '0.8',
        });
      }
    }
  } catch (err) {
    console.warn('Sitemap MongoDB query skipped:', err.message);
  }

  const xmlItems = urls
    .map(
      (entry) =>
        `  <url>\n` +
        `    <loc>${escapeXml(entry.loc)}</loc>\n` +
        `    <lastmod>${entry.lastmod}</lastmod>\n` +
        `    <changefreq>${entry.changefreq}</changefreq>\n` +
        `    <priority>${entry.priority}</priority>\n` +
        `  </url>`
    )
    .join('\n');

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    `${xmlItems}\n` +
    `</urlset>\n`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400');
  res.status(200).send(xml);
}

router.get('/robots.txt', handleRobotsTxt);
router.get('/sitemap.xml', handleSitemapXml);

export default router;
