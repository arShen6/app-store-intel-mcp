import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const APP_INTEL_ACTOR = 'vayneshen~app-store-google-play-leads-reviews';
const ENRICHER_ACTOR = 'vayneshen~b2b-domain-contact-tech-enricher';

const SAMPLE_DATA = {
  sample: true,
  actorUrl: 'https://apify.com/vayneshen/app-store-google-play-leads-reviews',
  note: 'Curated real sample output. Set APIFY_TOKEN (free $5/mo Apify credits at https://console.apify.com/settings/integrations) to scrape any keyword or app across Google Play and 15+ Apple App Store countries.',
  sampleDeveloperLeads: [
    {
      store: 'google_play',
      appId: 'com.aisense.otter',
      appName: 'OtterAI Transcribe Voice Notes',
      installs: '5,000,000+',
      rating: 4.8,
      inAppPurchasesRange: '$12.99 - $99.99 per item',
      developerName: 'Otter.ai',
      developerEmail: 'support@otter.ai',
      developerPhone: '+1 209-730-0004',
      developerDomain: 'otter.ai',
    },
    {
      store: 'google_play',
      appId: 'io.labhouse.audioapp',
      appName: 'Summary - AI Note Taker',
      installs: '1,000,000+',
      rating: 4.59,
      inAppPurchasesRange: '$8.99 - $79.99 per item',
      developerName: 'Labhouse Mobile',
      developerEmail: 'help@summary.ai',
      developerPhone: '+1 628-230-4030',
      developerDomain: 'summary.ai',
    },
  ],
  samplePainDigest: {
    recordType: 'pain_digest',
    store: 'google_play',
    appId: 'com.duolingo',
    appName: 'Duolingo: Learn Languages',
    totalReviewsAnalyzed: 50,
    negativeSharePct: 100,
    churnRiskCount: 8,
    topPainPoints: [
      { tag: 'crash_bug', count: 5, sharePct: 10 },
      { tag: 'billing_subscription', count: 3, sharePct: 6 },
    ],
    buggiestVersions: [
      { appVersion: '6.106.7', reviewsInVersion: 32, crashBugMentions: 5 },
    ],
  },
};

export function getApifyToken() {
  return String(process.env.APIFY_TOKEN || process.env.APIFY_API_TOKEN || '').trim();
}

export function getSampleAppIntel() {
  return SAMPLE_DATA;
}

export async function runApifyActorSync(actorSlug, input, { maxTotalChargeUsd = 0.35 } = {}) {
  const token = getApifyToken();
  if (!token) {
    throw new Error(
      'Missing APIFY_TOKEN environment variable. Get a free $5/mo Apify API token at https://console.apify.com/settings/integrations and set APIFY_TOKEN in your MCP client config. Actor page: https://apify.com/vayneshen/app-store-google-play-leads-reviews'
    );
  }
  const qs = new URLSearchParams();
  if (maxTotalChargeUsd) qs.set('maxTotalChargeUsd', String(maxTotalChargeUsd));
  const url = `https://api.apify.com/v2/acts/${actorSlug}/run-sync-get-dataset-items?${qs.toString()}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Apify actor ${actorSlug} returned HTTP ${res.status}: ${errText.slice(0, 300)}`);
  }
  return res.json();
}

