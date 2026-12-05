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
	eyebrow: 'FLAGSHIP SYSTEM · AIR-GAPPED R&D LITERATURE INTELLIGENCE',
	title: 'Mnemos',
	subtitle: 'Air-gapped, auditable scientific literature intelligence for proprietary biotech R&D.',
	description:
		'Designed for biotech teams analyzing confidential target dossiers, assay protocols, and internal PDFs without cloud egress. Papers, decks, and recorded talks enter via Hermes Agent, parse locally through Docling and Parakeet ASR, and compile into typed entities and directed mechanistic claims via Qwen3.6-35B-A3B over local vLLM. Every claim writes to Memgraph with chunk-level source provenance and model rationale, backed by SQLite FTS5 search and five-type FSRS-6 spaced repetition.',
	status: 'Open-Sourcing Soon' as ProjectStatus,
	metrics: [
		{
			label: 'LOCAL INFERENCE',
			value: 'Qwen3.6-35B-A3B',
			note: 'vLLM FP8 · 131K ctx · Zero Egress'
		},
		{
			label: 'RECALL SYSTEM',
			value: '5 Card Types',
			note: 'Atomic · Edge · Provenance · Neighborhood'
		},
		{ label: 'GRAPH & SEARCH', value: 'Memgraph + SQLite', note: 'OpenCypher + WAL FTS5 Sidecar' },
		{ label: 'DATA BOUNDARY', value: 'Air-Gapped', note: '100% Local · Hermes MCP' }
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
			eyebrow: '01 · CONTROLLED ONTOLOGY GOVERNANCE',
			title: 'Candidate Edge Proposals Without Schema Drift',
			summary:
				'Extraction is constrained to a closed 6-node, 11-edge seed taxonomy. When local Qwen encounters a genuinely new biological or mechanistic relationship, it logs a candidate proposal instead of mutating live graph labels. A nightly Hermes audit surfaces proposals in /audit for human promotion or merge.'
		},
		{
			eyebrow: '02 · PROVENANCE-BACKED RECALL DECKS',
			title: 'Every Claim Tied to Source Chunk & Subgraph',
			summary:
				'Ingestion compiles Atomic, Forward Edge, Reverse Edge, Provenance, and composite Neighborhood cards scheduled by FSRS-6. A 1-hop subgraph inspector exposes the exact source document, chunk ID, confidence score, and extractor rationale behind every edge.'
		},
		{
			eyebrow: '03 · HERMES AGENT + MCP ORCHESTRATION',
			title: 'Local Audits, Contradiction Checks & Rollbacks',
			summary:
				'Hermes runs on the host against the local vLLM server, calling read-only Memgraph Cypher and a custom kg-srs MCP server for low-confidence edge flags, temporal contradiction checks across papers, FTS5 lookups, and pre-job snapshot rollbacks.'
		}
	] satisfies FlagshipPillar[]
} as const;

