export interface AssetsFetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export interface WorkerEnv {
  readonly ASSETS: AssetsFetcher;
}

export interface WorkerConfig {
  readonly apiBaseUrl: string | null;
  readonly siteOrigin: string;
  readonly isPreviewHost: boolean;
}

function parseHttpUrl(value: string | undefined): URL | null {
  const trimmed = value?.trim();
  if (!trimmed || !URL.canParse(trimmed)) return null;

  const url = new URL(trimmed);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;

  return url;
}

export function resolveWorkerConfig({
  requestUrl,
  apiBaseUrl,
  siteUrl,
}: {
  requestUrl: URL;
  apiBaseUrl?: string;
  siteUrl?: string;
}): WorkerConfig {
  const parsedApi = parseHttpUrl(apiBaseUrl);
  const parsedSite = parseHttpUrl(siteUrl);
  const isPreviewHost = parsedSite ? requestUrl.origin !== parsedSite.origin : requestUrl.hostname.endsWith('.workers.dev');

  return {
    apiBaseUrl: parsedApi ? parsedApi.href.replace(/\/+$/, '') : null,
    siteOrigin: parsedSite ? parsedSite.origin : requestUrl.origin,
    isPreviewHost,
  };
}
