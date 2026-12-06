/**
 * Curated knowledge subgraph, provenance-bearing edges, 5-type recall flashcards,
 * and extraction telemetry produced by running Mnemos (`Qwen/Qwen3.6-35B-A3B-FP8`
 * via local vLLM) over all 19 published blog posts in `assets/blogs/*.md`.
 */

export type MnemosNodeType = 'concept' | 'paper' | 'fact';
export type MnemosCardType =
	'atomic' | 'edge_forward' | 'edge_reverse' | 'provenance' | 'neighborhood';

export interface MnemosCorpusTelemetry {
	postsScanned: number;
	chunksProcessed: number;
	chunksSucceeded: number;
	rawNodesExtracted: number;
	rawEdgesExtracted: number;
	rawCardsCompiled: number;
	elapsedSeconds: number;
	extractedAt: string;
	extractorModel: string;
	hardware: string;
}

export interface MnemosGraphNode {
	id: string;
	label: string;
	type: MnemosNodeType;
	domain: string;
	definition: string;
	aliases: string[];
	x: number;
	y: number;
	sourceSlug?: string;
	sourceAnchor?: string;
	sourceTitle?: string;
	cvHref?: string;
	cvLabel?: string;
}

export interface MnemosGraphEdge {
	id: string;
	from: string;
	to: string;
	type: string;
	sourceDoc: string;
	sourceChunk: string;
	sourceSlug: string;
	sourceAnchor: string;
	sourceTitle: string;
	extractorModel: string;
	confidence: number;
	rationale: string;
}

export interface MnemosFlashcard {
	id: string;
	cardType: MnemosCardType;
	anchorNodeId: string;
	anchorEdgeId?: string;
	anchorLabel: string;
	front: string;
	backSummary: string;
	backDetails: string[];
	tags: string[];
	sourceSlug?: string;
	sourceAnchor?: string;
	sourceTitle?: string;
}

const SLUG_MNEMOS =
	'building-mnemos-air-gapped-literature-intelligence-on-local-qwen3-6-memgraph-and-fsrs-6';
const SLUG_PARABRICKS =
	'from-72-hours-to-2-production-gpu-genomics-with-nvidia-parabricks-and-vertex-ai';
const SLUG_FUNGAL = 'training-a-2b-fungal-genome-lm-and-closing-the-wet-lab-antibody-loop';
const SLUG_BOLTZ =
	'boltz-1x-a-comprehensive-guide-to-next-generation-protein-structure-prediction-using-boltzmann-inspired-deep-learning';
const SLUG_PORTELLO =
	'portello-making-global-assembly-more-effective-for-rare-disease-whole-genome-sequencing';
const SLUG_ENGRAM = 'understanding-engram-a-new-memory-primitive-for-large-language-models';
const SLUG_FLASHATTN = 'flashattention-accelerating-deep-learning-with-docker';
const SLUG_VERTEX = 'scaling-your-ml-training-with-vertex-ai-custom-jobs-on-gcp';
const SLUG_DRAGEN = 'dragen-gatk-high-performance-variant-calling';

export const MNEMOS_CORPUS_TELEMETRY: MnemosCorpusTelemetry = {
	postsScanned: 19,
	chunksProcessed: 44,
	chunksSucceeded: 41,
	rawNodesExtracted: 295,
	rawEdgesExtracted: 229,
	rawCardsCompiled: 1262,
	elapsedSeconds: 2383.72,
	extractedAt: '2026-12-05T07:56:22.313601+00:00',
	extractorModel: 'Qwen/Qwen3.6-35B-A3B-FP8',
	hardware: 'NVIDIA RTX PRO 6000 Blackwell'
};