export const OPEN_SOURCE_PROJECTS: ProjectRepo[] = [
	{
		id: 'parabrick',
		name: 'parabrick',
		tagline: 'GPU-accelerated NVIDIA Parabricks genomics pipelines',
		description:
			'Reproducible local (WSL2 + Docker) and cloud pipelines running 30x human WGS alignment, GATK variant calling, and bulk RNA-seq on NVIDIA GPUs in minutes instead of day-scale CPU jobs.',
		category: 'comp-bio',
		tech: ['NVIDIA Parabricks', 'Python', 'Docker', 'CUDA', 'GATK'],
		repoUrl: 'https://github.com/gabenavarro/parabrick',
		status: 'Public',
		highlights: ['GIAB variant benchmarking', 'Local & cloud GPU parity']
	},
	{
		id: 'PepContainerLab',
		name: 'PepContainerLab',
		tagline: 'Curated GPU containers for protein and peptide design',
		description:
			'Pinned Docker environments packaging protein structure prediction (AlphaFold, ESMFold), inverse folding (ProteinMPNN, ProDESIGN), and docking (DiffDock).',
		category: 'comp-bio',
		tech: ['Docker', 'AlphaFold', 'ESMFold', 'ProteinMPNN', 'DiffDock'],
		repoUrl: 'https://github.com/gabenavarro/PepContainerLab',
		status: 'Public',
		highlights: ['Reproducible structural biology stacks', 'Pre-wired GPU runtime layers']
	},
	{
		id: 'SeqContainerLab',
		name: 'SeqContainerLab',
		tagline: 'Pinned Docker pipelines for DNA and RNA-seq analysis',
		description:
			'Containerized sequencing workflows spanning variant calling (GATK, FreeBayes) and transcript quantification (HISAT2, Salmon) for portable HPC and cloud runs.',
		category: 'comp-bio',
		tech: ['Docker', 'GATK', 'HISAT2', 'Salmon', 'Bash'],
		repoUrl: 'https://github.com/gabenavarro/SeqContainerLab',
		status: 'Public',
		highlights: ['Pinned bioinformatics toolchains', 'Composable workflow containers']
	},
	{
		id: 'MLContainerLab',
		name: 'MLContainerLab',
		tagline: 'Modular Docker environments for PyTorch training',
		description:
			'Deterministic CUDA, PyTorch, and scientific ML container templates built for local prototyping and direct deployment to multi-GPU cloud clusters.',
		category: 'comp-bio',
		tech: ['Python', 'PyTorch', 'Docker', 'CUDA'],
		repoUrl: 'https://github.com/gabenavarro/MLContainerLab',
		status: 'Public',
		highlights: ['Deterministic dependency pinning', 'Cluster-ready GPU images']
	},
	{
		id: 'buildboard',
		name: 'buildboard',
		tagline: 'Interactive AI planning canvas and SQLite decision store',
		description:
			'SvelteKit node-graph workspace pairing typed planning nodes and compact SQLite context retrieval with streaming OpenCode subagents, an MCP server, and live SSE state sync.',
		category: 'ai-systems',
		tech: ['SvelteKit', 'TypeScript', 'SQLite', 'MCP', 'SSE'],
		repoUrl: 'https://github.com/gabenavarro/buildboard',
		status: 'Public',
		highlights: ['Typed node-graph planning canvas', 'MCP + streaming subagent runner']
	},
	{
		id: 'table-talk',
		name: 'table-talk',
		tagline: 'Structured agent event log and live NiceGUI wall',
		description:
			'Append-only JSONL log and CLI/UI bridge separating assistant output into explicit decision prompts, background task states, and dual-register glossary entries synced to the board.',
		category: 'ai-systems',
		tech: ['Python', 'NiceGUI', 'CLI', 'JSONL', 'SQLite'],
		repoUrl: 'https://github.com/gabenavarro/table-talk',
		status: 'Public',
		highlights: ['Zero-dependency Python stdlib CLI', 'Live multi-session NiceGUI board']
	},
	{
		id: 'honeycomb',
		name: 'honeycomb',
		tagline: 'Containerized multi-agent Claude Code orchestrator',
		description:
			'FastAPI and WebSocket control plane managing isolated Dev Containers, local git worktree discovery, and bearer-authenticated agent sessions.',
		category: 'ai-systems',
		tech: ['FastAPI', 'TypeScript', 'Docker', 'WebSockets'],
		repoUrl: 'https://github.com/gabenavarro/honeycomb',
		status: 'Public',
		highlights: ['Bearer-authenticated control plane', 'Multi-container git worktree routing']
	},
	{
		id: 'md2html',
		name: 'md2html',
		tagline: 'Standalone HTML technical report compiler and agent skill',
		description:
			'Self-contained rendering skill compiling Markdown engineering reports with Shiki code blocks, KaTeX math, Mermaid diagrams, and XY charts into single-file light/dark HTML artifacts.',
		category: 'ai-systems',
		tech: ['HTML/CSS', 'Shiki', 'KaTeX', 'Mermaid'],
		repoUrl: 'https://github.com/gabenavarro/md2html',
		status: 'Public',
		highlights: ['Dual light/dark typography', 'Zero-server single-file output']
	}
];

/* -------------------------------------------------------------------------- */
/* Interactive Mnemos Explorer Dataset (Real Qwen3.6 Corpus Extraction)       */
/* -------------------------------------------------------------------------- */

export {
	MNEMOS_CORPUS_CARDS as MNEMOS_SAMPLE_CARDS,
	MNEMOS_CORPUS_EDGES as MNEMOS_SAMPLE_EDGES,
	MNEMOS_CORPUS_NODES as MNEMOS_SAMPLE_NODES,
	MNEMOS_CORPUS_TELEMETRY,
	getCorpusCardsForSlug,
	getCorpusNodesForSlug,
	type MnemosCardType,
	type MnemosCorpusTelemetry,
	type MnemosFlashcard,
	type MnemosGraphEdge,
	type MnemosGraphNode,
	type MnemosNodeType
} from '#lib/data/mnemos-corpus.js';
