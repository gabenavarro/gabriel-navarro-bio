/**
 * Build-verified allowlist and canonical slug mapping for published blog posts.
 * Kept in sync with `assets/blogs/*.md` (draft: false) via `tests/blog-frontmatter.test.ts`
 * so runtime routes and 301 legacy UUID redirects require zero filesystem scans.
 */
export const POST_ID_TO_SLUG: Readonly<Record<string, string>> = {
	'63844571-3f9b-448e-b410-aac83af3f4ee': 'speeding-up-fastq-preprocessing-with-fastp', // 0001-fastp.md
	'f1f23d77-289f-4072-8788-cd7fced1d221': 'fastqc-rs-quality-control-for-omics-data', // 0002-fastqcrs.md
	'a10b19fa-8736-485e-b8b7-a0f0bd5ce22d': 'dragen-gatk-high-performance-variant-calling', // 0004-dragmap.md
	'210d3bac-6c2f-414f-bbee-6480db899ae0':
		'boltz-1x-a-comprehensive-guide-to-next-generation-protein-structure-prediction-using-boltzmann-inspired-deep-learning', // 0009-boltz.md
	'1badff63-f31f-40c3-b508-d1381bcd9f47': 'flashattention-accelerating-deep-learning-with-docker', // 0012-flashattn.md
	'28b30727-8521-4637-acfc-4c48747e2fe2': 'forecasting-bitcoin-with-mamba-state-space-models', // 0013-mambassm.md
	'54eb9b1c-0da3-4903-b126-ef6411072c5c': 'reproducibility-in-ml-with-docker', // 0015-flashattn-docker.md
	'eacbeecc-3062-4bd4-83a7-8671829caaea':
		'scaling-your-ml-training-with-vertex-ai-custom-jobs-on-gcp', // 0016-vertex-ai-gcp.md
	'3d71e896-a306-4877-ac0b-2f37486e3f40':
		'small-batch-training-for-language-models-why-simple-sgd-works', // 0017-batch-ml-size.md
	'e641a543-88bf-4623-a02a-d6216540015f':
		'breaking-free-from-context-limits-recursive-language-models-explained', // 0018-generative-lm.md
	'31fd2528-8fe3-43f7-a863-3f66bfae5bf3':
		'understanding-engram-a-new-memory-primitive-for-large-language-models', // 0019-engram-deepseek.md
	'de0ddce7-b63b-4c12-a554-bdbafd5eedb5':
		'foundation-models-improve-perturbation-response-prediction', // 0020-fm-purturb.md
	'69f05224-a229-4c51-8555-22eee53c0d20':
		'portello-making-global-assembly-more-effective-for-rare-disease-whole-genome-sequencing', // 0021-portello.md
	'c093aed3-559a-4e9e-ac23-a4a81faa2315':
		'the-spike-the-sparse-and-the-sink-anatomy-of-massive-activations-and-attention-sinks', // 0022-spike-sparse-sink-anatomy-massive.md
	'e24bdadd-bd73-43a9-8358-f6cf6e75cf15':
		'training-free-grpo-doing-rl-on-the-prompt-not-the-weights', // 0023-training-free-grpo.md
	'b805efc1-8155-496e-bc7c-d48eb5bff03e':
		'dino-vits-a-self-supervised-sidecar-for-noise-robust-zero-shot-voice-cloning', // 0024-dino-vits.md
	'51a575d8-33ae-4afa-a846-b65685748584':
		'building-mnemos-air-gapped-literature-intelligence-on-local-qwen3-6-memgraph-and-fsrs-6', // 0025-building-mnemos.md
	'30b01ac8-ee72-47f9-a115-702dd04edd31':
		'from-72-hours-to-2-production-gpu-genomics-with-nvidia-parabricks-and-vertex-ai', // 0026-parabricks-gpu-genomics.md
	'dfaf7eb0-870f-4a57-a4b8-9dad5fdefd04':
		'training-a-2b-fungal-genome-lm-and-closing-the-wet-lab-antibody-loop' // 0027-fungal-genome-lm-antibody-triage.md
};

export const KNOWN_POST_IDS: ReadonlySet<string> = new Set(Object.keys(POST_ID_TO_SLUG));

export function isKnownPostId(postId: string): boolean {
	return KNOWN_POST_IDS.has(postId.trim().toLowerCase());
}

export function getCanonicalSlugForPostId(postId: string): string | undefined {
	return POST_ID_TO_SLUG[postId.trim().toLowerCase()];
}
