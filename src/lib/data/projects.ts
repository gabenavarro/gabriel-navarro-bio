export type ProjectCategory = 'ai-systems' | 'comp-bio';
export type ProjectStatus = 'Public' | 'Open-Sourcing Soon';

export interface ProjectRepo {
	id: string;
	name: string;
	tagline: string;
	description: string;
	category: ProjectCategory;
	tech: string[];
	repoUrl?: string;
	status: ProjectStatus;
	highlights: string[];
}

export interface FlagshipPillar {
	title: string;
	eyebrow: string;
	summary: string;
}

export const FLAGSHIP_PROJECT = {
	id: 'mnemos',
	eyebrow: 'FLAGSHIP PROJECT · LOCAL-FIRST AI & KNOWLEDGE SYSTEMS',
	title: 'Mnemos',
	subtitle: 'Local-first personal knowledge graph with edge-aware FSRS-6 spaced repetition.',
	description:
		'Documents, papers, and lectures enter through Hermes Agent on the host, flow through Docling and Parakeet ASR, and are distilled into typed nodes and directed relationships by a local Qwen3.6-35B-A3B model served over vLLM. Every relationship compiles into Memgraph alongside five flashcards per concept in SQLite FTS5—keeping every extraction auditable down to its source chunk and model rationale, with zero cloud APIs.',
	status: 'Open-Sourcing Soon' as ProjectStatus,
	metrics: [
		{ label: 'EXTRACTION ENGINE', value: 'Qwen3.6-35B-A3B', note: 'vLLM FP8 · 131K ctx' },
		{
			label: 'FLASHCARD MODEL',
			value: '5 Card Types',
			note: 'Atomic · Edge · Provenance · Neighborhood'
		},
		{ label: 'STORAGE ENGINE', value: 'Memgraph + SQLite', note: 'Graph + WAL FTS5 Sidecar' },
		{ label: 'CLOUD DEPENDENCY', value: 'Zero APIs', note: '100% Local + Hermes MCP' }
	],
	tech: [
		'SvelteKit 5',
		'Python / FastAPI',
		'Qwen3.6-35B-A3B (vLLM)',
		'Hermes Agent + MCP',
		'Memgraph',
		'SQLite WAL + FTS5',
		'FSRS-6',
		'Docling + Parakeet ASR',
		'Cytoscape.js'
	],
	pillars: [
		{
			eyebrow: '01 · HYBRID ONTOLOGY GOVERNANCE',
			title: 'Proposed Edge Types Without Schema Drift',
			summary:
				'Extraction starts from a closed 6-node, 11-edge seed taxonomy. When local Qwen encounters a genuinely new relationship, it logs a candidate proposal instead of mutating production labels—a nightly Hermes audit surfaced in /audit lets a human promote or merge.'
		},
		{
			eyebrow: '02 · FIVE-TYPE EDGE-AWARE CARDS',
			title: 'Memory Anchored in Graph Topology & Evidence',
			summary:
				'Instead of isolated Q&A trivia, ingestion generates Atomic, Forward Edge, Reverse Edge, Provenance, and composite Neighborhood cards scheduled by FSRS-6—plus a 1-hop subgraph inspector revealing the exact source chunk and rationale behind every link.'
		},
		{
			eyebrow: '03 · HERMES AGENT + MCP ORCHESTRATION',
			title: 'Conversational Ingestion, Search & Rollback',
			summary:
				'Hermes runs on the host backed by the local vLLM endpoint, driving read-only Memgraph Cypher and a custom kg-srs MCP server (low-confidence edges, temporal contradictions, FTS5 kb-search, and pre-job snapshot rollbacks).'
		}
	] satisfies FlagshipPillar[]
} as const;

