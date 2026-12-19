import { describe, expect, it } from 'vitest';
import { resolveWorkerConfig } from './config';

describe('resolveWorkerConfig', () => {
  it('절대 API URL 끝의 슬래시를 정리하고 요청 origin을 사이트 기준으로 쓴다', () => {
    const config = resolveWorkerConfig({
      requestUrl: new URL('https://hash.meogle.co.kr/posts'),
      apiBaseUrl: 'https://api-sheska.meogle.co.kr/',
    });

    expect(config).toEqual({
      apiBaseUrl: 'https://api-sheska.meogle.co.kr',
      siteOrigin: 'https://hash.meogle.co.kr',
      isPreviewHost: false,
    });
  });

  it('siteUrl이 없고 workers.dev 호스트로 들어오면 preview 호스트로 판별한다', () => {
    const config = resolveWorkerConfig({
      requestUrl: new URL('https://sheska.hash.workers.dev/posts'),
    });

    expect(config.isPreviewHost).toBe(true);
    expect(config.siteOrigin).toBe('https://sheska.hash.workers.dev');
  });

  it('siteUrl과 다른 호스트로 들어오면 preview 호스트로 판별한다', () => {
    const config = resolveWorkerConfig({
      requestUrl: new URL('https://preview.example.com/posts'),
      siteUrl: 'https://hash.meogle.co.kr/',
    });

    expect(config.isPreviewHost).toBe(true);
    expect(config.siteOrigin).toBe('https://hash.meogle.co.kr');
  });

  it('상대 경로나 잘못된 URL은 apiBaseUrl에서 무시하고 null을 반환한다', () => {
    const config = resolveWorkerConfig({
      requestUrl: new URL('https://hash.meogle.co.kr/'),
      apiBaseUrl: '/api',
    });

    expect(config.apiBaseUrl).toBeNull();
  });
});
