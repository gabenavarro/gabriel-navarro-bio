---
id: 51a575d8-33ae-4afa-a846-b65685748584
title: 'Building Mnemos: Air-Gapped Literature Intelligence on Local Qwen3.6, Memgraph, and FSRS-6'
date: '2026-06-18T00:00:00Z'
category: essay
featured: true
draft: false
tags:
- ai-systems
- knowledge-graph
- local-llm
- fsrs-6
- memgraph
description: Inside the architecture of Mnemos, a local-first R&D literature engine pairing Qwen3.6-35B-A3B-FP8 over vLLM, Docling, Memgraph, SQLite WAL with FTS5, Hermes Agent MCP, and 21-parameter FSRS-6 spaced repetition.
image: /images/blogs/building-mnemos-air-gapped-literature-intelligence-on-local-qwen3-6-memgraph-and-fsrs-6.webp
coverAspect: wide
coverCaption: 'MNEMOS CORPUS GRAPH (12 NODES, 15 EDGES) & FSRS-6 POWER-LAW DECAY'
type: article
---
# Building Mnemos: Air-Gapped Literature Intelligence on Local Qwen3.6, Memgraph, and FSRS-6

*By Gabriel Navarro* <br/>
June 18, 2026

## Why Proprietary Biotech R&D Cannot Live in Cloud RAG

Most biotech literature workflows break down in the gap between public preprints and confidential program documents. Standard vector RAG stacks happily ship PDFs, internal target dossiers, assay protocols, and structure-activity tables to hosted APIs in exchange for chunked embeddings and plausible summaries. For an academic reading group, that tradeoff is convenient. Inside an active therapeutic or strain engineering program, sending proprietary sequence liabilities, hit lists, or wet-lab failure logs off-premises is often a hard security block.

Even worse, standard vector search throws away structure. Two assay reports separated by eighteen months may contradict each other on optimal induction media or off-target binding, yet cosine similarity simply returns both paragraphs side by side with equal visual authority. Scientists end up rereading the same fifty-page PDFs because no system records what claim came from which paragraph, what confidence backed the extraction, or when a model last surfaced a dependency before the concept faded from working memory.

Mnemos started as an answer to that gap: an air-gapped, auditable literature engine that runs end-to-end on local hardware, compiles every ingested document into typed graph entities and provenance-bearing edges in Memgraph, and schedules durable human recall through a 21-parameter FSRS-6 spaced repetition sidecar.

## Single-Server Inference with Qwen3.6-35B-A3B and vLLM

Running separate local models for document extraction and interactive agent queries fragments VRAM and complicates operations. Instead, Mnemos serves a single open-weights mixture-of-experts model, `Qwen/Qwen3.6-35B-A3B-FP8`, behind an OpenAI-compatible vLLM server bound strictly to local ports on an NVIDIA RTX PRO 6000 Blackwell workstation (96 GB VRAM). With 3B active parameters per forward pass and a 131K token context window enabled alongside `--enable-prefix-caching`, one GPU sustains both batch structured extraction and interactive tool calls from Hermes Agent (`--tool-call-parser qwen3_coder`, `--reasoning-parser qwen3`) without touching external endpoints.

Extraction reliability hinges on constraining the output space rather than trusting free-form JSON. Each parsed chunk enters `LLMExtractor` via Instructor in `JSON_SCHEMA` mode, forcing vLLM's `xgrammar` backend to decode strictly against a discriminated Pydantic union of allowed node and edge types at `temperature=0.0`. Crucially, deterministic UUIDs and runtime timestamps overwrite whatever placeholders the model emits: `_stamp_provenance` hashes required identity properties per node kind (`name`, `definition`, `domain` for concepts; `statement`, `source_ref` for facts; `title`, `year` for papers) and computes edge IDs from `(type, from_id, to_id)`. Re-ingesting the same document stays idempotent.

## Why LlamaIndex Workflows Beat Heavy Pipelines (ADR 0002)

Early scaffolding parked `haystack-ai` in the dependency tree, yet the real ingestion pipeline had only three linear responsibilities: document parsing, structured entity-edge extraction, and patch assembly. Adopting Haystack for three sequential calls meant hundreds of lines of `@component` socket boilerplate with zero routing payoff. At the same time, writing bare Python functions left inter-stage data contracts buried inside function signatures.

