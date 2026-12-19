import { createWorkerHandler } from './handler';

declare const __WORKER_API_BASE_URL__: string;
declare const __WORKER_SITE_URL__: string;

export default createWorkerHandler({
  apiBaseUrl: typeof __WORKER_API_BASE_URL__ === 'string' ? __WORKER_API_BASE_URL__ : undefined,
  siteUrl: typeof __WORKER_SITE_URL__ === 'string' ? __WORKER_SITE_URL__ : undefined,
});
