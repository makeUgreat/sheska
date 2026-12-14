import * as z from 'zod';
import { defineApi } from '../api.js';
import { CommonErrorCode } from '../error.js';
import { AuthErrorCode } from '../iam/auth.js';

const profileSchema = z.object({
  /** 화면 제목에 쓰는 이름이다. */
  name: z.string(),
  /** 이름 옆에 함께 쓰는 영어 이름이다. */
  englishName: z.string(),
  /** 소유자가 어떤 사람인지 한두 문장으로 말한다. */
  headline: z.string(),
  /** 자기소개 본문이다. 줄바꿈을 그대로 준다. */
  bio: z.string(),
});

export type ProfileResponse = z.infer<typeof profileSchema>;

/** about 페이지에 보여 주는 소유자 소개 API다. 소개는 vault와 동기화하지 않는다. */
export const ProfileApi = {
  /** 누구나 읽는다. */
  get: defineApi({
    method: 'GET',
    path: '/profile',
    response: z.object({
      /** 소유자가 아직 소개를 저장하지 않았으면 `null`이다. */
      profile: profileSchema.nullable(),
    }),
    errors: [],
  }),

  /** 소개의 모든 필드를 통째로 덮어쓴다. 이전 값은 남기지 않는다. 저장한 소개를 준다. */
  write: defineApi({
    method: 'PUT',
    path: '/profile',
    request: z.strictObject({
      /** 앞뒤 공백은 서버가 지운다. 지운 뒤 1자에서 30자다. */
      name: z.string().trim().min(1).max(30),
      /** 앞뒤 공백은 서버가 지운다. 지운 뒤 1자에서 50자다. */
      englishName: z.string().trim().min(1).max(50),
      /** 앞뒤 공백은 서버가 지운다. 지운 뒤 1자에서 200자다. */
      headline: z.string().trim().min(1).max(200),
      /** 앞뒤 공백은 서버가 지운다. 지운 뒤 1자에서 10,000자다. 줄바꿈은 그대로 저장한다. */
      bio: z.string().trim().min(1).max(10_000),
    }),
    response: profileSchema,
    errors: [CommonErrorCode.VALIDATION_FAILED, AuthErrorCode.UNAUTHENTICATED, AuthErrorCode.FORBIDDEN],
  }),
};
