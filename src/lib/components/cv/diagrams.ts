/**
 * Per-experience SVG diagrams used as the background of the CV date column.
 *
 * Conventions followed by every diagram:
 * - viewBox="0 0 200 200" and no fixed width/height (CSS sizes them).
 * - Strokes/fills use currentColor so a single CSS color rule themes every diagram uniformly.
 * - stroke-width="1.5" reads well at both small and scaled sizes.
 * - A non-empty <title> and <desc> are included for screen readers.
 */

export function genomeLmBg(): string {
	return (
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" ' +
		'stroke="currentColor" fill="none" stroke-width="1.5">' +
		'<title>Genome language model training</title>' +
		'<desc>Four stacked transformer blocks on the left feed four GPU ' +
		'nodes on the right via gradient-sync arrows, with a 2B parameter ' +
		'callout.</desc>' +
		'<rect x="20" y="40" width="60" height="18" rx="2" />' +
		'<rect x="20" y="64" width="60" height="18" rx="2" />' +
		'<rect x="20" y="88" width="60" height="18" rx="2" />' +
		'<rect x="20" y="112" width="60" height="18" rx="2" />' +
		'<circle cx="35" cy="49" r="1.5" fill="currentColor" />' +
		'<circle cx="50" cy="49" r="1.5" fill="currentColor" />' +
		'<circle cx="65" cy="49" r="1.5" fill="currentColor" />' +
		'<circle cx="35" cy="121" r="1.5" fill="currentColor" />' +
		'<circle cx="50" cy="121" r="1.5" fill="currentColor" />' +
		'<circle cx="65" cy="121" r="1.5" fill="currentColor" />' +
		'<circle cx="160" cy="55" r="9" />' +
		'<circle cx="160" cy="85" r="9" />' +
		'<circle cx="160" cy="115" r="9" />' +
		'<circle cx="160" cy="145" r="9" />' +
		'<line x1="80" y1="50" x2="148" y2="55" />' +
		'<line x1="80" y1="120" x2="148" y2="145" />' +
		'<line x1="160" y1="64" x2="160" y2="76" />' +
		'<line x1="160" y1="94" x2="160" y2="106" />' +
		'<line x1="160" y1="124" x2="160" y2="136" />' +
		'<text x="100" y="175" text-anchor="middle" ' +
		'font-family="monospace" font-size="14" font-weight="700" ' +
		'fill="currentColor" stroke="none">2B</text>' +
		'</svg>'
	);
}

export function multiomicsBg(): string {
	return (
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" ' +
		'stroke="currentColor" fill="none" stroke-width="1.5">' +
		'<title>Multi-omics integration</title>' +
		'<desc>Three horizontal lanes representing genomics, proteomics, ' +
		'and metabolomics converge into a single candidate gene node on ' +
		'the right.</desc>' +
		'<rect x="15" y="55" width="80" height="14" rx="2" />' +
		'<rect x="15" y="93" width="80" height="14" rx="2" />' +
		'<rect x="15" y="131" width="80" height="14" rx="2" />' +
		'<circle cx="30" cy="62" r="1.8" fill="currentColor" />' +
		'<circle cx="55" cy="62" r="1.8" fill="currentColor" />' +
		'<circle cx="80" cy="62" r="1.8" fill="currentColor" />' +
		'<circle cx="30" cy="100" r="1.8" fill="currentColor" />' +
		'<circle cx="55" cy="100" r="1.8" fill="currentColor" />' +
		'<circle cx="80" cy="100" r="1.8" fill="currentColor" />' +
		'<circle cx="30" cy="138" r="1.8" fill="currentColor" />' +
		'<circle cx="55" cy="138" r="1.8" fill="currentColor" />' +
		'<circle cx="80" cy="138" r="1.8" fill="currentColor" />' +
		'<line x1="95" y1="62" x2="150" y2="100" />' +
		'<line x1="95" y1="100" x2="150" y2="100" />' +
		'<line x1="95" y1="138" x2="150" y2="100" />' +
		'<polygon points="170,100 162,86 146,86 138,100 146,114 162,114" />' +
		'<circle cx="154" cy="100" r="3" fill="currentColor" />' +
		'<text x="8" y="65" font-family="monospace" font-size="8" ' +
		'fill="currentColor" stroke="none">G</text>' +
		'<text x="8" y="103" font-family="monospace" font-size="8" ' +
		'fill="currentColor" stroke="none">P</text>' +
		'<text x="8" y="141" font-family="monospace" font-size="8" ' +
		'fill="currentColor" stroke="none">M</text>' +
		'</svg>'
	);
}

