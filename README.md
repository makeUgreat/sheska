[English](README.md) | [한국어](README.ko.md)

# <img src="apps/ui/public/favicon.svg" width="26" height="26" alt="" align="absmiddle" /> Sheska

A personal blog project that syncs and publishes notes from an Obsidian vault.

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

- Syncs vault notes via an Obsidian plugin and publishes them as posts
- Supports keyword and vector-based semantic search
- Generates AI summaries for published posts
- Includes a Markdown reader, terminal landing page, private memos, and an About page

## Workspaces

| Workspace | Stack |
| :--- | :--- |
| [`apps/api`](apps/api) | NestJS, Drizzle ORM (`pgvector`), BullMQ, OpenTelemetry |
| [`apps/ui`](apps/ui) | React, Vite, Tailwind CSS, TanStack Query, Cloudflare Workers |
| [`apps/obsidian-plugin`](apps/obsidian-plugin) | Obsidian API, esbuild |
| [`packages/contract`](packages/contract) | Shared Zod HTTP contracts |

## Documentation

Project conventions and domain docs are written in Korean. Start from [`AGENTS.md`](AGENTS.md).
