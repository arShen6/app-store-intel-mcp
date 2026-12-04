#!/usr/bin/env node
import { getSampleAppIntel, runApifyActorSync, startStdioServer } from '../src/server.js';

const args = process.argv.slice(2);

if (args.includes('--help') || args.includes('-h')) {
  console.log(`app-store-intel-mcp — Google Play & Apple App Store Leads + Multi-Country Review Pain-Point MCP Server

Usage:
  npx app-store-intel-mcp                             Start MCP stdio server (Claude Desktop, Cursor, Windsurf, Claude Code)
  npx app-store-intel-mcp --sample                    Print sample B2B developer leads & 1-2★ pain digest (no token needed)
  APIFY_TOKEN=... npx app-store-intel-mcp --live [--app com.openai.chatgpt] [--query "ai note taker"]

Get a free $5/mo Apify API token:
  https://apify.com/vayneshen/app-store-google-play-leads-reviews
`);
  process.exit(0);
}

if (args.includes('--sample')) {
  console.log(JSON.stringify(getSampleAppIntel(), null, 2));
  console.error('\nTip: Run live Google Play & Apple App Store queries with APIFY_TOKEN (free $5/mo tier at https://apify.com/vayneshen/app-store-google-play-leads-reviews):');
  console.error('  APIFY_TOKEN=your_token npx app-store-intel-mcp --live --query "ai note taker"');
  process.exit(0);
} else if (args.includes('--live')) {
  const getArg = (flag, def) => {
    const i = args.indexOf(flag);
    return i >= 0 && args[i + 1] ? args[i + 1] : def;
  };
  const query = getArg('--query', '');
  const app = getArg('--app', '');
  const input = query
    ? { searchQueries: [query], stores: ['google_play'], mode: 'profiles_only', maxAppsPerQuery: 10, onlyAppsWithDeveloperEmail: true }
    : { appUrlsOrIds: app ? [app] : ['com.openai.chatgpt', '6448311069'], mode: 'profiles_and_reviews', maxReviewsPerApp: 20, includePainDigest: true };

  runApifyActorSync('vayneshen~app-store-google-play-leads-reviews', input)
    .then((items) => console.log(JSON.stringify(items, null, 2)))
    .catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
} else {
  startStdioServer().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