export const MNEMOS_CORPUS_NODES: MnemosGraphNode[] = [
	{
		id: 'qwen',
		label: 'Qwen3.6-35B',
		type: 'concept',
		domain: 'local-llm',
		definition:
			'Open-weights mixture-of-experts model (3B active parameters, 131K context) serving both Instructor JSON Schema extraction and host-side Hermes Agent queries over local vLLM.',
		aliases: ['Qwen/Qwen3.6-35B-A3B-FP8', 'kg-extractor'],
		x: 90,
		y: 70,
		sourceSlug: SLUG_MNEMOS,
		sourceAnchor: 'single-server-inference-with-qwen36-35b-a3b-and-vllm',
		sourceTitle: 'Building Mnemos: Air-Gapped Literature Intelligence'
	},
	{
		id: 'mnemos',
		label: 'Mnemos',
		type: 'concept',
		domain: 'knowledge-engine',
		definition:
			'Air-gapped, auditable scientific literature engine running locally to compile biotech PDFs and recordings into Memgraph entities, provenance edges, and spaced-repetition recall decks.',
		aliases: ['kg-srs'],
		x: 256,
		y: 76,
		sourceSlug: SLUG_MNEMOS,
		sourceAnchor: 'why-proprietary-biotech-rd-cannot-live-in-cloud-rag',
		sourceTitle: 'Building Mnemos: Air-Gapped Literature Intelligence'
	},
	{
		id: 'memgraph',
		label: 'Memgraph',
		type: 'concept',
		domain: 'knowledge-graph',
		definition:
			'In-memory OpenCypher property graph engine storing extracted nodes, typed edges, chunk provenance bags, and ontology audit proposals.',
		aliases: ['Memgraph MAGE'],
		x: 438,
		y: 46,
		sourceSlug: SLUG_MNEMOS,
		sourceAnchor: 'memgraph-plus-sqlite-wal-instead-of-postgres-adr-0001',
		sourceTitle: 'Building Mnemos: Air-Gapped Literature Intelligence'
	},
	{
		id: 'fsrs6',
		label: 'FSRS-6',
		type: 'fact',
		domain: 'spaced-repetition',
		definition:
			'Twenty-one-parameter spaced repetition scheduler (w[20]=0.1542 decay) tracking memory stability, damped difficulty, and retrievability inside Mnemos SQLite WAL storage.',
		aliases: ['py-fsrs 6.x'],
		x: 562,
		y: 140,
		sourceSlug: SLUG_MNEMOS,
		sourceAnchor: 'compiling-five-card-types-and-fsrs-6-memory-schedules',
		sourceTitle: 'Building Mnemos: Air-Gapped Literature Intelligence'
	},
	{
		id: 'engram',
		label: 'Engram',
		type: 'paper',
		domain: 'llm-architecture',
		definition:
			'Conditional memory primitive adding O(1) static n-gram lookup tables alongside sparse Mixture-of-Experts routing via tokenizer compression and context-aware gating.',
		aliases: ['Engram-27B', 'Dual Sparsity'],
		x: 192,
		y: 168,
		sourceSlug: SLUG_ENGRAM,
		sourceAnchor: 'abstract',
		sourceTitle: 'Understanding Engram: A New Memory Primitive for LLMs'
	},
	{
		id: 'flashattn',
		label: 'FlashAttention',
		type: 'paper',
		domain: 'ml-systems',
		definition:
			'IO-aware exact attention kernel tiling query, key, and value blocks in GPU SRAM to eliminate quadratic HBM memory traffic across long sequences.',
		aliases: ['FlashAttention MHA'],
		x: 84,
		y: 218,
		sourceSlug: SLUG_FLASHATTN,
		sourceAnchor: 'introduction',
		sourceTitle: 'FlashAttention: Accelerating Deep Learning with Docker'
	},
	{
		id: 'fungal-lm',
		label: '2B Fungal LM',
		type: 'concept',
		domain: 'genomics-fm',
		definition:
			'Domain-specific 2B-parameter genomic language model trained on 4,000 fungal genomes (16 GPUs), improving variant effect prediction by 15% over generic vertebrate baselines.',
		aliases: ['Fungal Genome LM', '8B Genotype-Phenotype FT'],
		x: 340,
		y: 200,
		sourceSlug: SLUG_FUNGAL,
		sourceAnchor: 'why-generalist-genomic-foundation-models-struggle-on-fungi',
		sourceTitle: 'Training a 2B Fungal Genome LM & Antibody Loop',
		cvHref: '/cv#experience',
		cvLabel: 'Triplebar · 2B–8B Models on CV'
	},
	{
		id: 'boltz',
		label: 'Boltz-1x',
		type: 'paper',
		domain: 'structural-bio',
		definition:
			'Open-weights biomolecular complex predictor using diffusion backbones and Boltzmann steering potentials for multi-chain structure prediction and antibody triage.',
		aliases: ['Boltz'],
		x: 514,
		y: 238,
		sourceSlug: SLUG_BOLTZ,
		sourceAnchor: 'using-boltz-1x-for-biomolecular-prediction-a-practical-example',
		sourceTitle: 'Boltz-1x: Biomolecular Structure Prediction Guide',
		cvHref: '/cv#experience',
		cvLabel: 'Triplebar · -40% Wet-Lab Screening Cost'
	},
	{
		id: 'vertex-ai',
		label: 'Vertex AI',
		type: 'concept',
		domain: 'cloud-gpu',
		definition:
			'Google Cloud managed training and batch GPU orchestration platform executing pinned Docker containers for FlashAttention Transformers and Parabricks WGS pipelines.',
		aliases: ['Vertex AI Custom Jobs'],
		x: 98,
		y: 334,
		sourceSlug: SLUG_VERTEX,
		sourceAnchor: 'introduction',
		sourceTitle: 'Scaling ML Training with Vertex AI Custom Jobs',
		cvHref: '/cv#experience',
		cvLabel: 'Triplebar · GCP Vertex AI Pipeline'
	},
	{
		id: 'parabricks',
		label: 'Parabricks',
		type: 'concept',
		domain: 'gpu-genomics',
		definition:
			'CUDA-accelerated genomic secondary analysis suite cutting 72-hour CPU GATK workflows to 2 hours while maintaining clinical concordance against GIAB HG001/HG002 truth sets.',
		aliases: ['NVIDIA Parabricks'],
		x: 268,
		y: 330,
		sourceSlug: SLUG_PARABRICKS,
		sourceAnchor: 'when-secondary-analysis-becomes-the-wet-lab-bottleneck',
		sourceTitle: 'From 72 Hours to 2: GPU Genomics with Parabricks & Vertex AI',
		cvHref: '/cv#experience',
		cvLabel: 'Triplebar · 200+ WGS/wk on CV'
	},
	{
		id: 'portello',
		label: 'Portello',
		type: 'paper',
		domain: 'long-read-wgs',
		definition:
			'Alignment transfer method composing HiFi read-to-contig and contig-to-GRCh38 alignments to cut DeepVariant HG002 small-variant errors by 47% without retraining callers.',
		aliases: ['Read Mapping Transfer'],
		x: 420,
		y: 342,
		sourceSlug: SLUG_PORTELLO,
		sourceAnchor: 'results',
		sourceTitle: 'Portello: Assembly Transfer for Rare-Disease WGS'
	},
	{
		id: 'rfdiffusion',
		label: 'RFDiffusion',
		type: 'concept',
		domain: 'protein-design',
		definition:
			'SE(3)-equivariant denoising diffusion generator sampling diverse de novo antibody CDR backbone scaffolds prior to ESM and Boltz interface triage.',
		aliases: ['RFdiffusion'],
		x: 556,
		y: 334,
		sourceSlug: SLUG_FUNGAL,
		sourceAnchor: 'pairing-rfdiffusion-esm-and-boltz-for-naive-antibody-triage',
		sourceTitle: 'Training a 2B Fungal Genome LM & Antibody Loop',
		cvHref: '/cv#experience',
		cvLabel: 'Triplebar · Antibody Design Stack'
	}
];