export function lcmsBg(): string {
	return (
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" ' +
		'stroke="currentColor" fill="none" stroke-width="1.5">' +
		'<title>LC-MS spectral matching</title>' +
		'<desc>Chromatogram peaks at the top feed a small convolutional ' +
		'neural network box, producing a spectral match score shown as ' +
		'peaks at the bottom.</desc>' +
		'<line x1="15" y1="55" x2="185" y2="55" stroke-dasharray="2 2" />' +
		'<path d="M15 55 L35 55 L42 30 L48 55 L70 55 L80 18 L88 55 ' +
		'L120 55 L128 38 L135 55 L160 55 L168 25 L175 55 L185 55" />' +
		'<rect x="60" y="85" width="80" height="32" rx="3" />' +
		'<rect x="72" y="93" width="14" height="16" />' +
		'<rect x="93" y="93" width="14" height="16" />' +
		'<rect x="114" y="93" width="14" height="16" />' +
		'<text x="100" y="135" text-anchor="middle" ' +
		'font-family="monospace" font-size="7" fill="currentColor" ' +
		'stroke="none">CNN</text>' +
		'<line x1="15" y1="170" x2="185" y2="170" />' +
		'<line x1="40" y1="170" x2="40" y2="148" />' +
		'<line x1="65" y1="170" x2="65" y2="155" />' +
		'<line x1="90" y1="170" x2="90" y2="142" />' +
		'<line x1="115" y1="170" x2="115" y2="158" />' +
		'<line x1="140" y1="170" x2="140" y2="150" />' +
		'<line x1="165" y1="170" x2="165" y2="160" />' +
		'</svg>'
	);
}

export function foragerBg(): string {
	return (
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" ' +
		'stroke="currentColor" fill="none" stroke-width="1.5">' +
		'<title>Forager bioactive discovery funnel</title>' +
		'<desc>A funnel narrows from twenty thousand candidate compounds ' +
		'down to fifty bioactives, with a one hundred times throughput ' +
		'callout.</desc>' +
		'<polygon points="25,40 175,40 130,120 70,120" />' +
		'<circle cx="50" cy="55" r="1.5" fill="currentColor" />' +
		'<circle cx="70" cy="58" r="1.5" fill="currentColor" />' +
		'<circle cx="90" cy="52" r="1.5" fill="currentColor" />' +
		'<circle cx="110" cy="60" r="1.5" fill="currentColor" />' +
		'<circle cx="130" cy="55" r="1.5" fill="currentColor" />' +
		'<circle cx="150" cy="58" r="1.5" fill="currentColor" />' +
		'<circle cx="60" cy="70" r="1.5" fill="currentColor" />' +
		'<circle cx="100" cy="72" r="1.5" fill="currentColor" />' +
		'<circle cx="140" cy="70" r="1.5" fill="currentColor" />' +
		'<line x1="100" y1="120" x2="100" y2="150" />' +
		'<circle cx="92" cy="160" r="3" />' +
		'<circle cx="100" cy="165" r="3" />' +
		'<circle cx="108" cy="160" r="3" />' +
		'<text x="170" y="80" text-anchor="middle" ' +
		'font-family="monospace" font-size="14" font-weight="700" ' +
		'fill="currentColor" stroke="none">100x</text>' +
		'<line x1="155" y1="85" x2="135" y2="100" />' +
		'</svg>'
	);
}

export function qcBg(): string {
	return (
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" ' +
		'stroke="currentColor" fill="none" stroke-width="1.5">' +
		'<title>Real-time QC gate</title>' +
		'<desc>Three factory floor nodes on the left feed a machine ' +
		'learning decision gate on the right, with a ninety percent QC ' +
		'throughput callout.</desc>' +
		'<rect x="20" y="50" width="28" height="22" />' +
		'<line x1="32" y1="50" x2="32" y2="42" />' +
		'<rect x="20" y="92" width="28" height="22" />' +
		'<line x1="32" y1="92" x2="32" y2="84" />' +
		'<rect x="20" y="134" width="28" height="22" />' +
		'<line x1="32" y1="134" x2="32" y2="126" />' +
		'<line x1="48" y1="61" x2="120" y2="100" />' +
		'<line x1="48" y1="103" x2="120" y2="100" />' +
		'<line x1="48" y1="145" x2="120" y2="100" />' +
		'<polygon points="140,100 120,80 100,100 120,120" />' +
		'<line x1="140" y1="100" x2="170" y2="85" />' +
		'<line x1="140" y1="100" x2="170" y2="115" />' +
		'<circle cx="175" cy="83" r="3" fill="currentColor" />' +
		'<circle cx="175" cy="117" r="3" />' +
		'<text x="100" y="175" text-anchor="middle" ' +
		'font-family="monospace" font-size="14" font-weight="700" ' +
		'fill="currentColor" stroke="none">90%</text>' +
		'</svg>'
	);
}

export const COMPANY_DIAGRAMS: Record<string, () => string> = {
	Triplebar: genomeLmBg,
	Amyris: multiomicsBg,
	'Hexagon Bio': lcmsBg,
	Brightseed: foragerBg,
	'Mondelez International': qcBg
};

/**
 * Return the SVG diagram for a company, or null if unknown.
 */
export function diagramFor(company: string): string | null {
	const fn = COMPANY_DIAGRAMS[company];
	return fn ? fn() : null;
}
