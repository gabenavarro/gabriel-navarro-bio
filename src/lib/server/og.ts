import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import { Resvg, initWasm } from '@resvg/resvg-wasm';
import satori from 'satori';

export interface OgCardInput {
	eyebrow: string;
	title: string;
	subtitle: string;
	meta: string;
}

interface SatoriVNode {
	type: string;
	props: Record<string, unknown>;
}

const require = createRequire(import.meta.url);

let wasmInitPromise: Promise<void> | null = null;
let fontsPromise: Promise<
	Array<{ name: string; data: Buffer; weight: 400 | 600 | 700; style: 'normal' }>
> | null = null;

async function ensureResvgWasm(): Promise<void> {
	if (!wasmInitPromise) {
		wasmInitPromise = (async () => {
			const wasmPath = require.resolve('@resvg/resvg-wasm/index_bg.wasm');
			const wasmBytes = await fs.readFile(wasmPath);
			await initWasm(wasmBytes);
		})();
	}
	await wasmInitPromise;
}

async function loadOgFonts() {
	if (!fontsPromise) {
		fontsPromise = Promise.all([
			fs.readFile(require.resolve('@fontsource/geist-sans/files/geist-sans-latin-400-normal.woff')),
			fs.readFile(require.resolve('@fontsource/geist-sans/files/geist-sans-latin-700-normal.woff')),
			fs.readFile(require.resolve('@fontsource/geist-mono/files/geist-mono-latin-600-normal.woff')),
			fs.readFile(require.resolve('@fontsource/newsreader/files/newsreader-latin-600-normal.woff'))
		]).then(([sans400, sans700, mono600, newsreader600]) => [
			{ name: 'Geist Sans', data: sans400, weight: 400 as const, style: 'normal' as const },
			{ name: 'Geist Sans', data: sans700, weight: 700 as const, style: 'normal' as const },
			{ name: 'Geist Mono', data: mono600, weight: 600 as const, style: 'normal' as const },
			{ name: 'Newsreader', data: newsreader600, weight: 600 as const, style: 'normal' as const }
		]);
	}
	return fontsPromise;
}

function truncateText(value: string, maxLen: number): string {
	const cleaned = value.trim().replace(/\s+/g, ' ');
	if (cleaned.length <= maxLen) return cleaned;
	return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

function el(
	type: string,
	style: Record<string, string | number>,
	children?: Array<SatoriVNode | string> | SatoriVNode | string
): SatoriVNode {
	return {
		type,
		props: {
			style,
			children
		}
	};
}

/**
 * Render an editorial 1200x630 Warm Obsidian PNG card for Open Graph sharing.
 */
export async function renderOgCardPng(input: OgCardInput): Promise<Uint8Array> {
	await ensureResvgWasm();
	const fonts = await loadOgFonts();

	const eyebrow = truncateText(input.eyebrow.toUpperCase(), 64);
	const title = truncateText(input.title, 96);
	const subtitle = truncateText(input.subtitle, 175);
	const meta = truncateText(input.meta, 72);
	const titleFontSize = title.length > 62 ? 42 : title.length > 36 ? 50 : 58;

	const tree = el(
		'div',
		{
			width: '1200px',
			height: '630px',
			display: 'flex',
			flexDirection: 'column',
			padding: '44px',
			backgroundColor: '#121110',
			color: '#efece7',
			fontFamily: 'Geist Sans'
		},
		[
			el(
				'div',
				{
					display: 'flex',
					flexDirection: 'column',
					justifyContent: 'space-between',
					width: '100%',
					height: '100%',
					padding: '52px 56px',
					backgroundColor: '#1b1917',
					border: '1.5px solid #413c37',
					borderRadius: '16px'
				},
				[
					el(
						'div',
						{
							display: 'flex',
							flexDirection: 'column',
							gap: '22px'
						},
						[
							el(
								'div',
								{
									display: 'flex',
									flexDirection: 'row',
									alignItems: 'center',
									gap: '12px'
								},
								[
									el('div', {
										width: '10px',
										height: '10px',
										borderRadius: '999px',
										backgroundColor: '#ef6f2e'
									}),
									el(
										'div',
										{
											display: 'flex',
											fontFamily: 'Geist Mono',
											fontSize: '18px',
											fontWeight: 600,
											letterSpacing: '2px',
											color: '#ef6f2e'
										},
										eyebrow
									)
								]
							),
							el(
								'div',
								{
									display: 'flex',
									fontFamily: 'Newsreader',
									fontSize: `${titleFontSize}px`,
									fontWeight: 600,
									lineHeight: 1.12,
									letterSpacing: '-1.2px',
									color: '#efece7'
								},
								title
							),
							el(
								'div',
								{
									display: 'flex',
									fontSize: '25px',
									fontWeight: 400,
									lineHeight: 1.45,
									color: '#beb8b0'
								},
								subtitle
							)
						]
					),
					el(
						'div',
						{
							display: 'flex',
							flexDirection: 'row',
							alignItems: 'center',
							justifyContent: 'space-between',
							paddingTop: '24px',
							borderTop: '1px solid #2a2724',
							fontFamily: 'Geist Mono',
							fontSize: '18px',
							fontWeight: 600,
							letterSpacing: '0.8px',
							color: '#9f988e'
						},
						[
							el('div', { display: 'flex' }, meta),
							el(
								'div',
								{
									display: 'flex',
									color: '#efece7'
								},
								'gabriel.navarro.bio'
							)
						]
					)
				]
			)
		]
	);

	const svg = await satori(tree, {
		width: 1200,
		height: 630,
		fonts
	});

	const resvg = new Resvg(svg, {
		fitTo: { mode: 'width', value: 1200 }
	});
	const rendered = resvg.render();
	try {
		return rendered.asPng();
	} finally {
		rendered.free();
		resvg.free();
	}
}