export const MNEMOS_CORPUS_EDGES: MnemosGraphEdge[] = [
	{
		id: 'e-mnemos-qwen',
		from: 'mnemos',
		to: 'qwen',
		type: 'depends_on',
		sourceDoc: '0025-building-mnemos.md',
		sourceChunk: 'Single-Server Inference with Qwen3.6-35B-A3B and vLLM',
		sourceSlug: SLUG_MNEMOS,
		sourceAnchor: 'single-server-inference-with-qwen36-35b-a3b-and-vllm',
		sourceTitle: 'Building Mnemos: Air-Gapped Literature Intelligence',
		extractorModel: 'Qwen/Qwen3.6-35B-A3B-FP8',
		confidence: 0.95,
		rationale:
			'Mnemos serves a single open-weights MoE model (Qwen3.6-35B-A3B-FP8) behind local vLLM for both Instructor extraction and Hermes Agent tool calls without cloud egress.'
	},
	{
		id: 'e-mnemos-memgraph',
		from: 'mnemos',
		to: 'memgraph',
		type: 'depends_on',
		sourceDoc: '0025-building-mnemos.md',
		sourceChunk: 'Why Proprietary Biotech R&D Cannot Live in Cloud RAG',
		sourceSlug: SLUG_MNEMOS,
		sourceAnchor: 'why-proprietary-biotech-rd-cannot-live-in-cloud-rag',
		sourceTitle: 'Building Mnemos: Air-Gapped Literature Intelligence',
		extractorModel: 'Qwen/Qwen3.6-35B-A3B-FP8',
		confidence: 0.95,
		rationale:
			'Mnemos compiles every ingested document into typed graph entities and provenance-bearing edges stored inside Memgraph.'
	},
	{
		id: 'e-mnemos-fsrs6',
		from: 'mnemos',
		to: 'fsrs6',
		type: 'depends_on',
		sourceDoc: '0025-building-mnemos.md',
		sourceChunk: 'Why Proprietary Biotech R&D Cannot Live in Cloud RAG',
		sourceSlug: SLUG_MNEMOS,
		sourceAnchor: 'why-proprietary-biotech-rd-cannot-live-in-cloud-rag',
		sourceTitle: 'Building Mnemos: Air-Gapped Literature Intelligence',
		extractorModel: 'Qwen/Qwen3.6-35B-A3B-FP8',
		confidence: 0.95,
		rationale:
			'Mnemos schedules durable human recall across five card types through a 21-parameter FSRS-6 spaced repetition SQLite sidecar.'
	},
	{
		id: 'e-memgraph-fsrs6',
		from: 'memgraph',
		to: 'fsrs6',
		type: 'prerequisite_of',
		sourceDoc: '0025-building-mnemos.md',
		sourceChunk: 'Compiling Five Card Types and FSRS-6 Memory Schedules',
		sourceSlug: SLUG_MNEMOS,
		sourceAnchor: 'compiling-five-card-types-and-fsrs-6-memory-schedules',
		sourceTitle: 'Building Mnemos: Air-Gapped Literature Intelligence',
		extractorModel: 'Qwen/Qwen3.6-35B-A3B-FP8',
		confidence: 0.9,
		rationale:
			'Every card compiled by kg_shared.cards.templating from verified Memgraph nodes and edges enters SQLite under 21-parameter FSRS-6 scheduling.'
	},
	{
		id: 'e-qwen-flashattn',
		from: 'qwen',
		to: 'flashattn',
		type: 'depends_on',
		sourceDoc: '0012-flashattn.md',
		sourceChunk: 'Introduction · IO-Aware Attention',
		sourceSlug: SLUG_FLASHATTN,
		sourceAnchor: 'introduction',
		sourceTitle: 'FlashAttention: Accelerating Deep Learning with Docker',
		extractorModel: 'Qwen/Qwen3.6-35B-A3B-FP8',
		confidence: 0.92,
		rationale:
			'Long-context transformer and MoE serving stacks rely on tiled SRAM FlashAttention kernels to sustain 32K–131K sequence windows without quadratic HBM overhead.'
	},
	{
		id: 'e-qwen-engram',
		from: 'qwen',
		to: 'engram',
		type: 'agrees_with',
		sourceDoc: '0019-engram-deepseek.md',
		sourceChunk: 'Abstract · Dual Sparsity Paradigm',
		sourceSlug: SLUG_ENGRAM,
		sourceAnchor: 'abstract',
		sourceTitle: 'Understanding Engram: A New Memory Primitive for LLMs',
		extractorModel: 'Qwen/Qwen3.6-35B-A3B-FP8',
		confidence: 0.9,
		rationale:
			'Engram adds O(1) conditional memory lookup as a complementary sparsity axis alongside conditional Mixture-of-Experts computation used in sparse routing LLMs.'
	},
	{
		id: 'e-engram-flashattn',
		from: 'engram',
		to: 'flashattn',
		type: 'agrees_with',
		sourceDoc: '0019-engram-deepseek.md',
		sourceChunk: 'Abstract · Deepening Effective Reasoning Capacity',
		sourceSlug: SLUG_ENGRAM,
		sourceAnchor: 'abstract',
		sourceTitle: 'Understanding Engram: A New Memory Primitive for LLMs',
		extractorModel: 'Qwen/Qwen3.6-35B-A3B-FP8',
		confidence: 0.88,
		rationale:
			'By offloading static n-gram pattern reconstruction to conditional memory lookups, Engram frees global self-attention capacity for long-context reasoning.'
	},
	{
		id: 'e-memgraph-fungal',
		from: 'memgraph',
		to: 'fungal-lm',
		type: 'contains',
		sourceDoc: '0027-fungal-genome-lm-antibody-triage.md',
		sourceChunk: 'Why Generalist Genomic Foundation Models Struggle on Fungi',
		sourceSlug: SLUG_FUNGAL,
		sourceAnchor: 'why-generalist-genomic-foundation-models-struggle-on-fungi',
		sourceTitle: 'Training a 2B Fungal Genome LM & Antibody Loop',
		extractorModel: 'Qwen/Qwen3.6-35B-A3B-FP8',
		confidence: 0.89,
		rationale:
			'Corpus extraction indexes genomic foundation model benchmarks (4,000 fungal genomes, +15% VEP accuracy) as verifiable concept and fact nodes inside the graph.'
	},
	{
		id: 'e-vertex-flashattn',
		from: 'vertex-ai',
		to: 'flashattn',
		type: 'depends_on',
		sourceDoc: '0016-vertex-ai-gcp.md',
		sourceChunk: 'Introduction · Vertex AI Custom Jobs',
		sourceSlug: SLUG_VERTEX,
		sourceAnchor: 'introduction',
		sourceTitle: 'Scaling ML Training with Vertex AI Custom Jobs',
		extractorModel: 'Qwen/Qwen3.6-35B-A3B-FP8',
		confidence: 0.95,
		rationale:
			'Vertex AI Custom Jobs package the FlashAttention Transformer Docker container onto managed multi-GPU cloud workers when local GPUs run out of headroom.'
	},
	{
		id: 'e-parabricks-vertex',
		from: 'parabricks',
		to: 'vertex-ai',
		type: 'depends_on',
		sourceDoc: '0026-parabricks-gpu-genomics.md',
		sourceChunk: 'When Secondary Analysis Becomes the Wet-Lab Bottleneck',
		sourceSlug: SLUG_PARABRICKS,
		sourceAnchor: 'when-secondary-analysis-becomes-the-wet-lab-bottleneck',
		sourceTitle: 'From 72 Hours to 2: GPU Genomics with Parabricks & Vertex AI',
		extractorModel: 'Qwen/Qwen3.6-35B-A3B-FP8',
		confidence: 0.9,
		rationale:
			'Production NVIDIA Parabricks runs execute on Google Cloud Vertex AI preemptible GPU workers, sustaining 200+ weekly whole genomes at 2-hour turnaround.'
	},
	{
		id: 'e-parabricks-fungal',
		from: 'parabricks',
		to: 'fungal-lm',
		type: 'prerequisite_of',
		sourceDoc: '0026-parabricks-gpu-genomics.md',
		sourceChunk: 'Feeding Downstream Foundation Models Without Lag',
		sourceSlug: SLUG_PARABRICKS,
		sourceAnchor: 'feeding-downstream-foundation-models-without-lag',
		sourceTitle: 'From 72 Hours to 2: GPU Genomics with Parabricks & Vertex AI',
		extractorModel: 'Qwen/Qwen3.6-35B-A3B-FP8',
		confidence: 0.9,
		rationale:
			'Rapid GPU alignment and variant calling turn raw sequencing reads into variant haplotypes on the same day, feeding downstream 2B–8B genomic foundation model scoring.'
	},
	{
		id: 'e-portello-parabricks',
		from: 'portello',
		to: 'parabricks',
		type: 'agrees_with',
		sourceDoc: '0021-portello.md',
		sourceChunk: 'Results · Small Variant Calling Accuracy',
		sourceSlug: SLUG_PORTELLO,
		sourceAnchor: 'results',
		sourceTitle: 'Portello: Assembly Transfer for Rare-Disease WGS',
		extractorModel: 'Qwen/Qwen3.6-35B-A3B-FP8',
		confidence: 0.87,
		rationale:
			'Like GPU DeepVariant validation in Parabricks against GIAB HG002 truth sets, Portello transfers contig alignments to unchanged DeepVariant and cuts HG002 errors 47%.'
	},
	{
		id: 'e-fungal-boltz',
		from: 'fungal-lm',
		to: 'boltz',
		type: 'agrees_with',
		sourceDoc: '0027-fungal-genome-lm-antibody-triage.md',
		sourceChunk: 'Measuring Computational Biology Strictly by Experimental Yield',
		sourceSlug: SLUG_FUNGAL,
		sourceAnchor: 'measuring-computational-biology-strictly-by-experimental-yield',
		sourceTitle: 'Training a 2B Fungal Genome LM & Antibody Loop',
		extractorModel: 'Qwen/Qwen3.6-35B-A3B-FP8',
		confidence: 0.85,
		rationale:
			'Fast GPU genomics, domain-matched genomic LMs, and Boltz complex verification combine to close the dry-lab to wet-lab validation loop on experimental hit yield.'
	},
	{
		id: 'e-rfdiffusion-boltz',
		from: 'rfdiffusion',
		to: 'boltz',
		type: 'prerequisite_of',
		sourceDoc: '0027-fungal-genome-lm-antibody-triage.md',
		sourceChunk: 'Pairing RFDiffusion, ESM, and Boltz for Naive Antibody Triage',
		sourceSlug: SLUG_FUNGAL,
		sourceAnchor: 'pairing-rfdiffusion-esm-and-boltz-for-naive-antibody-triage',
		sourceTitle: 'Training a 2B Fungal Genome LM & Antibody Loop',
		extractorModel: 'Qwen/Qwen3.6-35B-A3B-FP8',
		confidence: 0.95,
		rationale:
			'Naive antibody triage separates CDR backbone generation in RFDiffusion from all-atom complex verification in Boltz, cutting experimental screening cost by 40%.'
	},
	{
		id: 'e-fsrs6-boltz',
		from: 'fsrs6',
		to: 'boltz',
		type: 'cites',
		sourceDoc: '0009-boltz.md',
		sourceChunk: 'Using Boltz-1x for Biomolecular Prediction',
		sourceSlug: SLUG_BOLTZ,
		sourceAnchor: 'using-boltz-1x-for-biomolecular-prediction-a-practical-example',
		sourceTitle: 'Boltz-1x: Biomolecular Structure Prediction Guide',
		extractorModel: 'Qwen/Qwen3.6-35B-A3B-FP8',
		confidence: 0.91,
		rationale:
			'FSRS-6 spaced repetition schedules empirical structural biology benchmarks (such as Boltz-1x predicting the GSK3B-FRAT1 complex at 0.71 Å RMSD) inside Mnemos recall decks.'
	}
];

