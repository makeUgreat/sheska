import { Test, type TestingModule } from '@nestjs/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from '@platform/nest/app.module';
import { POST_SUMMARY_TEXT_GENERATOR } from '@contexts/library/library.di-tokens';
import { TextAnthropicGenerator } from '@contexts/library/infrastructure/text-generation/anthropic/text.anthropic.generator';
import { TextGeminiGenerator } from '@contexts/library/infrastructure/text-generation/gemini/text.gemini.generator';

describe('AppModule', () => {
  let testingModule: TestingModule | undefined;

  afterEach(async () => {
    await testingModule?.close();
    testingModule = undefined;
    vi.unstubAllEnvs();
  });

  it('anthropic 제공자를 고르면 모든 설정 묶음을 검증하고 Anthropic 텍스트 생성기를 연결한다', async () => {
    stubBaseEnv();
    vi.stubEnv('TEXT_GENERATION_PROVIDER', 'anthropic');
    vi.stubEnv('TEXT_GENERATION_API_KEY', 'unused');

    testingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();

    expect(testingModule.get(POST_SUMMARY_TEXT_GENERATOR)).toBeInstanceOf(TextAnthropicGenerator);
  });

  it('gemini 제공자를 고르면 Gemini 텍스트 생성기를 연결한다', async () => {
    stubBaseEnv();
    vi.stubEnv('TEXT_GENERATION_PROVIDER', 'gemini');
    vi.stubEnv('TEXT_GENERATION_API_KEY', 'unused');

    testingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();

    expect(testingModule.get(POST_SUMMARY_TEXT_GENERATOR)).toBeInstanceOf(TextGeminiGenerator);
  });
});

function stubBaseEnv(): void {
  vi.stubEnv('DATABASE_URL', 'postgres://unused@database-unavailable:5432/sheska');
  vi.stubEnv('REDIS_URL', 'redis://redis-unavailable:6379');
  vi.stubEnv('EMBEDDING_BASE_URL', 'http://embedding-unavailable:3000');
  vi.stubEnv('ATTACHMENT_STORAGE_ENDPOINT', 'http://attachment-storage-unavailable:9000');
  vi.stubEnv('ATTACHMENT_STORAGE_BUCKET', 'sheska-attachments');
  vi.stubEnv('ATTACHMENT_STORAGE_ACCESS_KEY_ID', 'unused');
  vi.stubEnv('ATTACHMENT_STORAGE_SECRET_ACCESS_KEY', 'unused');
  vi.stubEnv('CORS_ORIGINS', 'http://localhost:4173');
  vi.stubEnv('OWNER_PASSWORD', 'test-owner-password');
}
