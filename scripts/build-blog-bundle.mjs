import fs from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'vite';

const OUT_PATH = path.resolve(process.cwd(), 'build/server/blog-bundle.json');

async function main() {
	const server = await createServer({
		server: { middlewareMode: true },
		appType: 'custom',
		logLevel: 'error'
	});

	try {
		const mod = await server.ssrLoadModule('/src/lib/server/blogs.ts');
		const posts = await mod.loadAllPostsFromDisk();
		await fs.mkdir(path.dirname(OUT_PATH), { recursive: true });
		await fs.writeFile(OUT_PATH, JSON.stringify({ version: 1, posts }), 'utf-8');
		const published = posts.filter((p) => !p.disabled).length;
		const drafts = posts.length - published;
		console.log(
			`Wrote server-only blog bundle: ${OUT_PATH} (${published} published, ${drafts} drafts)`
		);
	} finally {
		await server.close();
	}
}

main().catch((err) => {
	console.error('Failed to build blog bundle:', err);
	process.exit(1);
});