export const OPEN_SOURCE_PROJECTS: ProjectRepo[] = [
	{
		id: 'buildboard',
		name: 'buildboard',
		tagline: 'Interactive AI planning whiteboard & SQLite decision database',
		description:
			'Structured SvelteKit node-graph workspace combining typed planning nodes, compact SQLite context retrieval, streaming OpenCode subagents, an MCP server, and live SSE synchronization.',
		category: 'ai-systems',
		tech: ['SvelteKit', 'TypeScript', 'SQLite', 'MCP', 'SSE'],
		repoUrl: 'https://github.com/gabenavarro/buildboard',
		status: 'Public',
		highlights: ['Typed node-graph planning canvas', 'MCP + streaming subagent runner']
	},
	{
		id: 'table-talk',
		name: 'table-talk',
		tagline: 'Structured agent collaboration protocol & live NiceGUI dashboard',
		description:
			'Append-only event log and terminal/UI bridge organizing every assistant response into explicit decision requests, background tasks, and dual-register glossary entries with board synchronization.',
		category: 'ai-systems',
		tech: ['Python', 'NiceGUI', 'CLI', 'JSONL', 'SQLite'],
		repoUrl: 'https://github.com/gabenavarro/table-talk',
		status: 'Public',
		highlights: ['Zero-dependency stdlib CLI', 'Live multi-session NiceGUI wall']
	},
	{
		id: 'honeycomb',
		name: 'honeycomb',
		tagline: 'Containerized multi-agent Claude Code hive orchestrator',
		description:
			'Command-and-control FastAPI + WebSocket orchestrator managing isolated Dev Container environments, repository discovery, git worktrees, and token-authenticated local container control.',
		category: 'ai-systems',
		tech: ['FastAPI', 'TypeScript', 'Docker', 'WebSockets'],
		repoUrl: 'https://github.com/gabenavarro/honeycomb',
		status: 'Public',
		highlights: ['Bearer-authenticated local control plane', 'Multi-container git & repo discovery']
	},
	{
		id: 'md2html',
		name: 'md2html',
		tagline: 'Editorial single-file HTML report renderer & agent skill',
		description:
			'Self-contained agent skill compiling technical Markdown reports with Shiki syntax highlighting, KaTeX equations, Mermaid diagrams, and XY charts into light/dark standalone artifacts.',
		category: 'ai-systems',
		tech: ['HTML/CSS', 'Shiki', 'KaTeX', 'Mermaid'],
		repoUrl: 'https://github.com/gabenavarro/md2html',
		status: 'Public',
		highlights: ['Dual light/dark typography', 'Zero-server single-file output']
	},
	{
		id: 'parabrick',
		name: 'parabrick',
		tagline: 'GPU-accelerated NVIDIA Parabricks genomics pipelines',
		description:
			'Reproducible local (WSL2 + Docker) and cloud workflows bringing human 30x WGS alignment, GATK variant calling, and bulk RNA-seq down from day-scale CPU jobs to minutes on NVIDIA GPUs.',
		category: 'comp-bio',
		tech: ['NVIDIA Parabricks', 'Python', 'Docker', 'CUDA', 'GATK'],
		repoUrl: 'https://github.com/gabenavarro/parabrick',
		status: 'Public',
		highlights: ['GIAB variant benchmarking', 'Cloud & local GPU parity']
	},
	{
		id: 'PepContainerLab',
		name: 'PepContainerLab',
		tagline: 'Curated GPU containers for protein & peptide structure design',
		description:
			'Version-controlled Docker environments packaging protein structure prediction (AlphaFold, ESMFold), inverse folding (ProteinMPNN, ProDESIGN), and docking (DiffDock).',
		category: 'comp-bio',
		tech: ['Docker', 'AlphaFold', 'ESMFold', 'ProteinMPNN', 'DiffDock'],
		repoUrl: 'https://github.com/gabenavarro/PepContainerLab',
		status: 'Public',
		highlights: ['Reproducible structural biology stacks', 'Pre-wired GPU runtime layers']
	},
	{
		id: 'SeqContainerLab',
		name: 'SeqContainerLab',
		tagline: 'Standardized Docker pipelines for DNA & RNA-seq workflows',
		description:
			'Containerized sequencing toolchains spanning variant calling (GATK, FreeBayes) and transcript quantification (HISAT2, Salmon) built for portable HPC and cloud execution.',
		category: 'comp-bio',
		tech: ['Docker', 'GATK', 'HISAT2', 'Salmon', 'Bash'],
		repoUrl: 'https://github.com/gabenavarro/SeqContainerLab',
		status: 'Public',
		highlights: ['Pinned bioinformatics versions', 'Composable workflow containers']
	},
	{
		id: 'MLContainerLab',
		name: 'MLContainerLab',
		tagline: 'Modular Docker environments for deep learning experimentation',
		description:
			'Clean CUDA, PyTorch, and scientific ML container templates engineered for rapid local prototyping and seamless lift-and-shift to cloud training clusters.',
		category: 'comp-bio',
		tech: ['Python', 'PyTorch', 'Docker', 'CUDA'],
		repoUrl: 'https://github.com/gabenavarro/MLContainerLab',
		status: 'Public',
		highlights: ['Deterministic dependency pinning', 'Cloud-ready GPU images']
	}
];