export const MNEMOS_CORPUS_CARDS: MnemosFlashcard[] = [
	// 1. Building Mnemos (0025)
	{
		id: 'c-mnemos-atomic',
		cardType: 'atomic',
		anchorNodeId: 'mnemos',
		anchorLabel: 'Atomic · Mnemos',
		front:
			'Why can proprietary biotech R&D programs not rely on standard cloud vector RAG systems?',
		backSummary:
			'Cloud RAG exposes confidential targets, assay failures, and SAR tables outside the lab boundary while discarding typed claim structure and chunk provenance.',
		backDetails: [
			'Mnemos runs air-gapped on local vLLM (Qwen3.6-35B-A3B-FP8), Docling, Memgraph, and SQLite WAL.',
			'Every edge preserves source document, section anchor, confidence score, and rationale.'
		],
		tags: ['mnemos', 'ai-systems', 'air-gapped'],
		sourceSlug: SLUG_MNEMOS,
		sourceAnchor: 'why-proprietary-biotech-rd-cannot-live-in-cloud-rag',
		sourceTitle: 'Building Mnemos: Air-Gapped Literature Intelligence'
	},
	{
		id: 'c-mnemos-qwen-fwd',
		cardType: 'edge_forward',
		anchorNodeId: 'mnemos',
		anchorEdgeId: 'e-mnemos-qwen',
		anchorLabel: 'Forward Edge · Mnemos → Qwen3.6-35B',
		front:
			'How does Mnemos structure deterministic extraction using local Qwen3.6-35B-A3B-FP8 over vLLM?',
		backSummary:
			'LLMExtractor calls vLLM xgrammar via Instructor in JSON_SCHEMA mode at temperature 0.0 against a discriminated union of 6 node kinds and seed edges.',
		backDetails: [
			'One local :8010 endpoint serves both extraction and host-side Hermes Agent MCP calls via 3B active MoE routing.',
			'_stamp_provenance overwrites placeholder IDs with deterministic content hashes so re-ingestion stays idempotent.'
		],
		tags: ['qwen3.6', 'vllm', 'instructor'],
		sourceSlug: SLUG_MNEMOS,
		sourceAnchor: 'single-server-inference-with-qwen36-35b-a3b-and-vllm',
		sourceTitle: 'Building Mnemos: Air-Gapped Literature Intelligence'
	},
	{
		id: 'c-memgraph-adr-prov',
		cardType: 'provenance',
		anchorNodeId: 'memgraph',
		anchorEdgeId: 'e-mnemos-memgraph',
		anchorLabel: 'Provenance · ADR 0001 Storage Split',
		front: 'Why does Mnemos pair Memgraph with SQLite WAL instead of running Postgres (ADR 0001)?',
		backSummary:
			'Memgraph handles OpenCypher 1-hop/2-hop graph queries, while a single WAL-mode SQLite file handles row-per-card FSRS-6 state and FTS5 search without Postgres daemon overhead.',
		backDetails: [
			'Because foreign_keys=ON, busy_timeout=5000, and synchronous=NORMAL reset per connection, every session enters through sqlite_connect().',
			'LlamaIndex Workflows (ADR 0002) isolates parse -> extract -> assemble with zero DB side effects.'
		],
		tags: ['adr-0001', 'memgraph', 'sqlite'],
		sourceSlug: SLUG_MNEMOS,
		sourceAnchor: 'memgraph-plus-sqlite-wal-instead-of-postgres-adr-0001',
		sourceTitle: 'Building Mnemos: Air-Gapped Literature Intelligence'
	},
	{
		id: 'c-memgraph-nbhd',
		cardType: 'neighborhood',
		anchorNodeId: 'memgraph',
		anchorLabel: 'Neighborhood · Memgraph in Mnemos',
		front:
			'Trace Memgraph across Mnemos: what feeds it, what does it index, and how does it drive FSRS-6?',
		backSummary:
			'Memgraph sits at the center of ingestion, ontology governance, and five-type card generation:',
		backDetails: [
			'depends_on <- Mnemos (stores closed 6-node / seed-edge graph while routing novel predicates to proposed.yaml)',
			'contains -> 2B Fungal LM & corpus knowledge (preserving source chunk and confidence per edge)',
			'prerequisite_of -> FSRS-6 (templating.py compiles Atomic, Forward/Reverse Edge, Provenance, and Neighborhood cards)'
		],
		tags: ['memgraph', 'neighborhood', 'fsrs-6'],
		sourceSlug: SLUG_MNEMOS,
		sourceAnchor: 'compiling-five-card-types-and-fsrs-6-memory-schedules',
		sourceTitle: 'Building Mnemos: Air-Gapped Literature Intelligence'
	},

	// 2. FSRS-6 & Parabricks (0026)
	{
		id: 'c-fsrs6-atomic',
		cardType: 'atomic',
		anchorNodeId: 'fsrs6',
		anchorLabel: 'Atomic · FSRS-6',
		front: 'What three memory state variables and decay law govern 21-parameter FSRS-6 scheduling?',
		backSummary:
			'Stability S (days at 90% retrievability), damped Difficulty D (1–10), and Retrievability R(t,S) governed by trainable power-law decay w[20]=0.1542.',
		backDetails: [
			'Same-day reviews (elapsed < 1 day) update short-term stability via w[17..19].',
			'After lapse (Again), stability scales downward while difficulty reverts partially toward Easy initial difficulty.'
		],
		tags: ['fsrs-6', 'memory', 'spaced-repetition'],
		sourceSlug: SLUG_MNEMOS,
		sourceAnchor: 'compiling-five-card-types-and-fsrs-6-memory-schedules',
		sourceTitle: 'Building Mnemos: Air-Gapped Literature Intelligence'
	},
	{
		id: 'c-parabricks-atomic',
		cardType: 'atomic',
		anchorNodeId: 'parabricks',
		anchorLabel: 'Atomic · NVIDIA Parabricks',
		front:
			'Why does moving WGS secondary analysis to NVIDIA Parabricks lower both latency and cloud compute spend?',
		backSummary:
			'Parabricks cuts 72-hour CPU GATK workflows to ~2 hours on GPU (10–15 min per 30x genome on H100), shrinking instance rental duration and spot preemption windows.',
		backDetails: [
			'Re-implements BWA-MEM, MarkDuplicates, BQSR, HaplotypeCaller, and DeepVariant on CUDA.',
			'Outputs remain concordant with CPU references so downstream validation holds unchanged.'
		],
		tags: ['parabricks', 'genomics', 'gpu'],
		sourceSlug: SLUG_PARABRICKS,
		sourceAnchor: 'when-secondary-analysis-becomes-the-wet-lab-bottleneck',
		sourceTitle: 'From 72 Hours to 2: GPU Genomics with Parabricks & Vertex AI'
	},
	{
		id: 'c-parabricks-vertex-fwd',
		cardType: 'edge_forward',
		anchorNodeId: 'parabricks',
		anchorEdgeId: 'e-parabricks-vertex',
		anchorLabel: 'Forward Edge · Parabricks → Vertex AI',
		front:
			'How do gabenavarro/parabrick containers guarantee identical behavior between WSL2 workstations and Vertex AI?',
		backSummary:
			'Both local WSL2 dev and production Vertex AI GPU workers run one container built on clara-parabricks:4.5.1-1 with pinned STAR, BWA, fastp, and pysam.',
		backDetails: [
			'Sets NCCL_SOCKET_IFNAME=^docker0,lo and an nvidia-smi HEALTHCHECK so wedged nodes fail fast.',
			'Supports 200+ whole genomes weekly at ~2 hours per cohort batch.'
		],
		tags: ['parabricks', 'vertex-ai', 'docker'],
		sourceSlug: SLUG_PARABRICKS,
		sourceAnchor: 'local-wsl2-and-cloud-container-parity',
		sourceTitle: 'From 72 Hours to 2: GPU Genomics with Parabricks & Vertex AI'
	},
	{
		id: 'c-parabricks-giab-prov',
		cardType: 'provenance',
		anchorNodeId: 'parabricks',
		anchorEdgeId: 'e-parabricks-vertex',
		anchorLabel: 'Provenance · GIAB Concordance Check',
		front:
			'How is variant accuracy verified before promoting a new Parabricks GPU container image to production?',
		backSummary:
			'Automated benchmarking runs pbrun fq2bam + HaplotypeCaller and DeepVariant against NIST GIAB HG001/HG002 truth sets inside high-confidence BED intervals.',
		backDetails: [
			'Stratifies SNP and indel precision/recall against CPU BWA-MEM + GATK baselines.',
			'Confirms homopolymer loci and Pair-HMM likelihoods match within production tolerances.'
		],
		tags: ['giab', 'hg002', 'concordance'],
		sourceSlug: SLUG_PARABRICKS,
		sourceAnchor: 'verifying-clinical-grade-concordance-with-giab-truth-sets',
		sourceTitle: 'From 72 Hours to 2: GPU Genomics with Parabricks & Vertex AI'
	},
	{
		id: 'c-parabricks-nbhd',
		cardType: 'neighborhood',
		anchorNodeId: 'parabricks',
		anchorLabel: 'Neighborhood · Parabricks Genomics Spine',
		front:
			'How does Parabricks connect upstream cloud infra, assembly benchmarks, and downstream genomic LMs?',
		backSummary:
			'Parabricks sits between cloud GPU infrastructure and downstream ML model scoring:',
		backDetails: [
			'depends_on -> Vertex AI (executes spot/preemptible GPU workers with GCS NVMe staging)',
			'agrees_with <- Portello (both benchmark variant concordance carefully on GIAB HG002)',
			'prerequisite_of -> 2B Fungal LM (same-day VCF/consensus outputs feed variant effect prediction)'
		],
		tags: ['parabricks', 'neighborhood', 'genomics'],
		sourceSlug: SLUG_PARABRICKS,
		sourceAnchor: 'feeding-downstream-foundation-models-without-lag',
		sourceTitle: 'From 72 Hours to 2: GPU Genomics with Parabricks & Vertex AI'
	},

	// 3. Fungal Genome LM & Antibody Triage (0027)
	{
		id: 'c-fungal-atomic',
		cardType: 'atomic',
		anchorNodeId: 'fungal-lm',
		anchorLabel: 'Atomic · 2B Fungal Genome LM',
		front:
			'Why did pre-training a dedicated 2B fungal genome LM outperform generic genomic foundation models by 15%?',
		backSummary:
			'Models trained mainly on mammalian DNA misread fungal codon usage, intron boundaries, and biosynthetic cluster motifs.',
		backDetails: [
			'Pre-trained on 4,000 curated fungal genomes across 16 GPUs multi-node.',
			'Evaluated on held-out clades rather than random splits to prevent homologous paralog leakage.'
		],
		tags: ['genomic-lm', 'fungi', 'strain-engineering'],
		sourceSlug: SLUG_FUNGAL,
		sourceAnchor: 'why-generalist-genomic-foundation-models-struggle-on-fungi',
		sourceTitle: 'Training a 2B Fungal Genome LM & Antibody Loop'
	},
	{
		id: 'c-fungal-memory-prov',
		cardType: 'provenance',
		anchorNodeId: 'fungal-lm',
		anchorEdgeId: 'e-parabricks-fungal',
		anchorLabel: 'Provenance · 8B Fine-Tuning GPU Budget',
		front:
			'Which three memory controls enabled scaling genotype-phenotype fine-tuning up to 8B parameters inside fixed cluster GPUs?',
		backSummary:
			'Mixed-precision bf16 training, FlashAttention tiled kernels, and selective activation checkpointing inside PyTorch distributed workflows.',
		backDetails: [
			'Recomputing nonlinear layers traded ~25% extra compute to eliminate HBM OOMs.',
			'Clade-based validation splits verified sequence generalization.'
		],
		tags: ['bf16', 'checkpointing', 'genomics-fm'],
		sourceSlug: SLUG_FUNGAL,
		sourceAnchor: 'fitting-2b-pre-training-and-8b-fine-tuning-inside-fixed-gpu-memory',
		sourceTitle: 'Training a 2B Fungal Genome LM & Antibody Loop'
	},
	{
		id: 'c-rfdiff-boltz-fwd',
		cardType: 'edge_forward',
		anchorNodeId: 'rfdiffusion',
		anchorEdgeId: 'e-rfdiffusion-boltz',
		anchorLabel: 'Forward Edge · RFDiffusion → Boltz-1x',
		front: 'How do RFDiffusion, ESM, and Boltz-1x divide labor in naive antibody triage?',
		backSummary:
			'RFDiffusion samples diverse CDR backbones, ESM scores sequence plausibility, and Boltz-1x folds antibody-antigen complexes for interface confidence.',
		backDetails: [
			'Separates generative structural diversity from biophysical complex triage.',
			'Reduced wet-lab antibody screening cost by 40% prior to synthesis.'
		],
		tags: ['antibody', 'rfdiffusion', 'boltz'],
		sourceSlug: SLUG_FUNGAL,
		sourceAnchor: 'pairing-rfdiffusion-esm-and-boltz-for-naive-antibody-triage',
		sourceTitle: 'Training a 2B Fungal Genome LM & Antibody Loop'
	},
	{
		id: 'c-boltz-rfdiff-rev',
		cardType: 'edge_reverse',
		anchorNodeId: 'boltz',
		anchorEdgeId: 'e-rfdiffusion-boltz',
		anchorLabel: 'Reverse Edge · Boltz-1x ← RFDiffusion',
		front:
			'When Boltz-1x filters candidate binders by interface PAE, what upstream step supplies its conformational hypotheses?',
		backSummary:
			'SE(3)-equivariant denoising in RFDiffusion supplies de novo CDR loop geometries tailored to the target epitope before complex folding.',
		backDetails: [
			'ESM filters aggregation-prone frameworks and outlier substitutions between generation and folding.',
			'Bench teams focus synthesis budgets strictly on higher-confidence candidates.'
		],
		tags: ['protein-design', 'boltz', 'rfdiffusion'],
		sourceSlug: SLUG_FUNGAL,
		sourceAnchor: 'pairing-rfdiffusion-esm-and-boltz-for-naive-antibody-triage',
		sourceTitle: 'Training a 2B Fungal Genome LM & Antibody Loop'
	},
	{
		id: 'c-fungal-nbhd',
		cardType: 'neighborhood',
		anchorNodeId: 'fungal-lm',
		anchorLabel: 'Neighborhood · 2B Fungal LM & Experimental Loop',
		front:
			'Connect the full stack around the 2B Fungal LM: what feeds it, where is it indexed, and how does it meet structure design?',
		backSummary:
			'The 2B Fungal LM connects GPU genomics directly to experimental strain and binder decisions:',
		backDetails: [
			'prerequisite_of <- Parabricks (2-hour WGS processing delivers same-day variants)',
			'agrees_with -> Boltz-1x (pair sequence prioritization with 3D complex triage inside wet-lab loops)',
			'contains <- Memgraph (stores domain facts and clade validation provenance)'
		],
		tags: ['genomic-lm', 'neighborhood', 'wet-lab'],
		sourceSlug: SLUG_FUNGAL,
		sourceAnchor: 'measuring-computational-biology-strictly-by-experimental-yield',
		sourceTitle: 'Training a 2B Fungal Genome LM & Antibody Loop'
	},

	// 4. Boltz-1x (0009)
	{
		id: 'c-boltz-atomic',
		cardType: 'atomic',
		anchorNodeId: 'boltz',
		anchorLabel: 'Atomic · Boltz-1x',
		front:
			'What architectural mechanism differentiates Boltz-1x from standard single-pass diffusion folders?',
		backSummary:
			'Boltz-1x pairs an AlphaFold3-style biomolecular diffusion backbone with Boltzmann inference-time steering potentials across proteins, ligands, and nucleic acids.',
		backDetails: [
			'Benchmark walk-through predicts the GSK3B-FRAT1 complex (PDB 1GNG) at 0.71 Å RMSD.',
			'Supports local CUDA 12.6 Docker YAML configuration workflows.'
		],
		tags: ['boltz-1x', 'structural-bio'],
		sourceSlug: SLUG_BOLTZ,
		sourceAnchor: 'using-boltz-1x-for-biomolecular-prediction-a-practical-example',
		sourceTitle: 'Boltz-1x: Biomolecular Structure Prediction Guide'
	},
	{
		id: 'c-boltz-fsrs-prov',
		cardType: 'provenance',
		anchorNodeId: 'boltz',
		anchorEdgeId: 'e-fsrs6-boltz',
		anchorLabel: 'Provenance · GSK3B-FRAT1 Benchmark',
		front:
			'Which experimental complex and accuracy benchmark validates the Boltz-1x Docker guide in the corpus?',
		backSummary:
			'Predicting the GSK3B-FRAT1 Wnt signaling complex (PDB 1GNG) matches crystal coordinates to 0.71 Å RMSD in PyMOL.',
		backDetails: [
			'FRAT1 binds GSK3B and blocks kinase phosphorylation of beta-catenin.',
			'Extracted from Qwen3.6 pass over boltz-1x practical guide.'
		],
		tags: ['provenance', 'boltz-1x', '1gng'],
		sourceSlug: SLUG_BOLTZ,
		sourceAnchor: 'using-boltz-1x-for-biomolecular-prediction-a-practical-example',
		sourceTitle: 'Boltz-1x: Biomolecular Structure Prediction Guide'
	},

	// 5. Portello (0021)
	{
		id: 'c-portello-atomic',
		cardType: 'atomic',
		anchorNodeId: 'portello',
		anchorLabel: 'Atomic · Portello',
		front:
			'How does Portello reduce HG002 DeepVariant small-variant errors by 47% without retraining DeepVariant?',
		backSummary:
			'Portello aligns HiFi reads to haplotype-resolved de novo sample contigs first and mathematically composes read->contig and contig->GRCh38 alignments.',
		backDetails: [
			'Turns patient contigs into a sample-specific alignment decoy resolving paralogs and VNTRs.',
			'Adds clean HP/PS phasing tags and left-shifted normalized indels.'
		],
		tags: ['portello', 'long-read', 'wgs'],
		sourceSlug: SLUG_PORTELLO,
		sourceAnchor: 'results',
		sourceTitle: 'Portello: Assembly Transfer for Rare-Disease WGS'
	},
	{
		id: 'c-portello-parabricks-fwd',
		cardType: 'edge_forward',
		anchorNodeId: 'portello',
		anchorEdgeId: 'e-portello-parabricks',
		anchorLabel: 'Forward Edge · Portello ↔ Parabricks',
		front:
			'What validation standard links Portello long-read alignment transfer with Parabricks GPU germline pipelines?',
		backSummary:
			'Both measure SNP/indel gains against NIST GIAB HG002 truth sets so callers (CPU or GPU DeepVariant) preserve clinical concordance.',
		backDetails: [
			'Portello repairs tandem-repeat pileups and splits around minimap2 Z-drop gaps via CIGAR/MD transfer.'
		],
		tags: ['portello', 'hg002', 'deepvariant'],
		sourceSlug: SLUG_PORTELLO,
		sourceAnchor: 'methods',
		sourceTitle: 'Portello: Assembly Transfer for Rare-Disease WGS'
	},

	// 6. Engram (0019)
	{
		id: 'c-engram-atomic',
		cardType: 'atomic',
		anchorNodeId: 'engram',
		anchorLabel: 'Atomic · Engram Memory Primitive',
		front:
			'How does DeepSeek Engram pair conditional memory with Mixture-of-Experts computation in LLMs?',
		backSummary:
			'Engram provides O(1) deterministic multi-head hash lookups of static N-gram patterns alongside dynamic MoE routing, guided by a U-shaped allocation scaling law.',
		backDetails: [
			'Tokenizer compression reduces canonical vocab size by 23%.',
			'Context-aware gating suppresses collided hash lookups while offloading static pattern reconstruction.'
		],
		tags: ['engram', 'moe', 'llm-architecture'],
		sourceSlug: SLUG_ENGRAM,
		sourceAnchor: 'abstract',
		sourceTitle: 'Understanding Engram: A New Memory Primitive for LLMs'
	},
	{
		id: 'c-engram-hash-prov',
		cardType: 'provenance',
		anchorNodeId: 'engram',
		anchorEdgeId: 'e-qwen-engram',
		anchorLabel: 'Provenance · Engram Retrieval Phase',
		front:
			'In Engram §2 Architecture, what avoids materializing ~2 trillion raw 3-gram combinations for a 128K vocabulary?',
		backSummary:
			'Tokenizer canonical compression (-23% vocab) followed by K=8 independent deterministic multi-head hash functions mapping N-grams to compact embedding tables.',
		backDetails: [
			'Addresses depend solely on input token IDs, enabling host prefetching before layer execution.'
		],
		tags: ['provenance', 'engram', 'hashing'],
		sourceSlug: SLUG_ENGRAM,
		sourceAnchor: '2-architecture',
		sourceTitle: 'Understanding Engram: A New Memory Primitive for LLMs'
	},

	// 7. FlashAttention (0012) & Vertex AI (0016) & DRAGEN-GATK (0004)
	{
		id: 'c-flashattn-atomic',
		cardType: 'atomic',
		anchorNodeId: 'flashattn',
		anchorLabel: 'Atomic · FlashAttention',
		front:
			'How does FlashAttention reduce self-attention memory from O(N^2) to O(N) without approximation?',
		backSummary:
			'It tiles Q, K, and V blocks inside fast on-chip GPU SRAM using online softmax rescaling instead of writing the N x N matrix to HBM.',
		backDetails: [
			'Stores log-sum-exp normalization statistics so backward recomputation reproduces exact attention gradients.'
		],
		tags: ['flashattention', 'cuda', 'ml-systems'],
		sourceSlug: SLUG_FLASHATTN,
		sourceAnchor: 'introduction',
		sourceTitle: 'FlashAttention: Accelerating Deep Learning with Docker'
	},
	{
		id: 'c-vertex-fa-fwd',
		cardType: 'edge_forward',
		anchorNodeId: 'vertex-ai',
		anchorEdgeId: 'e-vertex-flashattn',
		anchorLabel: 'Forward Edge · Vertex AI → FlashAttention',
		front:
			'How does the Vertex AI Custom Jobs guide move a local FlashAttention Docker container onto managed H100 nodes?',
		backSummary:
			'Push the identical CUDA Docker image to GCP Artifact Registry, stage configs/data in Cloud Storage, and launch a3-megagpu-8g Vertex AI Custom Jobs.',
		backDetails: [
			'Optional reservation affinity pins distributed training jobs onto dedicated GPU reservations.'
		],
		tags: ['vertex-ai', 'gcp', 'flashattention'],
		sourceSlug: SLUG_VERTEX,
		sourceAnchor: 'introduction',
		sourceTitle: 'Scaling ML Training with Vertex AI Custom Jobs'
	},
	{
		id: 'c-flashattn-nbhd',
		cardType: 'neighborhood',
		anchorNodeId: 'flashattn',
		anchorLabel: 'Neighborhood · FlashAttention Shared Kernel',
		front:
			'Which three disparate workloads in this corpus converge directly on tiled FlashAttention kernels?',
		backSummary: 'Exact SRAM attention tiling anchors both LLM serving and distributed training:',
		backDetails: [
			'depends_on <- Qwen3.6-35B (sustaining 32K–131K context windows inside local workstation HBM)',
			'depends_on <- Vertex AI Custom Jobs (containerized multi-GPU sequence training on GCP)',
			'agrees_with <- Engram (freeing global attention capacity for compositional reasoning)'
		],
		tags: ['flashattention', 'neighborhood', 'cuda'],
		sourceSlug: SLUG_VERTEX,
		sourceAnchor: 'introduction',
		sourceTitle: 'Scaling ML Training with Vertex AI Custom Jobs'
	},
	{
		id: 'c-dragen-gatk-prov',
		cardType: 'provenance',
		anchorNodeId: 'parabricks',
		anchorLabel: 'Provenance · DRAGEN-GATK CPU Baseline',
		front:
			'Before moving cohorts onto Parabricks GPU workers, what algorithmic components anchor the DRAGEN-GATK CPU workflow?',
		backSummary:
			'Reference hash-table construction via dragen-os, DragMap read alignment, MarkDuplicatesSpark, CalibrateDragstrModel STR calibration, and HaplotypeCaller --dragen-mode.',
		backDetails: [
			'Establishes the functional CPU variant-calling baseline that Parabricks GPU runs benchmark against.'
		],
		tags: ['dragen-gatk', 'dragmap', 'variant-calling'],
		sourceSlug: SLUG_DRAGEN,
		sourceAnchor: 'running-dragen-gatk-on-sample-data',
		sourceTitle: 'DRAGEN-GATK: High-Performance Variant Calling'
	},
	{
		id: 'c-qwen-atomic',
		cardType: 'atomic',
		anchorNodeId: 'qwen',
		anchorLabel: 'Atomic · Qwen3.6-35B-A3B',
		front:
			'Why can Qwen3.6-35B-A3B-FP8 serve both bulk graph extraction and host Hermes Agent sessions from one workstation GPU?',
		backSummary:
			'Its sparse mixture-of-experts architecture activates only 3B parameters per token while supporting 131K context and prefix caching in ~35 GB FP8 weights.',
		backDetails: [
			'vLLM binds locally on :8010 with xgrammar JSON Schema decoding and qwen3_coder tool parsing.',
			'Avoids splitting VRAM across separate extraction and chat models.'
		],
		tags: ['qwen3.6', 'moe', 'vllm'],
		sourceSlug: SLUG_MNEMOS,
		sourceAnchor: 'single-server-inference-with-qwen36-35b-a3b-and-vllm',
		sourceTitle: 'Building Mnemos: Air-Gapped Literature Intelligence'
	},
	{
		id: 'c-qwen-mnemos-rev',
		cardType: 'edge_reverse',
		anchorNodeId: 'qwen',
		anchorEdgeId: 'e-mnemos-qwen',
		anchorLabel: 'Reverse Edge · Qwen3.6-35B ← Mnemos',
		front:
			'What downstream safety invariant does Mnemos impose on edges emitted by local Qwen3.6-35B-A3B-FP8?',
		backSummary:
			'Runtime _stamp_provenance overwrites model IDs with deterministic content hashes, binds chunk provenance, and quarantines new predicates to proposed.yaml.',
		backDetails: [
			'Guarantees idempotent re-ingestion across the same PDF or Markdown document.',
			'Prevents unreviewed label proliferation inside Memgraph.'
		],
		tags: ['ontology', 'provenance', 'qwen3.6'],
		sourceSlug: SLUG_MNEMOS,
		sourceAnchor: 'controlled-ontology-governance-without-schema-drift',
		sourceTitle: 'Building Mnemos: Air-Gapped Literature Intelligence'
	},
	{
		id: 'c-vertex-parabricks-rev',
		cardType: 'edge_reverse',
		anchorNodeId: 'vertex-ai',
		anchorEdgeId: 'e-parabricks-vertex',
		anchorLabel: 'Reverse Edge · Vertex AI ← Parabricks',
		front:
			'How do Vertex AI Custom Jobs exploit Parabricks 15-minute to 2-hour GPU execution times financially?',
		backSummary:
			'Short single-node GPU bursts align cleanly with preemptible spot VMs and stage completed VCFs immediately back to Cloud Storage per sample.',
		backDetails: [
			'Avoids paying 72-hour attached disk and control-plane overhead per cohort.',
			'Preemption blasts only one sample window instead of days of compute.'
		],
		tags: ['vertex-ai', 'spot-gpu', 'parabricks'],
		sourceSlug: SLUG_PARABRICKS,
		sourceAnchor: 'spot-gpu-economics-and-vertex-ai-orchestration',
		sourceTitle: 'From 72 Hours to 2: GPU Genomics with Parabricks & Vertex AI'
	},
	{
		id: 'c-fsrs6-memgraph-rev',
		cardType: 'edge_reverse',
		anchorNodeId: 'fsrs6',
		anchorEdgeId: 'e-memgraph-fsrs6',
		anchorLabel: 'Reverse Edge · FSRS-6 ← Memgraph',
		front:
			'Why does Mnemos isolate FSRS-6 review schedules in SQLite WAL instead of storing review counters directly on Memgraph edges?',
		backSummary:
			'Graph traversal belongs in Memgraph OpenCypher, whereas row-per-card review histories, FSRS-6 updates, and FTS5 searches fit Anki-style SQLite access patterns.',
		backDetails: [
			'Keeps single-file rsynclike backups trivial without losing graph topology.',
			'Enables zero-latency keyboard review sessions even when Memgraph is busy.'
		],
		tags: ['fsrs-6', 'sqlite', 'adr-0001'],
		sourceSlug: SLUG_MNEMOS,
		sourceAnchor: 'memgraph-plus-sqlite-wal-instead-of-postgres-adr-0001',
		sourceTitle: 'Building Mnemos: Air-Gapped Literature Intelligence'
	}
];

export function getCorpusCardsForSlug(slug: string): MnemosFlashcard[] {
	return MNEMOS_CORPUS_CARDS.filter((card) => card.sourceSlug === slug);
}

export function getCorpusNodesForSlug(slug: string): MnemosGraphNode[] {
	return MNEMOS_CORPUS_NODES.filter((node) => node.sourceSlug === slug);
}