export function createAppStoreMcpServer() {
  const server = new McpServer({
    name: 'app-store-intel-mcp',
    version: '1.0.0',
  });

  server.tool(
    'scrape_app_developer_leads',
    'Discover mobile app publishers by keyword or direct Google Play / Apple App Store URLs/IDs and extract B2B developer leads: public developer email, legal business entity, phone number, office address, website, root domain, exact install counts, rating, and IAP price range. Zero proxies. Powered by vayneshen/app-store-google-play-leads-reviews on Apify (requires APIFY_TOKEN).',
    {
      searchQueries: z.array(z.string()).default([]).describe('Keywords to discover apps (e.g. ["ai note taker", "invoice maker"]).'),
      appUrlsOrIds: z.array(z.string()).default([]).describe('Direct Google Play URLs/package IDs (com.openai.chatgpt) or Apple App Store URLs/track IDs (6448311069).'),
      stores: z.array(z.enum(['google_play', 'apple_app_store'])).default(['google_play']).describe('Stores to search when searchQueries is provided.'),
      maxAppsPerQuery: z.number().int().min(1).max(30).default(12).describe('Max apps per search query per store.'),
      onlyAppsWithDeveloperEmail: z.boolean().default(true).describe('Only return profiles with a public developer email ($0 on skipped apps).'),
      countries: z.array(z.string()).default(['us']).describe('Storefront ISO-2 country codes.'),
    },
    async (args) => {
      try {
        const items = await runApifyActorSync(
          APP_INTEL_ACTOR,
          {
            searchQueries: args.searchQueries,
            appUrlsOrIds: args.appUrlsOrIds,
            stores: args.stores,
            mode: 'profiles_only',
            maxAppsPerQuery: args.maxAppsPerQuery,
            onlyAppsWithDeveloperEmail: args.onlyAppsWithDeveloperEmail,
            countries: args.countries,
          },
          { maxTotalChargeUsd: 0.3 }
        );
        return {
          content: [{ type: 'text', text: JSON.stringify({ count: items.length, actorUrl: 'https://apify.com/vayneshen/app-store-google-play-leads-reviews', profiles: items }, null, 2) }],
        };
      } catch (err) {
        return { isError: true, content: [{ type: 'text', text: String(err.message || err) }] };
      }
    }
  );

  server.tool(
    'analyze_app_review_pain_points',
    'Scrape multi-country Apple App Store reviews (concurrently across up to 20 storefronts to break Apple\'s 500/country RSS cap) and paginated Google Play reviews, tag 10 deterministic pain points (crash_bug, billing_subscription, login_auth, performance_slow, ads_spam, etc.), and emit a per-app pain_digest ranking buggiest versions & churn risk. Supports cross-run delta dedup ($0 on seen reviews). Requires APIFY_TOKEN.',
    {
      appUrlsOrIds: z.array(z.string()).min(1).max(10).describe('Google Play package IDs/URLs (e.g. "com.duolingo") and/or Apple App Store numeric IDs/URLs (e.g. "570060128").'),
      countries: z.array(z.string()).default(['us', 'gb', 'ca', 'au']).describe('Storefront ISO-2 country codes to poll concurrently.'),
      maxReviewsPerApp: z.number().int().min(10).max(500).default(50).describe('Max reviews per app.'),
      ratingFilter: z.array(z.number().int().min(1).max(5)).default([1, 2]).describe('Filter by star ratings (defaults to [1, 2] for negative pain-point analysis; pass [] for all stars).'),
      includePainDigest: z.boolean().default(true).describe('Emit executive pain_digest summary ranking top complaints and buggiest app versions.'),
      deduplicateAcrossRuns: z.boolean().default(false).describe('Skip already-seen reviews across scheduled runs ($0 on duplicates).'),
    },
    async (args) => {
      try {
        const items = await runApifyActorSync(
          APP_INTEL_ACTOR,
          {
            appUrlsOrIds: args.appUrlsOrIds,
            mode: 'reviews_only',
            countries: args.countries,
            maxReviewsPerApp: args.maxReviewsPerApp,
            sortBy: 'newest',
            ratingFilter: args.ratingFilter,
            includePainDigest: args.includePainDigest,
            deduplicateAcrossRuns: args.deduplicateAcrossRuns,
          },
          { maxTotalChargeUsd: 0.45 }
        );
        const digests = items.filter((x) => x.recordType === 'pain_digest');
        const reviews = items.filter((x) => x.recordType === 'review');
        return {
          content: [{ type: 'text', text: JSON.stringify({ digestsCount: digests.length, reviewsCount: reviews.length, actorUrl: 'https://apify.com/vayneshen/app-store-google-play-leads-reviews', digests, reviews: reviews.slice(0, 40) }, null, 2) }],
        };
      } catch (err) {
        return { isError: true, content: [{ type: 'text', text: String(err.message || err) }] };
      }
    }
  );

  server.tool(
    'enrich_developer_domains',
    'Enrich mobile app publisher domains (from developerDomain) with LinkedIn URLs, clean role emails, DNS MX/SPF/DMARC, 65+ tech stack & Shopify/GTM signals, and DACH Impressum via vayneshen/b2b-domain-contact-tech-enricher on Apify ($0.003/live domain). Requires APIFY_TOKEN.',
    {
      domains: z.array(z.string()).min(1).max(20).describe('Publisher domains (e.g. ["otter.ai", "duolingo.com"]).'),
    },
    async ({ domains }) => {
      try {
        const items = await runApifyActorSync(
          ENRICHER_ACTOR,
          { domains, maxSubpagesPerDomain: 2, includeSummary: true },
          { maxTotalChargeUsd: Math.max(0.1, domains.length * 0.005) }
        );
        return {
          content: [{ type: 'text', text: JSON.stringify(items, null, 2) }],
        };
      } catch (err) {
        return { isError: true, content: [{ type: 'text', text: String(err.message || err) }] };
      }
    }
  );

  server.tool(
    'get_sample_app_intel',
    'Preview real sample Google Play B2B developer leads and a 1-2★ version-crash pain digest (no APIFY_TOKEN required).',
    {},
    async () => ({
      content: [{ type: 'text', text: JSON.stringify(getSampleAppIntel(), null, 2) }],
    })
  );

  return server;
}

export async function startStdioServer() {
  const server = createAppStoreMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