/* -------------------------------------------------------------------------- */
/* Interactive Mnemos Explorer Dataset (Curated CompBio & AI Systems Graph)   */
/* -------------------------------------------------------------------------- */

export type MnemosNodeType = 'concept' | 'paper' | 'fact';
export type MnemosCardType =
	'atomic' | 'edge_forward' | 'edge_reverse' | 'provenance' | 'neighborhood';

export interface MnemosGraphNode {
	id: string;
	label: string;
	type: MnemosNodeType;
	domain: string;
	definition: string;
	aliases: string[];
	x: number;
	y: number;
}

export interface MnemosGraphEdge {
	id: string;
	from: string;
	to: string;
	type: string;
	sourceDoc: string;
	sourceChunk: string;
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
}

export const MNEMOS_SAMPLE_NODES: MnemosGraphNode[] = [
	{
		id: 'evo2',
		label: 'Evo2 Genome LM',
		type: 'concept',
		domain: 'genomics',
		definition:
			'StripedHyena-2 genomic foundation model operating at single-nucleotide resolution up to 1M context length across domains of life.',
		aliases: ['Evo 2', 'StripedHyena-2'],
		x: 115,
		y: 88
	},
	{
		id: 'boltz',
		label: 'Boltz-1x',
		type: 'paper',
		domain: 'structural-bio',
		definition:
			'Open-weights biomolecular interaction model predicting 3D complex structures across proteins, ligands, and nucleic acids.',
		aliases: ['Boltz', 'Boltz-1'],
		x: 295,
		y: 78
	},
	{
		id: 'rfdiffusion',
		label: 'RFDiffusion',
		type: 'concept',
		domain: 'protein-design',
		definition:
			'SE(3)-equivariant denoising diffusion generative model for de novo protein backbones, binders, and symmetrical assemblies.',
		aliases: ['RFdiffusion'],
		x: 455,
		y: 102
	},
	{
		id: 'esm3',
		label: 'ESM-3',
		type: 'concept',
		domain: 'protein-lm',
		definition:
			'Multimodal generative protein language model jointly reasoning over sequence, 3D structure tokens, and functional annotations.',
		aliases: ['EvolutionaryScale-3'],
		x: 335,
		y: 192
	},
	{
		id: 'parabricks',
		label: 'Parabricks',
		type: 'concept',
		domain: 'omics-infra',
		definition:
			'GPU-accelerated genomic analysis suite delivering 20x–35x speedups on BWA-MEM, HaplotypeCaller, and DeepVariant with CPU concordance.',
		aliases: ['NVIDIA Parabricks'],
		x: 105,
		y: 245
	},
	{
		id: 'flashattn',
		label: 'FlashAttention',
		type: 'paper',
		domain: 'ml-systems',
		definition:
			'IO-aware exact attention algorithm tiling Q/K/V blocks in GPU SRAM to avoid HBM quadratic intermediate materialization.',
		aliases: ['FA-2', 'FA-3'],
		x: 255,
		y: 295
	},
	{
		id: 'memgraph',
		label: 'Memgraph',
		type: 'concept',
		domain: 'knowledge-graph',
		definition:
			'In-memory C++ OpenCypher property graph engine backing Mnemos entities, weighted evidence edges, and MCP graph audits.',
		aliases: ['Graph Store'],
		x: 455,
		y: 278
	},
	{
		id: 'fsrs6',
		label: 'FSRS-6',
		type: 'fact',
		domain: 'spaced-repetition',
		definition:
			'Memory scheduling model parameterizing stability, difficulty, and retrievability to schedule reviews near optimal forgetting curves.',
		aliases: ['DSR Model'],
		x: 205,
		y: 175
	}
];