The architecture settled on standalone `llama-index-workflows` (ADR 0002), isolating the entire extraction flow inside a side-effect-free `IngestionWorkflow` with three `@step` methods:

1. `parse`: Routes PDFs through Docling for layout-aware Markdown extraction and recorded talks through Parakeet TDT v3 ASR, emitting `ParsedEvent` per-page slices.
2. `extract`: Streams each non-blank page into `LLMExtractor`, tagging every emitted edge with exact `source_doc_id`, `source_chunk_id`, `extractor_model`, `extractor_confidence`, and free-text `extraction_rationale`.
3. `assemble`: Unions node and edge maps by deterministic ID inside `StopEvent` without touching a single database handle.

Keeping `IngestionWorkflow` purely computational makes unit tests fast and pushes all destructive writes, pre-job snapshots, and job state transitions cleanly out to `worker.py`.

## Memgraph Plus SQLite WAL Instead of Postgres (ADR 0001)

Knowledge graphs and spaced-repetition schedulers want fundamentally different storage engines. OpenCypher path traversals across 1-hop and 2-hop biological neighborhoods belong in an in-memory property graph like Memgraph (`memgraph-mage` in transactional WAL mode). By contrast, per-card FSRS scheduling state, full review history, job status queues, and FTS5 instant search follow row-per-card access patterns identical to Anki.

Running PostgreSQL for the relational sidecar would add another daemon, connection pool, password rotation surface, and `pg_dump` lifecycle for a single-user local knowledge base. ADR 0001 replaced Postgres with a single SQLite file (`kgsrs.db`) shared across containers on a mounted volume under WAL mode. That choice came with one critical SQLite caveat: only `PRAGMA journal_mode=WAL` persists in the database file header, whereas `foreign_keys=ON`, `busy_timeout=5000`, and `synchronous=NORMAL` reset on every new connection. Wrapping every session inside a mandatory `sqlite_connect()` helper eliminated silent foreign-key bypasses and `SQLITE_BUSY` races between the FastAPI web tier and the async ingestion worker.

## Controlled Ontology Governance Without Schema Drift

Unconstrained LLM graph extractors fail in production when they invent forty slightly different predicate labels for the same relationship (`builds_on`, `extends`, `uses`, `based_on`). Mnemos avoids label sprawl using a hybrid taxonomy: six closed node types (`concept`, `fact`, `example`, `event`, `person`, `paper`) and an eleven-pair bidirectional seed edge taxonomy stored in YAML.

When local Qwen discovers a domain relation outside the seed vocabulary, it cannot silently mutate Memgraph labels. Instead, the extractor marks the edge `proposed: true` with a justification string, routing it into `proposed.yaml`. A scheduled Hermes Agent MCP audit reviews accumulated proposals nightly and stages high-frequency candidates inside `/audit`, where a human scientist promotes, merges, or rejects them before they enter the permanent taxonomy. Every edge in the graph preserves its provenance bag so an analyst inspecting `Boltz-1x` or `Evo2` can verify the exact source section and confidence score before acting on a claim.

## Compiling Five Card Types and FSRS-6 Memory Schedules

Most spaced-repetition pipelines stop at isolated definition cards. In practice, senior researchers rarely forget a definition in isolation; they forget how an upstream preprocessing pipeline constrains a downstream foundation model, or which preprint contradicted an earlier assumption. From each verified subgraph patch, `kg_shared.cards.templating` compiles five complementary prompts:

- `atomic`: Core definition of a single concept, paper, or empirical fact.
- `edge_forward` and `edge_reverse`: Asymmetric bidirectional recall over a typed mechanistic or historical link plus its extracted rationale.
- `provenance`: Source grounding linking the claim back to its document slug, section chunk, and extraction confidence.
- `neighborhood`: Composite synthesis grouping two to four templated edges around one anchor node into a single active-recall prompt.

Every card enters SQLite under true 21-parameter FSRS-6 (`w[20] = 0.1542` trainable power-law decay), separating instantaneous retrievability `R(t)`, memory stability `S` in days at 90% retention, and damped item difficulty `D`. Combined with the Hermes Agent MCP server, the system turns static PDF archives into a live, inspectable research memory that stays entirely under your own hardware boundary.
