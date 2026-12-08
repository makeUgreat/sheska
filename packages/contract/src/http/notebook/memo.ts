import * as z from 'zod';
import { defineApi } from '../api.js';
import { CommonErrorCode } from '../error.js';
import { AuthErrorCode } from '../iam/auth.js';

const memoSchema = z.object({
  memoId: z.string(),
  body: z.string(),
  createdAt: z.iso.datetime(),
});

/** 다음 페이지를 받을 때 그대로 돌려보내는 값. 내용에 기대지 않는다. */
const cursorSchema = z.string();

const limitSchema = z.coerce.number<number>().int().positive().max(100).default(20);

export type MemoResponse = z.infer<typeof memoSchema>;

export const MemoErrorCode = {
  /** 경로의 식별자로 된 메모가 없거나 이미 지웠다. */
  NOT_FOUND: 'memo.not_found',
} as const;

/** 소유자만 쓰고 읽는 메모 API다. 메모는 vault와 동기화하지 않는다. */
export const MemoApi = {
  /** 201이다. 저장한 메모를 준다. */
  write: defineApi({
    method: 'POST',
    path: '/memos',
    request: z.strictObject({
      /** 앞뒤 공백은 서버가 지운다. 지운 뒤 1자에서 10,000자다. 줄바꿈은 그대로 저장한다. */
      body: z.string().trim().min(1).max(10_000),
    }),
    response: memoSchema,
    errors: [CommonErrorCode.VALIDATION_FAILED, AuthErrorCode.UNAUTHENTICATED, AuthErrorCode.FORBIDDEN],
  }),

  /** 최신순으로 준다. */
  list: defineApi({
    method: 'GET',
    path: '/memos',
    query: z.strictObject({
      cursor: cursorSchema.optional(),
      limit: limitSchema,
    }),
    response: z.object({
      memos: z.array(memoSchema),
      /** 마지막 페이지면 `null`이다. */
      nextCursor: cursorSchema.nullable(),
    }),
    errors: [CommonErrorCode.VALIDATION_FAILED, AuthErrorCode.UNAUTHENTICATED, AuthErrorCode.FORBIDDEN],
  }),

  /** 204다. */
  delete: defineApi({
    method: 'DELETE',
    path: '/memos/:id',
    errors: [AuthErrorCode.UNAUTHENTICATED, AuthErrorCode.FORBIDDEN, MemoErrorCode.NOT_FOUND],
  }),
};
