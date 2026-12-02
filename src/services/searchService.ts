/**
 * Live Web Competitor, Macro (FRED), Financial Benchmark (Alpha Vantage),
 * Breaking News (NewsAPI), Search (Tavily / Serper / SerpAPI) & Neo4j Graph Sync Service
 */

export interface LiveSearchResult {
  provider: 'tavily' | 'serper' | 'serpapi' | 'genesis-intel';
  query: string;
  summary?: string;
  sources: Array<{ title: string; url: string; snippet: string }>;
}

export interface ServerLiveIntelBundle {
  ok: boolean;
  providers: {
    news: boolean;
    fred: boolean;
    alphaVantage: boolean;
    serpApi: boolean;
  };
  newsArticles: Array<{ title: string; url: string; snippet: string; source: string; publishedAt: string }>;
  macro: { fedFundsRate: string; observationDate: string; source: string } | null;
  sectorBenchmark: {
    symbol: string;
    sectorName: string;
    price: string;
    changePercent: string;
    source: string;
  } | null;
  serpOrganic: Array<{ title: string; url: string; snippet: string }>;
}

export interface MultiAngleSearchBundle {
  competitors: LiveSearchResult | null;
  locationsAndFunding: LiveSearchResult | null;
  macroAndNews: ServerLiveIntelBundle | null;
}

const TAVILY_KEY = import.meta.env.VITE_TAVILY_API_KEY || import.meta.env.TAVILY_API_KEY || '';
const SERPER_KEY = import.meta.env.VITE_SERPER_API_KEY || import.meta.env.SERPER_API_KEY || '';

export function isLiveSearchConfigured(): boolean {
  return Boolean((TAVILY_KEY && TAVILY_KEY.trim().length > 0) || (SERPER_KEY && SERPER_KEY.trim().length > 0));
}

export function getActiveSearchProvider(): 'tavily' | 'serper' | 'serpapi+news' | 'none' {
  if (TAVILY_KEY && TAVILY_KEY.trim().length > 0) return 'tavily';
  if (SERPER_KEY && SERPER_KEY.trim().length > 0) return 'serper';
  return 'serpapi+news';
}

async function fetchServerLiveIntel(
  industry: string,
  location: string,
  query: string
): Promise<ServerLiveIntelBundle | null> {
  try {
    const params = new URLSearchParams({
      industry: industry || 'Startup',
      location: location || '',
      q: query
    });
    const res = await fetch(`/api/data/live-intel?${params.toString()}`, {
      signal: AbortSignal.timeout(5500)
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.ok ? (json as ServerLiveIntelBundle) : null;
  } catch {
    return null;
  }
}

async function searchWithTavily(searchQuery: string, apiKey: string, maxResults = 5): Promise<LiveSearchResult> {
  const response = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: apiKey.trim(),
      query: searchQuery,
      search_depth: 'basic',
      include_answer: true,
      max_results: maxResults
    })
  });

  if (!response.ok) {
    throw new Error(`Tavily Error (${response.status})`);
  }

  const data = await response.json();
  return {
    provider: 'tavily',
    query: searchQuery,
    summary: data.answer || '',
    sources: (data.results || []).map((r: any) => ({
      title: r.title || 'Market Source',
      url: r.url || '',
      snippet: r.content || ''
    }))
  };
}

async function searchWithSerper(searchQuery: string, apiKey: string, num = 5): Promise<LiveSearchResult> {
  const response = await fetch('https://google.serper.dev/search', {
    method: 'POST',
    headers: {
      'X-API-KEY': apiKey.trim(),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ q: searchQuery, num })
  });

  if (!response.ok) {
    throw new Error(`Serper Error (${response.status})`);
  }

  const data = await response.json();
  return {
    provider: 'serper',
    query: searchQuery,
    summary: data.answerBox?.snippet || data.knowledgeGraph?.description || '',
    sources: (data.organic || []).map((r: any) => ({
      title: r.title || 'Market Reference',
      url: r.link || '',
      snippet: r.snippet || ''
    }))
  };
}

async function executeSearchQuery(query: string, maxResults = 5): Promise<LiveSearchResult | null> {
  if (TAVILY_KEY && TAVILY_KEY.trim().length > 0) {
    try {
      return await searchWithTavily(query, TAVILY_KEY, maxResults);
    } catch (err) {
      console.warn('Tavily failed, trying Serper fallback...', err);
    }
  }

  if (SERPER_KEY && SERPER_KEY.trim().length > 0) {
    try {
      return await searchWithSerper(query, SERPER_KEY, maxResults);
    } catch (err) {
      console.warn('Serper fallback failed:', err);
    }
  }

  return null;
}

