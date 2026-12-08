import { type ApiQuery, type ApiResponse, type MemoApi, type MemoResponse } from '@sheska/contract';

export type Memo = MemoResponse;
export type ListMemosParams = ApiQuery<typeof MemoApi.list>;
export type ListMemosResponse = ApiResponse<typeof MemoApi.list>;
