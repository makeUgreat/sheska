import { type Server } from 'node:http';
import { type INestApplication } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { errorResponseSchema, MemoApi } from '@sheska/contract';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NotFoundError } from '@core/errors';
import { LOGGER } from '@kernels/application';
import { encodeCursor } from '@kernels/presentation';
import { AuthenticateRequestUseCase } from '@contexts/iam/application/use-cases/authenticate-request.use-case';
import { AuthorizeRequestUseCase } from '@contexts/iam/application/use-cases/authorize-request.use-case';
import { AccessHttpGuard } from '@contexts/iam/presentation/http/access.http.guard';
import { DeleteMemoUseCase } from '@contexts/notebook/application/use-cases/delete-memo.use-case';
import { ListMemosUseCase } from '@contexts/notebook/application/use-cases/list-memos.use-case';
import { WriteMemoUseCase } from '@contexts/notebook/application/use-cases/write-memo.use-case';
import { MemoHttpController } from '@contexts/notebook/presentation/http/memo.http.controller';
import { HttpExceptionFilter } from '@platform/nest/filters/http-exception.filter';
import { DeclaredErrorCodesInterceptor } from '@platform/nest/interceptors/declared-error-codes.interceptor';

const SESSION = '__Host-sheska_session=session-token';
const OWNER = { permissions: ['memos:manage'] } as const;
const CREATED_AT = new Date('2026-12-09T00:00:00.000Z');
const MEMO = { memoId: 'memo-1', body: '오늘 할 일\n- 장보기', createdAt: CREATED_AT };

describe('MemoHttpController', () => {
  let app: INestApplication;
  let httpServer: Server;
  const authenticate = vi.fn<AuthenticateRequestUseCase['execute']>();
  const authorize = vi.fn<AuthorizeRequestUseCase['execute']>();
  const write = vi.fn<WriteMemoUseCase['execute']>();
  const list = vi.fn<ListMemosUseCase['execute']>();
  const remove = vi.fn<DeleteMemoUseCase['execute']>();

  beforeEach(async () => {
    for (const mock of [authenticate, authorize, write, list, remove]) {
      mock.mockReset();
    }
    authenticate.mockResolvedValue(OWNER);

    const testingModule = await Test.createTestingModule({
      controllers: [MemoHttpController],
      providers: [
        { provide: AuthenticateRequestUseCase, useValue: { execute: authenticate } },
        { provide: AuthorizeRequestUseCase, useValue: { execute: authorize } },
        { provide: APP_GUARD, useClass: AccessHttpGuard },
        { provide: WriteMemoUseCase, useValue: { execute: write } },
        { provide: ListMemosUseCase, useValue: { execute: list } },
        { provide: DeleteMemoUseCase, useValue: { execute: remove } },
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

  it.each([
    ['post', '/memos'],
    ['get', '/memos'],
    ['delete', '/memos/memo-1'],
  ] as const)('%s %s는 memos:manage 권한을 요구한다', async (method, path) => {
    await request(httpServer)[method](path).set('Cookie', SESSION).send({ body: '메모' });

    expect(authorize).toHaveBeenCalledWith({ identity: OWNER, permission: 'memos:manage' });
  });

  describe('POST /memos', () => {
    it('201과 함께 저장한 메모를 준다', async () => {
      write.mockResolvedValue(MEMO);

      const response = await request(httpServer)
        .post('/memos')
        .set('Cookie', SESSION)
        .send({ body: '  오늘 할 일\n- 장보기 ' })
        .expect(201);

      expect(MemoApi.write.response.parse(response.body)).toEqual({ ...MEMO, createdAt: CREATED_AT.toISOString() });
      expect(write).toHaveBeenCalledWith({ body: '오늘 할 일\n- 장보기' });
    });

    it.each([
      ['빈 본문', ''],
      ['공백뿐인 본문', ' \n '],
      ['10,000자를 넘는 본문', 'a'.repeat(10_001)],
    ])('%s이면 400 request.validation_failed이다', async (_, body) => {
      const response = await request(httpServer).post('/memos').set('Cookie', SESSION).send({ body }).expect(400);

      expect(errorResponseSchema.parse(response.body).code).toBe('request.validation_failed');
      expect(write).not.toHaveBeenCalled();
    });
  });

  describe('GET /memos', () => {
    it('받은 cursor를 풀어 넘기고 다음 cursor를 감싸서 준다', async () => {
      list.mockResolvedValue({ memos: [MEMO], nextCursor: { id: 'memo-1' } });

      const response = await request(httpServer)
        .get('/memos')
        .query({ cursor: encodeCursor({ id: 'memo-2' }), limit: 1 })
        .set('Cookie', SESSION)
        .expect(200);

      expect(MemoApi.list.response.parse(response.body)).toEqual({
        memos: [{ ...MEMO, createdAt: CREATED_AT.toISOString() }],
        nextCursor: encodeCursor({ id: 'memo-1' }),
      });
      expect(list).toHaveBeenCalledWith({ cursor: { id: 'memo-2' }, limit: 1 });
    });

    it('cursor가 없으면 처음부터 20개를 읽는다', async () => {
      list.mockResolvedValue({ memos: [], nextCursor: null });

      const response = await request(httpServer).get('/memos').set('Cookie', SESSION).expect(200);

      expect(response.body).toEqual({ memos: [], nextCursor: null });
      expect(list).toHaveBeenCalledWith({ cursor: null, limit: 20 });
    });

    it('cursor를 풀 수 없으면 400 request.validation_failed이다', async () => {
      const response = await request(httpServer).get('/memos').query({ cursor: 'broken' }).set('Cookie', SESSION).expect(400);

      expect(errorResponseSchema.parse(response.body).code).toBe('request.validation_failed');
      expect(list).not.toHaveBeenCalled();
    });
  });

  describe('DELETE /memos/:id', () => {
    it('메모를 지우고 204를 준다', async () => {
      remove.mockResolvedValue(undefined);

      await request(httpServer).delete('/memos/memo-1').set('Cookie', SESSION).expect(204);

      expect(remove).toHaveBeenCalledWith({ memoId: 'memo-1' });
    });

    it('메모가 없으면 404 memo.not_found이다', async () => {
      remove.mockRejectedValue(new NotFoundError({ code: 'memo.not_found', message: 'Memo not found', details: { id: 'missing' } }));

      const response = await request(httpServer).delete('/memos/missing').set('Cookie', SESSION).expect(404);

      expect(errorResponseSchema.parse(response.body).code).toBe('memo.not_found');
    });
  });
});
