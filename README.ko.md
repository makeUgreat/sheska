[English](README.md) | [한국어](README.ko.md)

# <img src="apps/ui/public/favicon.svg" width="26" height="26" alt="" align="absmiddle" /> Sheska

Obsidian 볼트의 노트를 동기화하고 발행하는 개인 블로그 프로젝트입니다.

```mermaid
flowchart LR
  Obsidian["Obsidian"] --> Plugin["Obsidian Plugin"]
  Plugin --> API["NestJS API"]
  API --> PG[("PostgreSQL + pgvector")]
  API --> Redis[("Redis + BullMQ")]
  Redis --> Ollama["Ollama"]
  Redis --> Claude["Claude"]
  UI["React UI"] --> API
```

- Obsidian 플러그인으로 볼트 노트를 동기화하고 글로 발행
- 키워드 검색과 벡터 기반 의미 검색 지원
- 발행한 글의 AI 요약 생성
- 마크다운 리더, 터미널 랜딩, 개인 메모, About 화면 구성

## 워크스페이스

| 워크스페이스 | 스택 |
| :--- | :--- |
| [`apps/api`](apps/api) | NestJS, Drizzle ORM (`pgvector`), BullMQ, OpenTelemetry |
| [`apps/ui`](apps/ui) | React, Vite, Tailwind CSS, TanStack Query, Cloudflare Workers |
| [`apps/obsidian-plugin`](apps/obsidian-plugin) | Obsidian API, esbuild |
| [`packages/contract`](packages/contract) | 공유 Zod HTTP 계약 |

## 문서

프로젝트 컨벤션과 도메인 문서는 한글로 작성합니다. 전체 목차는 [`AGENTS.md`](AGENTS.md)에서 확인할 수 있습니다.
