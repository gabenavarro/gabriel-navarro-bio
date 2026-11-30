/**
 * Build-verified allowlist of published active blog post UUIDs.
 * Kept in sync with `assets/blogs/*.md` (draft: false) via `tests/blog-frontmatter.test.ts`
 * so production engagement routes can reject unknown UUIDs without filesystem scans.
 */
export const KNOWN_POST_IDS: ReadonlySet<string> = new Set([
	'63844571-3f9b-448e-b410-aac83af3f4ee', // 0001-fastp.md
	'f1f23d77-289f-4072-8788-cd7fced1d221', // 0002-fastqcrs.md
	'a10b19fa-8736-485e-b8b7-a0f0bd5ce22d', // 0004-dragmap.md
	'210d3bac-6c2f-414f-bbee-6480db899ae0', // 0009-boltz.md
	'1badff63-f31f-40c3-b508-d1381bcd9f47', // 0012-flashattn.md
	'28b30727-8521-4637-acfc-4c48747e2fe2', // 0013-mambassm.md
	'54eb9b1c-0da3-4903-b126-ef6411072c5c', // 0015-flashattn-docker.md
	'eacbeecc-3062-4bd4-83a7-8671829caaea', // 0016-vertex-ai-gcp.md
	'3d71e896-a306-4877-ac0b-2f37486e3f40', // 0017-batch-ml-size.md
	'e641a543-88bf-4623-a02a-d6216540015f', // 0018-generative-lm.md
	'31fd2528-8fe3-43f7-a863-3f66bfae5bf3', // 0019-engram-deepseek.md
	'de0ddce7-b63b-4c12-a554-bdbafd5eedb5', // 0020-fm-purturb.md
	'69f05224-a229-4c51-8555-22eee53c0d20', // 0021-portello.md
	'c093aed3-559a-4e9e-ac23-a4a81faa2315', // 0022-spike-sparse-sink-anatomy-massive.md
	'e24bdadd-bd73-43a9-8358-f6cf6e75cf15', // 0023-training-free-grpo.md
	'b805efc1-8155-496e-bc7c-d48eb5bff03e' // 0024-dino-vits.md
]);

export function isKnownPostId(postId: string): boolean {
	return KNOWN_POST_IDS.has(postId.trim().toLowerCase());
}