export const MNEMOS_SAMPLE_EDGES: MnemosGraphEdge[] = [
	{
		id: 'e-evo2-fa',
		from: 'evo2',
		to: 'flashattn',
		type: 'depends_on',
		sourceDoc: 'evo2-technical-report.pdf',
		sourceChunk: 'chunk_14 · §3.2 Hybrid Long-Context Kernels',
		extractorModel: 'Qwen3.6-35B-A3B-FP8',
		confidence: 0.94,
		rationale:
			'Multi-hybrid attention blocks inside StripedHyena-2 rely on FlashAttention kernels to sustain 1M-bp sequences within GPU HBM budgets.'
	},
	{
		id: 'e-parabricks-evo2',
		from: 'parabricks',
		to: 'evo2',
		type: 'preceded_by',
		sourceDoc: 'genomics-pipeline-notes.md',
		sourceChunk: 'chunk_04 · Variant Calling to Functional Scoring',
		extractorModel: 'Qwen3.6-35B-A3B-FP8',
		confidence: 0.89,
		rationale:
			'Parabricks accelerates upstream read alignment and VCF variant calling before variant haplotypes are scored zero-shot by Evo2.'
	},
	{
		id: 'e-boltz-rfdiff',
		from: 'boltz',
		to: 'rfdiffusion',
		type: 'complements',
		sourceDoc: 'boltz-1x-deep-dive.md',
		sourceChunk: 'chunk_19 · In Silico Antibody Triage',
		extractorModel: 'Qwen3.6-35B-A3B-FP8',
		confidence: 0.96,
		rationale:
			'RFDiffusion samples candidate CDR backbone scaffolds while Boltz-1x filters folded target-binder complexes prior to wet-lab synthesis.'
	},
	{
		id: 'e-esm3-boltz',
		from: 'esm3',
		to: 'boltz',
		type: 'informs',
		sourceDoc: 'protein-fm-survey.pdf',
		sourceChunk: 'chunk_27 · MSA & Representation Tradeoffs',
		extractorModel: 'Qwen3.6-35B-A3B-FP8',
		confidence: 0.87,
		rationale:
			'Multimodal sequence-structure representations complement pairformer structural trunk refinement during antibody affinity screening.'
	},
	{
		id: 'e-esm3-rfdiff',
		from: 'esm3',
		to: 'rfdiffusion',
		type: 'improved_upon',
		sourceDoc: 'protein-fm-survey.pdf',
		sourceChunk: 'chunk_31 · Programmable Generation',
		extractorModel: 'Qwen3.6-35B-A3B-FP8',
		confidence: 0.91,
		rationale:
			'ESM-3 unifies sequence, secondary structure, and function token conditioning in one masked generative transformer rather than structure-only diffusion.'
	},
	{
		id: 'e-esm3-fa',
		from: 'esm3',
		to: 'flashattn',
		type: 'depends_on',
		sourceDoc: 'scaling-protein-lms.pdf',
		sourceChunk: 'chunk_08 · Compute Efficiency',
		extractorModel: 'Qwen3.6-35B-A3B-FP8',
		confidence: 0.93,
		rationale:
			'Scaling multimodal attention stacks cleanly above multi-billion parameter regimes depends on tiled SRAM attention kernels.'
	},
	{
		id: 'e-memgraph-fsrs6',
		from: 'memgraph',
		to: 'fsrs6',
		type: 'drives',
		sourceDoc: 'mnemos-claude-spec.md',
		sourceChunk: 'chunk_03 · Storage Split & Card Generation',
		extractorModel: 'Qwen3.6-35B-A3B-FP8',
		confidence: 0.98,
		rationale:
			'Nodes and verified property edges in Memgraph trigger SQLite FTS5 + FSRS-6 flashcard synthesis across all five card templates.'
	},
	{
		id: 'e-fsrs6-evo2',
		from: 'fsrs6',
		to: 'evo2',
		type: 'schedules_recall_for',
		sourceDoc: 'mnemos-claude-spec.md',
		sourceChunk: 'chunk_09 · Neighborhood Card Review Loop',
		extractorModel: 'Qwen3.6-35B-A3B-FP8',
		confidence: 0.92,
		rationale:
			'Composite neighborhood prompts consolidate paper notes on models like Evo2 so interconnected systems stay above target retrievability.'
	},
	{
		id: 'e-boltz-fa',
		from: 'boltz',
		to: 'flashattn',
		type: 'depends_on',
		sourceDoc: 'boltz-1x-deep-dive.md',
		sourceChunk: 'chunk_06 · Triangle Attention Throughput',
		extractorModel: 'Qwen3.6-35B-A3B-FP8',
		confidence: 0.9,
		rationale:
			'Dense pairwise and attention trunk operations rely on memory-efficient CUDA kernels for long multi-chain complexes.'
	},
	{
		id: 'e-memgraph-esm3',
		from: 'memgraph',
		to: 'esm3',
		type: 'indexes',
		sourceDoc: 'mnemos-ingestion-log.md',
		sourceChunk: 'chunk_12 · Literature Graph Pass',
		extractorModel: 'Qwen3.6-35B-A3B-FP8',
		confidence: 0.95,
		rationale:
			'Ingested computational biology PDFs store protein foundation models as first-class concept nodes with chunk-level provenance links.'
	}
];

