import { type ApiRequest, MemoApi, pathOf } from '@sheska/contract';
import { type HttpClientType as HttpClient } from '@/shared/api';
import { type ListMemosParams, type ListMemosResponse, type Memo } from './types';

export function writeMemo(http: HttpClient, body: string): Promise<Memo> {
  return http.post(MemoApi.write.path, { body } satisfies ApiRequest<typeof MemoApi.write>, MemoApi.write.response);
}

export function listMemos(http: HttpClient, params?: ListMemosParams): Promise<ListMemosResponse> {
  const queryParams: Record<string, string> = {};
  if (params?.cursor) queryParams.cursor = params.cursor;
  if (params?.limit) queryParams.limit = String(params.limit);

  return http.get(MemoApi.list.path, MemoApi.list.response, Object.keys(queryParams).length > 0 ? queryParams : undefined);
}

export function deleteMemo(http: HttpClient, id: string): Promise<void> {
  return http.delete(pathOf(MemoApi.delete, { id }));
}
