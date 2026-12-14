import { type Server } from 'node:http';
import { type INestApplication } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { errorResponseSchema, ProfileApi } from '@sheska/contract';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOGGER } from '@kernels/application';
import { AuthenticateRequestUseCase } from '@contexts/iam/application/use-cases/authenticate-request.use-case';
import { AuthorizeRequestUseCase } from '@contexts/iam/application/use-cases/authorize-request.use-case';
import { AccessHttpGuard } from '@contexts/iam/presentation/http/access.http.guard';
import { GetProfileUseCase } from '@contexts/portfolio/application/use-cases/get-profile.use-case';
import { WriteProfileUseCase } from '@contexts/portfolio/application/use-cases/write-profile.use-case';
import { ProfileHttpController } from '@contexts/portfolio/presentation/http/profile.http.controller';
import { HttpExceptionFilter } from '@platform/nest/filters/http-exception.filter';
import { DeclaredErrorCodesInterceptor } from '@platform/nest/interceptors/declared-error-codes.interceptor';

const SESSION = '__Host-sheska_session=session-token';
const OWNER = { permissions: ['profile:manage'] } as const;
const PROFILE = {
  name: '홍길동',
  englishName: 'Gildong Hong',
  headline: '한 줄 헤드라인',
  bio: '첫 문단\n\n둘째 문단',
};

describe('ProfileHttpController', () => {
  let app: INestApplication;
  let httpServer: Server;
  const authenticate = vi.fn<AuthenticateRequestUseCase['execute']>();
  const authorize = vi.fn<AuthorizeRequestUseCase['execute']>();
  const get = vi.fn<GetProfileUseCase['execute']>();
  const write = vi.fn<WriteProfileUseCase['execute']>();

  beforeEach(async () => {
    for (const mock of [authenticate, authorize, get, write]) {
      mock.mockReset();
    }
    authenticate.mockResolvedValue(OWNER);

    const testingModule = await Test.createTestingModule({
      controllers: [ProfileHttpController],
      providers: [
        { provide: AuthenticateRequestUseCase, useValue: { execute: authenticate } },
        { provide: AuthorizeRequestUseCase, useValue: { execute: authorize } },
        { provide: APP_GUARD, useClass: AccessHttpGuard },
        { provide: GetProfileUseCase, useValue: { execute: get } },
        { provide: WriteProfileUseCase, useValue: { execute: write } },
        { provide: LOGGER, useValue: { log: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() } },
        { provide: APP_FILTER, useClass: HttpExceptionFilter },
        { provide: APP_INTERCEPTOR, useClass: DeclaredErrorCodesInterceptor },
      ],
    }).compile();

    app = testingModule.createNestApplication();
    await app.init();
    httpServer = app.getHttpServer() as Server;
  });

  afterEach(async () => app.close());

  describe('GET /profile', () => {
    it('로그인하지 않아도 소개를 준다', async () => {
      get.mockResolvedValue(PROFILE);

      const response = await request(httpServer).get('/profile').expect(200);

      expect(ProfileApi.get.response.parse(response.body)).toEqual({ profile: PROFILE });
      expect(authenticate).not.toHaveBeenCalled();
    });

    it('아직 저장하지 않았으면 profile이 null이다', async () => {
      get.mockResolvedValue(null);

      const response = await request(httpServer).get('/profile').expect(200);

      expect(response.body).toEqual({ profile: null });
    });
  });

  describe('PUT /profile', () => {
    it('profile:manage 권한을 요구한다', async () => {
      write.mockResolvedValue(PROFILE);

      await request(httpServer).put('/profile').set('Cookie', SESSION).send(PROFILE);

      expect(authorize).toHaveBeenCalledWith({ identity: OWNER, permission: 'profile:manage' });
    });

    it('200과 함께 저장한 소개를 준다', async () => {
      write.mockResolvedValue(PROFILE);

      const response = await request(httpServer)
        .put('/profile')
        .set('Cookie', SESSION)
        .send({ ...PROFILE, name: ' 홍길동 ', bio: '  첫 문단\n\n둘째 문단 ' })
        .expect(200);

      expect(ProfileApi.write.response.parse(response.body)).toEqual(PROFILE);
      expect(write).toHaveBeenCalledWith(PROFILE);
    });

    it.each([
      ['이름이 비면', { name: ' ' }],
      ['이름이 30자를 넘으면', { name: 'a'.repeat(31) }],
      ['영어 이름이 50자를 넘으면', { englishName: 'a'.repeat(51) }],
      ['헤드라인이 200자를 넘으면', { headline: 'a'.repeat(201) }],
      ['자기소개가 10,000자를 넘으면', { bio: 'a'.repeat(10_001) }],
      ['필드가 빠지면', { headline: undefined }],
    ])('%s 400 request.validation_failed이다', async (_, override) => {
      const response = await request(httpServer)
        .put('/profile')
        .set('Cookie', SESSION)
        .send({ ...PROFILE, ...override })
        .expect(400);

      expect(errorResponseSchema.parse(response.body).code).toBe('request.validation_failed');
      expect(write).not.toHaveBeenCalled();
    });
  });
});