export const MNEMOS_SAMPLE_CARDS: MnemosFlashcard[] = [
	{
		id: 'c-evo2-neighborhood',
		cardType: 'neighborhood',
		anchorNodeId: 'evo2',
		anchorLabel: 'Evo2 Genome LM · Neighborhood',
		front:
			'Synthesize Evo2 in one pass: what upstream pipeline feeds it genomic variants, which kernel unlocks 1M-bp context, and how does Mnemos retain it?',
		backSummary: 'Evo2 connects three subsystems in the graph:',
		backDetails: [
			'preceded_by <- Parabricks (fast GPU alignment & variant calling output)',
			'depends_on -> FlashAttention (tiled SRAM kernels keeping long-context memory bounded)',
			'scheduled_by <- FSRS-6 (spaced composite review across computational biology notes)'
		],
		tags: ['genomics', 'neighborhood', 'evo2']
	},
	{
		id: 'c-boltz-rfdiff-forward',
		cardType: 'edge_forward',
		anchorNodeId: 'boltz',
		anchorEdgeId: 'e-boltz-rfdiff',
		anchorLabel: 'Forward Edge · Boltz-1x → RFDiffusion',
		front:
			'How does Boltz-1x relate to RFDiffusion inside a modern in silico antibody screening pipeline?',
		backSummary: 'Boltz-1x complements RFDiffusion as structure triage after backbone generation.',
		backDetails: [
			'RFDiffusion generates diverse de novo CDR backbone candidates around a target epitope.',
			'Boltz-1x predicts the assembled complex & interface confidence so only top binders hit wet-lab validation.'
		],
		tags: ['antibody', 'boltz', 'rfdiffusion']
	},
	{
		id: 'c-boltz-rfdiff-reverse',
		cardType: 'edge_reverse',
		anchorNodeId: 'rfdiffusion',
		anchorEdgeId: 'e-boltz-rfdiff',
		anchorLabel: 'Reverse Edge · RFDiffusion ← Boltz-1x',
		front:
			'Given Boltz-1x structure triage as the downstream validator, what upstream role does RFDiffusion fill?',
		backSummary:
			'RFDiffusion acts as the SE(3) generative backbone synthesizer producing diverse structural hypotheses for Boltz-1x to rank.',
		backDetails: [
			'Decouples structural exploration (diffusion) from complex verification (Boltz-1x).',
			'Reduces wet-lab screening volume while preserving conformational diversity.'
		],
		tags: ['protein-design', 'rfdiffusion']
	},
	{
		id: 'c-flashattn-atomic',
		cardType: 'atomic',
		anchorNodeId: 'flashattn',
		anchorLabel: 'Atomic · FlashAttention',
		front:
			'What hardware bottleneck does FlashAttention eliminate without changing the exact mathematical output of self-attention?',
		backSummary:
			'It eliminates quadratic N x N attention-matrix reads/writes to GPU HBM by tiling Q, K, and V in fast on-chip SRAM with online softmax.',
		backDetails: [
			'Memory drops from O(N^2) to O(N) sequence length.',
			'Supports exact forward & backward passes via stored log-sum-exp normalization statistics.'
		],
		tags: ['ml-systems', 'cuda', 'flashattn']
	},
	{
		id: 'c-evo2-fa-prov',
		cardType: 'provenance',
		anchorNodeId: 'evo2',
		anchorEdgeId: 'e-evo2-fa',
		anchorLabel: 'Provenance · Evo2 → FlashAttention',
		front:
			'Where was the dependency link (Evo2 -> FlashAttention) extracted, and why did the local LLM record it?',
		backSummary:
			'Extracted by Qwen3.6-35B-A3B-FP8 (conf: 0.94) from evo2-technical-report.pdf · chunk_14.',
		backDetails: [
			'Section: §3.2 Hybrid Long-Context Kernels',
			'Rationale: StripedHyena-2 hybrid attention layers use FlashAttention kernels to handle million-token genomic windows within HBM limits.'
		],
		tags: ['provenance', 'evo2', 'qwen']
	},
	{
		id: 'c-memgraph-neighborhood',
		cardType: 'neighborhood',
		anchorNodeId: 'memgraph',
		anchorLabel: 'Memgraph · Neighborhood',
		front:
			'In Mnemos, what downstream workflow does Memgraph drive and which domains does it index?',
		backSummary: 'Memgraph is the source of truth separating topology from SRS scheduling:',
		backDetails: [
			'drives -> FSRS-6 (card compilation writes extracted nodes & edges into SQLite FTS5 + FSRS state)',
			'indexes -> ESM-3 & CompBio concepts (preserving source_doc, chunk_id, confidence, and rationale per edge)'
		],
		tags: ['mnemos', 'memgraph', 'neighborhood']
	},
	{
		id: 'c-fsrs6-atomic',
		cardType: 'atomic',
		anchorNodeId: 'fsrs6',
		anchorLabel: 'Atomic · FSRS-6',
		front:
			'What three state variables govern memory decay and next-review timing in the FSRS-6 spaced-repetition model?',
		backSummary:
			'Stability (S: days until retrievability falls to 90%), Difficulty (D: inherent card complexity on 1–10), and Retrievability (R: instantaneous recall probability).',
		backDetails: [
			'Pressing "Good" when R is lower yields a larger relative stability jump than reviewing too early.',
			'Pressing "Again" increments lapses, resets to Relearning, and scales stability down without resetting difficulty blindly.'
		],
		tags: ['fsrs-6', 'memory']
	},
	{
		id: 'c-parabricks-atomic',
		cardType: 'atomic',
		anchorNodeId: 'parabricks',
		anchorLabel: 'Atomic · Parabricks',
		front:
			'Why do cloud genomics teams run NVIDIA Parabricks instead of pure CPU GATK pipelines for large cohorts?',
		backSummary:
			'Parabricks shrinks 30x human WGS germline turnaround from ~72 CPU hours down to ~2 GPU hours (often 10–15 min on H100s) while keeping variant calls concordant with standard CPU tools.',
		backDetails: [
			'Re-implements BWA-MEM, MarkDuplicates, BQSR, HaplotypeCaller, and DeepVariant on CUDA.',
			'Drops total cloud VM wall-clock cost significantly when paired with spot/preemptible GPU workers.'
		],
		tags: ['genomics', 'gpu', 'parabricks']
	},
	{
		id: 'c-esm3-rfdiff-edge',
		cardType: 'edge_forward',
		anchorNodeId: 'esm3',
		anchorEdgeId: 'e-esm3-rfdiff',
		anchorLabel: 'Forward Edge · ESM-3 → RFDiffusion',
		front:
			'How does ESM-3 extend protein generation beyond structure-only denoising models like RFDiffusion?',
		backSummary:
			'ESM-3 tokenizes sequence, 3D structure coordinates, and function annotations jointly in a single generative transformer.',
		backDetails: [
			'RFDiffusion focuses on 3D backbone coordinates and typically hands off to ProteinMPNN for sequence design.',
			'ESM-3 allows arbitrary partial-mask conditioning across any subset of tracks at once.'
		],
		tags: ['protein-lm', 'esm3', 'rfdiffusion']
	},
	{
		id: 'c-memgraph-fsrs6-prov',
		cardType: 'provenance',
		anchorNodeId: 'memgraph',
		anchorEdgeId: 'e-memgraph-fsrs6',
		anchorLabel: 'Provenance · Memgraph → FSRS-6',
		front:
			'Which spec artifact backs the architectural split between Memgraph and SQLite / FSRS-6 in Mnemos?',
		backSummary:
			'mnemos-claude-spec.md · chunk_03 (conf: 0.98), pairing ADR 0001 SQLite WAL sidecar with Memgraph graph queries.',
		backDetails: [
			'Memgraph owns Cypher traversal, ontology governance, and extraction metadata.',
			'SQLite WAL + FTS5 owns FSRS state, review grades, manual overrides, and instant flashcard search.'
		],
		tags: ['provenance', 'architecture', 'mnemos']
	},
	{
		id: 'c-esm3-atomic',
		cardType: 'atomic',
		anchorNodeId: 'esm3',
		anchorLabel: 'Atomic · ESM-3',
		front:
			'What three discrete modalities does ESM-3 fuse into a single sequence-level language model?',
		backSummary:
			'Sequence amino acids, quantized local 3D structure tokens, and functional keyword/motif annotations.',
		backDetails: [
			'Enables programmable chain-of-thought generation alternating between function prompts, structural constraints, and sequences.'
		],
		tags: ['protein-lm', 'esm3']
	},
	{
		id: 'c-parabricks-evo2-reverse',
		cardType: 'edge_reverse',
		anchorNodeId: 'evo2',
		anchorEdgeId: 'e-parabricks-evo2',
		anchorLabel: 'Reverse Edge · Evo2 ← Parabricks',
		front:
			'In an end-to-end variant interpretation stack, why does Evo2 sit downstream of NVIDIA Parabricks?',
		backSummary:
			'Parabricks transforms raw FASTQ sequencing reads into clean phased VCF variant calls, supplying the exact sequence edits that Evo2 scores for functional impact.',
		backDetails: [
			'Separates high-throughput primary/secondary read processing from foundation-model variant effect prediction.'
		],
		tags: ['genomics', 'evo2', 'parabricks']
	}
];