export async function fetchLiveCompetitorIntelligence(venture: {
  ventureName?: string;
  industry: string;
  problem?: string;
  location?: string;
}): Promise<LiveSearchResult | null> {
  const queryTerms = [
    `top existing businesses competitors ROI market demand in ${venture.industry}`,
    venture.location ? `in ${venture.location}` : '',
    venture.problem ? `solving ${venture.problem.slice(0, 60)}` : ''
  ]
    .filter(Boolean)
    .join(' ');

  return executeSearchQuery(queryTerms, 5);
}

/**
 * Parallel Multi-Provider Grounding:
 * Tavily/Serper + Server Proxy (NewsAPI, FRED, AlphaVantage, SerpAPI)
 */
export async function fetchMultiAngleWebIntelligence(venture: {
  ventureName?: string;
  industry: string;
  problem?: string;
  location?: string;
  scope?: string;
}): Promise<MultiAngleSearchBundle> {
  const loc = venture.location || 'India & Global';
  const fundingLocQuery = `${venture.industry} best cities hubs to start business startup loans VC grants DPIIT in ${loc}`;
  const serpQuery = `${venture.industry} competitors pricing ${loc}`;

  const [competitors, locationsAndFunding, macroAndNews] = await Promise.all([
    fetchLiveCompetitorIntelligence(venture),
    executeSearchQuery(fundingLocQuery, 4),
    fetchServerLiveIntel(venture.industry, loc, serpQuery)
  ]);

  // If Tavily/Serper weren't configured or returned empty, promote SerpAPI results from server bundle
  const enrichedCompetitors: LiveSearchResult | null =
    competitors && competitors.sources.length > 0
      ? competitors
      : macroAndNews && macroAndNews.serpOrganic.length > 0
      ? {
          provider: 'serpapi',
          query: serpQuery,
          sources: macroAndNews.serpOrganic
        }
      : null;

  return {
    competitors: enrichedCompetitors,
    locationsAndFunding,
    macroAndNews
  };
}

/**
 * Fetch Live Monitoring Signals & News Updates
 */
export async function fetchLiveSignalUpdates(venture: {
  name?: string;
  industry: string;
  location?: string;
  watchedTopics?: string[];
}): Promise<LiveSearchResult | null> {
  const todayStr = new Date().toISOString().split('T')[0];
  const topicText =
    venture.watchedTopics && venture.watchedTopics.length > 0
      ? venture.watchedTopics.slice(0, 3).join(' ')
      : 'risks regulations competitors funding inflation demand';

  const query = `${venture.industry} ${venture.location || ''} ${topicText} news ${todayStr}`.trim();

  const [webRes, serverBundle] = await Promise.all([
    executeSearchQuery(query, 4),
    fetchServerLiveIntel(venture.industry, venture.location || '', `${venture.industry} ${venture.location || ''} risk competitors ${todayStr}`)
  ]);

  const newsHeadlines = (serverBundle?.newsArticles || []).map(a => ({
    title: `[LIVE NEWS • ${a.source} • ${a.publishedAt?.slice(0, 10) || todayStr}] ${a.title}`,
    url: a.url,
    snippet: a.snippet
  }));

  const combinedSources = [
    ...newsHeadlines,
    ...(webRes?.sources || []),
    ...(serverBundle?.serpOrganic || [])
  ].slice(0, 8);

  if (combinedSources.length === 0) return null;

  const macroSummary = serverBundle?.macro
    ? `Live Macro (${serverBundle.macro.observationDate}): Fed Funds Rate ${serverBundle.macro.fedFundsRate}%${
        serverBundle.sectorBenchmark
          ? `, Sector ${serverBundle.sectorBenchmark.symbol} ${serverBundle.sectorBenchmark.changePercent}`
          : ''
      }`
    : '';

  return {
    provider: newsHeadlines.length > 0 ? 'genesis-intel' : webRes?.provider || 'serpapi',
    query,
    summary: [macroSummary, webRes?.summary || ''].filter(Boolean).join(' | '),
    sources: combinedSources
  };
}

/**
 * Sync Venture Entities into Neo4j Aura Knowledge Graph
 */
export async function syncVentureKnowledgeGraph(payload: {
  ventureName: string;
  industry: string;
  location: string;
  locations: string[];
  peers: string[];
}): Promise<{ synced: boolean; reason?: string }> {
  try {
    const res = await fetch('/api/graph/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000)
    });
    if (!res.ok) return { synced: false, reason: `HTTP ${res.status}` };
    return await res.json();
  } catch {
    return { synced: false, reason: 'Offline' };
  }
}
