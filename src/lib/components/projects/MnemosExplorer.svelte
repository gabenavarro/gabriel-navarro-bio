<script lang="ts">
	import {
		MNEMOS_CORPUS_CARDS,
		MNEMOS_CORPUS_EDGES,
		MNEMOS_CORPUS_NODES,
		MNEMOS_CORPUS_TELEMETRY,
		type MnemosCardType,
		type MnemosGraphEdge,
		type MnemosGraphNode
	} from '#lib/data/mnemos-corpus.js';
	import {
		computeRetrievability,
		createInitialFsrsState,
		formatInterval,
		generateForgettingCurve,
		scheduleFsrsCard,
		type FsrsCardState,
		type FsrsGrade
	} from '#lib/fsrs.js';

	type CardTypeFilter = 'all' | MnemosCardType;
	type InspectorMode = 'node' | 'edge';

	const CARD_TYPE_META: Array<{ key: CardTypeFilter; label: string }> = [
		{ key: 'all', label: 'All Types' },
		{ key: 'atomic', label: 'Atomic' },
		{ key: 'edge_forward', label: 'Forward Edge' },
		{ key: 'edge_reverse', label: 'Reverse Edge' },
		{ key: 'provenance', label: 'Provenance' },
		{ key: 'neighborhood', label: 'Neighborhood' }
	];

	const CARD_BADGE_LABELS: Record<MnemosCardType, string> = {
		atomic: 'ATOMIC',
		edge_forward: 'EDGE FORWARD',
		edge_reverse: 'EDGE REVERSE',
		provenance: 'PROVENANCE',
		neighborhood: 'NEIGHBORHOOD'
	};

	const STATE_LABELS: Record<0 | 1 | 2 | 3, string> = {
		0: 'New',
		1: 'Learning',
		2: 'Review',
		3: 'Relearning'
	};

	const GRADE_OPTIONS: Array<{ grade: FsrsGrade; key: string; label: string }> = [
		{ grade: 1, key: '1', label: 'Again' },
		{ grade: 2, key: '2', label: 'Hard' },
		{ grade: 3, key: '3', label: 'Good' },
		{ grade: 4, key: '4', label: 'Easy' }
	];

	const CURVE_LEFT = 28;
	const CURVE_RIGHT = 344;
	const CURVE_TOP = 12;
	const CURVE_BOTTOM = 72;
	const CURVE_W = CURVE_RIGHT - CURVE_LEFT;
	const CURVE_H = CURVE_BOTTOM - CURVE_TOP;

	function buildInitialStates(): Record<string, FsrsCardState> {
		const map: Record<string, FsrsCardState> = {};
		for (const card of MNEMOS_CORPUS_CARDS) {
			map[card.id] = createInitialFsrsState();
		}
		return map;
	}

	let explorerEl: HTMLDivElement | undefined = $state();
	let inspectorMode: InspectorMode = $state('edge');
	let selectedNodeId: string | null = $state('mnemos');
	let selectedEdgeId: string | null = $state('e-mnemos-qwen');
	let filterByGraphSelection = $state(false);
	let cardTypeFilter: CardTypeFilter = $state('all');
	let searchQuery = $state('');
	let activeCardIndex = $state(0);
	let revealed = $state(false);
	let reviewsCompleted = $state(0);
	let fsrsStates: Record<string, FsrsCardState> = $state(buildInitialStates());

	const nodeLookup = $derived.by(() => {
		const out: Record<string, MnemosGraphNode> = {};
		for (const node of MNEMOS_CORPUS_NODES) out[node.id] = node;
		return out;
	});

	const edgeLookup = $derived.by(() => {
		const out: Record<string, MnemosGraphEdge> = {};
		for (const edge of MNEMOS_CORPUS_EDGES) out[edge.id] = edge;
		return out;
	});

	const selectedNode = $derived(selectedNodeId ? (nodeLookup[selectedNodeId] ?? null) : null);
	const selectedEdge = $derived(selectedEdgeId ? (edgeLookup[selectedEdgeId] ?? null) : null);

	const selectedNodeEdges = $derived.by(() => {
		if (!selectedNodeId) return [];
		return MNEMOS_CORPUS_EDGES.filter((e) => e.from === selectedNodeId || e.to === selectedNodeId);
	});

	const filteredCards = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		return MNEMOS_CORPUS_CARDS.filter((card) => {
			if (cardTypeFilter !== 'all' && card.cardType !== cardTypeFilter) return false;
			if (filterByGraphSelection && selectedNodeId) {
				const anchoredEdge = card.anchorEdgeId ? edgeLookup[card.anchorEdgeId] : null;
				const touchesNode =
					card.anchorNodeId === selectedNodeId ||
					Boolean(
						anchoredEdge &&
						(anchoredEdge.from === selectedNodeId || anchoredEdge.to === selectedNodeId)
					);
				if (!touchesNode) return false;
			}
			if (q) {
				const haystack = [
					card.front,
					card.backSummary,
					card.backDetails.join(' '),
					card.anchorLabel,
					card.tags.join(' ')
				]
					.join(' ')
					.toLowerCase();
				if (!haystack.includes(q)) return false;
			}
			return true;
		});
	});

	const clampedIndex = $derived(
		filteredCards.length === 0 ? 0 : Math.min(activeCardIndex, filteredCards.length - 1)
	);
	const currentCard = $derived(filteredCards[clampedIndex] ?? null);
	const currentState = $derived(
		currentCard
			? (fsrsStates[currentCard.id] ?? createInitialFsrsState())
			: createInitialFsrsState()
	);

	const predictedIntervals = $derived.by(() => {
		const map: Record<FsrsGrade, string> = {
			1: formatInterval(scheduleFsrsCard(currentState, 1).intervalDays),
			2: formatInterval(scheduleFsrsCard(currentState, 2).intervalDays),
			3: formatInterval(scheduleFsrsCard(currentState, 3).intervalDays),
			4: formatInterval(scheduleFsrsCard(currentState, 4).intervalDays)
		};
		return map;
	});

	const curveVisual = $derived.by(() => {
		const isPreview = currentState.stability <= 0;
		const previewGood = isPreview ? scheduleFsrsCard(currentState, 3) : null;
		const activeStability = isPreview ? (previewGood?.stability ?? 2.3) : currentState.stability;
		const dueDay = isPreview
			? Math.max(0.5, Math.min(14, activeStability))
			: Math.max(0.05, currentState.intervalDays);
		const horizon = Math.max(14, Math.ceil(Math.max(activeStability * 2.2, dueDay * 1.25)));
		const samples = generateForgettingCurve(activeStability, horizon, 32);

		const points = samples
			.map((pt) => {
				const x = CURVE_LEFT + (pt.day / horizon) * CURVE_W;
				const y = CURVE_TOP + (1 - pt.retrievability) * CURVE_H;
				return `${x.toFixed(1)},${y.toFixed(1)}`;
			})
			.join(' ');

		const clampedDue = Math.min(horizon, dueDay);
		const dotX = CURVE_LEFT + (clampedDue / horizon) * CURVE_W;
		const dotR = computeRetrievability(clampedDue, activeStability);
		const dotY = CURVE_TOP + (1 - dotR) * CURVE_H;
		const thresholdY = CURVE_TOP + (1 - 0.9) * CURVE_H;

		return {
			isPreview,
			activeStability,
			horizon,
			dueDay: clampedDue,
			dueRetPct: Math.round(dotR * 100),
			points,
			dotX,
			dotY,
			thresholdY
		};
	});

	function syncGraphHighlightFromCard(card: typeof currentCard) {
		if (!card) return;
		selectedNodeId = card.anchorNodeId;
		if (card.anchorEdgeId && edgeLookup[card.anchorEdgeId]) {
			selectedEdgeId = card.anchorEdgeId;
			inspectorMode = 'edge';
		} else {
			selectedEdgeId = null;
			inspectorMode = 'node';
		}
	}

	function selectNode(nodeId: string) {
		selectedNodeId = nodeId;
		selectedEdgeId = null;
		inspectorMode = 'node';
		filterByGraphSelection = true;
		activeCardIndex = 0;
		revealed = false;
	}

	function selectEdge(edge: MnemosGraphEdge) {
		selectedEdgeId = edge.id;
		selectedNodeId = edge.from;
		inspectorMode = 'edge';
		const idx = filteredCards.findIndex((c) => c.anchorEdgeId === edge.id);
		if (idx !== -1) {
			activeCardIndex = idx;
			revealed = false;
		}
	}

	function clearGraphFilter() {
		filterByGraphSelection = false;
		activeCardIndex = 0;
		revealed = false;
	}

	function isEdgeHighlighted(edge: MnemosGraphEdge): boolean {
		if (inspectorMode === 'edge' && selectedEdgeId === edge.id) return true;
		if (inspectorMode === 'node' && selectedNodeId) {
			return edge.from === selectedNodeId || edge.to === selectedNodeId;
		}
		return false;
	}

	function isNodeConnected(nodeId: string): boolean {
		if (selectedNodeId === nodeId) return true;
		if (selectedEdge && (selectedEdge.from === nodeId || selectedEdge.to === nodeId)) {
			return true;
		}
		if (selectedNodeId) {
			return MNEMOS_CORPUS_EDGES.some(
				(e) =>
					(e.from === selectedNodeId && e.to === nodeId) ||
					(e.to === selectedNodeId && e.from === nodeId)
			);
		}
		return false;
	}

	function edgePillWidth(edgeType: string): number {
		return Math.max(68, Math.round(edgeType.length * 6.4 + 18));
	}

	function handleGrade(grade: FsrsGrade) {
		if (!currentCard) return;
		const prev = fsrsStates[currentCard.id] ?? createInitialFsrsState();
		fsrsStates = {
			...fsrsStates,
			[currentCard.id]: scheduleFsrsCard(prev, grade)
		};
		reviewsCompleted += 1;
		revealed = false;
		if (filteredCards.length > 1) {
			const nextIdx = (clampedIndex + 1) % filteredCards.length;
			activeCardIndex = nextIdx;
			syncGraphHighlightFromCard(filteredCards[nextIdx] ?? null);
		}
	}

	function stepCard(delta: number) {
		if (filteredCards.length === 0) return;
		const nextIdx = (clampedIndex + delta + filteredCards.length) % filteredCards.length;
		activeCardIndex = nextIdx;
		revealed = false;
		syncGraphHighlightFromCard(filteredCards[nextIdx] ?? null);
	}

	function resetSandbox() {
		fsrsStates = buildInitialStates();
		reviewsCompleted = 0;
		revealed = false;
		filterByGraphSelection = false;
		cardTypeFilter = 'all';
		searchQuery = '';
		activeCardIndex = 0;
		syncGraphHighlightFromCard(MNEMOS_CORPUS_CARDS[0] ?? null);
	}

	function edgeMidpoint(edge: MnemosGraphEdge): { x: number; y: number } {
		const fromNode = nodeLookup[edge.from];
		const toNode = nodeLookup[edge.to];
		if (!fromNode || !toNode) return { x: 0, y: 0 };
		return {
			x: (fromNode.x + toNode.x) / 2,
			y: (fromNode.y + toNode.y) / 2
		};
	}

	function handleExplorerKeydown(event: KeyboardEvent) {
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		const target = event.target as HTMLElement | null;
		if (
			target?.tagName === 'INPUT' ||
			target?.tagName === 'TEXTAREA' ||
			target?.tagName === 'SELECT' ||
			target?.isContentEditable
		) {
			return;
		}
		if (!explorerEl || !currentCard) return;
		const rect = explorerEl.getBoundingClientRect();
		if (rect.bottom <= 0 || rect.top >= window.innerHeight) return;

		if (event.key === ' ' && !revealed) {
			if (target?.closest('button, a, [role="button"]')) return;
			event.preventDefault();
			revealed = true;
			return;
		}

		if (
			revealed &&
			(event.key === '1' || event.key === '2' || event.key === '3' || event.key === '4')
		) {
			event.preventDefault();
			handleGrade(Number(event.key) as FsrsGrade);
		}
	}
</script>

<svelte:window onkeydown={handleExplorerKeydown} />

<div class="mnemos-explorer" bind:this={explorerEl}>
	<div class="mnemos-explorer-topbar">
		<div>
			<div class="factory-label">LIVING RESEARCH GRAPH · REAL CORPUS EXTRACTION &amp; FSRS-6</div>
			<h2 class="mnemos-explorer-title">
				Inspect Blog Provenance Graph &amp; Five-Type Recall Cards
			</h2>
		</div>
		<div class="mnemos-explorer-stats">
			<span class="mnemos-stat-pill">REVIEWS: {reviewsCompleted}</span>
			<button type="button" class="share-btn" onclick={resetSandbox}>RESET SANDBOX</button>
		</div>
	</div>

	<div class="mnemos-telemetry-strip" aria-label="Mnemos extraction telemetry">
		<span><strong>MODEL</strong> {MNEMOS_CORPUS_TELEMETRY.extractorModel}</span>
		<span><strong>GPU</strong> {MNEMOS_CORPUS_TELEMETRY.hardware}</span>
		<span>
			<strong>CORPUS</strong>
			{MNEMOS_CORPUS_TELEMETRY.postsScanned} posts ({MNEMOS_CORPUS_TELEMETRY.chunksSucceeded}/{MNEMOS_CORPUS_TELEMETRY.chunksProcessed}
			chunks)
		</span>
		<span>
			<strong>GRAPH</strong>
			{MNEMOS_CORPUS_TELEMETRY.rawNodesExtracted} nodes · {MNEMOS_CORPUS_TELEMETRY.rawEdgesExtracted}
			edges → {MNEMOS_CORPUS_NODES.length} curated / {MNEMOS_CORPUS_CARDS.length} cards
		</span>
	</div>

	<div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
		<!-- Left: Interactive Knowledge Subgraph & Provenance Inspector -->
		<div class="lg:col-span-6">
			<div class="mnemos-panel">
				<div class="mnemos-panel-header">
					<span class="mnemos-panel-label">
						MEMGRAPH SUBGRAPH ({MNEMOS_CORPUS_NODES.length} NODES · {MNEMOS_CORPUS_EDGES.length} EDGES)
					</span>
					<span class="mnemos-panel-hint">
						Click any node or edge to inspect source chunk provenance
					</span>
				</div>

				<div class="mnemos-graph-wrap">
					<svg
						viewBox="0 0 640 400"
						class="mnemos-graph-svg"
						role="region"
						aria-roledescription="interactive knowledge graph"
						aria-label="Interactive knowledge graph extracted from Gabriel Navarro's blog corpus by Qwen3.6"
					>
						<title>Mnemos live blog corpus knowledge graph</title>
						<defs>
							<marker
								id="mnemos-arrow-muted"
								viewBox="0 0 10 10"
								markerUnits="userSpaceOnUse"
								refX="27"
								refY="5"
								markerWidth="9"
								markerHeight="9"
								orient="auto"
							>
								<path d="M 0 1 L 10 5 L 0 9 z" fill="var(--border-strong)" />
							</marker>
							<marker
								id="mnemos-arrow-active"
								viewBox="0 0 10 10"
								markerUnits="userSpaceOnUse"
								refX="27"
								refY="5"
								markerWidth="10"
								markerHeight="10"
								orient="auto"
							>
								<path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent-primary)" />
							</marker>
						</defs>

						<!-- Edges -->
						{#each MNEMOS_CORPUS_EDGES as edge (edge.id)}
							{@const fromNode = nodeLookup[edge.from]}
							{@const toNode = nodeLookup[edge.to]}
							{@const active = isEdgeHighlighted(edge)}
							{@const mid = edgeMidpoint(edge)}
							{@const pillW = edgePillWidth(edge.type)}
							{#if fromNode && toNode}
								<g
									class="mnemos-edge"
									class:active
									role="button"
									tabindex="0"
									aria-label={`Inspect edge ${fromNode.label} ${edge.type} ${toNode.label}`}
									onclick={() => selectEdge(edge)}
									onkeydown={(e) => {
										if (e.key === 'Enter' || e.key === ' ') {
											e.preventDefault();
											selectEdge(edge);
										}
									}}
								>
									<line
										x1={fromNode.x}
										y1={fromNode.y}
										x2={toNode.x}
										y2={toNode.y}
										class="mnemos-edge-line"
										marker-end={active ? 'url(#mnemos-arrow-active)' : 'url(#mnemos-arrow-muted)'}
									/>
									<line
										x1={fromNode.x}
										y1={fromNode.y}
										x2={toNode.x}
										y2={toNode.y}
										class="mnemos-edge-hit"
									/>
									{#if active && (inspectorMode === 'edge' ? selectedEdgeId === edge.id : true)}
										<rect
											x={mid.x - pillW / 2}
											y={mid.y - 10}
											width={pillW}
											height="18"
											rx="4"
											class="mnemos-edge-tag-bg"
										/>
										<text x={mid.x} y={mid.y + 3} text-anchor="middle" class="mnemos-edge-tag-text">
											{edge.type}
										</text>
									{/if}
								</g>
							{/if}
						{/each}

						<!-- Nodes -->
						{#each MNEMOS_CORPUS_NODES as node (node.id)}
							{@const selected = selectedNodeId === node.id}
							{@const connected = isNodeConnected(node.id)}
							<g
								class="mnemos-node"
								class:selected
								class:connected
								data-type={node.type}
								role="button"
								tabindex="0"
								aria-label={`Select node ${node.label} (${node.type})`}
								onclick={() => selectNode(node.id)}
								onkeydown={(e) => {
									if (e.key === 'Enter' || e.key === ' ') {
										e.preventDefault();
										selectNode(node.id);
									}
								}}
							>
								<circle cx={node.x} cy={node.y} r={selected ? 20 : 16} class="mnemos-node-circle" />
								<text x={node.x} y={node.y + 32} text-anchor="middle" class="mnemos-node-label">
									{node.label}
								</text>
							</g>
						{/each}
					</svg>
				</div>

				<!-- Provenance & Node Inspector -->
				<div class="mnemos-inspector">
					{#if inspectorMode === 'edge' && selectedEdge}
						{@const src = nodeLookup[selectedEdge.from]}
						{@const dst = nodeLookup[selectedEdge.to]}
						<div class="mnemos-inspector-row">
							<span class="cv-status-badge" data-status="published">EDGE PROVENANCE</span>
							<span class="mnemos-confidence">
								CONFIDENCE {Math.round(selectedEdge.confidence * 100)}%
							</span>
						</div>
						<div class="mnemos-triple">
							<span>{src?.label ?? selectedEdge.from}</span>
							<span class="mnemos-triple-rel">· {selectedEdge.type} →</span>
							<span>{dst?.label ?? selectedEdge.to}</span>
						</div>
						<p class="mnemos-inspector-rationale">{selectedEdge.rationale}</p>
						<div class="mnemos-provenance-meta">
							<span>{selectedEdge.sourceDoc} · {selectedEdge.sourceChunk}</span>
							<span>Extractor: {selectedEdge.extractorModel}</span>
						</div>
						<div class="mnemos-inspector-links">
							<a
								href={`/blogs/slug/${selectedEdge.sourceSlug}#${selectedEdge.sourceAnchor}`}
								class="mnemos-source-link"
							>
								Read source section in "{selectedEdge.sourceTitle}" →
							</a>
						</div>
					{:else if selectedNode}
						<div class="mnemos-inspector-row">
							<span class="cv-status-badge" data-status="published">
								NODE · {selectedNode.type.toUpperCase()}
							</span>
							<span class="mnemos-confidence">{selectedNode.domain.toUpperCase()}</span>
						</div>
						<div class="mnemos-triple">{selectedNode.label}</div>
						{#if selectedNode.aliases.length > 0}
							<div class="mnemos-node-aliases">Aliases: {selectedNode.aliases.join(' · ')}</div>
						{/if}
						<p class="mnemos-inspector-rationale">{selectedNode.definition}</p>
						{#if selectedNodeEdges.length > 0}
							<div class="mnemos-node-edges" role="group" aria-label="Connected provenance edges">
								{#each selectedNodeEdges as connEdge (connEdge.id)}
									{@const otherId = connEdge.from === selectedNode.id ? connEdge.to : connEdge.from}
									{@const dir = connEdge.from === selectedNode.id ? '→' : '←'}
									<button
										type="button"
										class="mnemos-edge-chip"
										onclick={() => selectEdge(connEdge)}
									>
										{connEdge.type}
										{dir}
										{nodeLookup[otherId]?.label ?? otherId}
									</button>
								{/each}
							</div>
						{/if}
						{#if selectedNode.sourceSlug || selectedNode.cvHref}
							<div class="mnemos-inspector-links">
								{#if selectedNode.sourceSlug && selectedNode.sourceAnchor}
									<a
										href={`/blogs/slug/${selectedNode.sourceSlug}#${selectedNode.sourceAnchor}`}
										class="mnemos-source-link"
									>
										Read in "{selectedNode.sourceTitle ?? selectedNode.sourceSlug}" →
									</a>
								{/if}
								{#if selectedNode.cvHref}
									<a href={selectedNode.cvHref} class="mnemos-source-link">
										{selectedNode.cvLabel ?? 'View on Executive CV'} →
									</a>
								{/if}
							</div>
						{/if}
					{/if}
				</div>
			</div>
		</div>

		<!-- Right: FTS5 Search + 5-Type Flashcard Reviewer + Live 21-Param FSRS-6 & Curve -->
		<div class="lg:col-span-6">
			<div class="mnemos-panel">
				<div class="mnemos-controls">
					<div class="mnemos-search-row">
						<input
							type="search"
							bind:value={searchQuery}
							placeholder="Search corpus flashcards (FTS5 preview)..."
							aria-label="Search Mnemos corpus flashcards"
							class="mnemos-search-input"
							oninput={() => {
								activeCardIndex = 0;
								revealed = false;
							}}
						/>
						{#if filterByGraphSelection && selectedNode}
							<button type="button" class="tag-chip active" onclick={clearGraphFilter}>
								NODE: {selectedNode.label.toUpperCase()} ×
							</button>
						{/if}
					</div>

					<div class="tag-chip-row" role="group" aria-label="Filter flashcards by card type">
						{#each CARD_TYPE_META as item (item.key)}
							<button
								type="button"
								class="tag-chip"
								class:active={cardTypeFilter === item.key}
								onclick={() => {
									cardTypeFilter = item.key;
									activeCardIndex = 0;
									revealed = false;
									syncGraphHighlightFromCard(filteredCards[0] ?? null);
								}}
							>
								{item.label.toUpperCase()}
							</button>
						{/each}
					</div>
				</div>

				{#if currentCard}
					<div class="mnemos-card-stage">
						<div class="mnemos-card-top">
							<span class="cv-status-badge" data-status="published">
								{CARD_BADGE_LABELS[currentCard.cardType]}
							</span>
							<span class="mnemos-card-counter">
								CARD {clampedIndex + 1} / {filteredCards.length} · {STATE_LABELS[
									currentState.state
								].toUpperCase()}
							</span>
						</div>

						<div class="mnemos-card-anchor">{currentCard.anchorLabel}</div>
						<h3 class="mnemos-card-front">{currentCard.front}</h3>

						{#if !revealed}
							<div class="mnemos-reveal-wrap">
								<button
									type="button"
									class="factory-btn factory-btn-primary"
									onclick={() => (revealed = true)}
								>
									REVEAL ANSWER
								</button>
							</div>
						{:else}
							<div class="mnemos-card-back">
								<p class="mnemos-card-back-summary">{currentCard.backSummary}</p>
								{#if currentCard.backDetails.length > 0}
									<ul class="cv-bullets mnemos-back-list">
										{#each currentCard.backDetails as detail, idx (idx)}
											<li class="cv-bullet">{detail}</li>
										{/each}
									</ul>
								{/if}
								{#if currentCard.sourceSlug && currentCard.sourceAnchor}
									<div class="mnemos-inspector-links">
										<a
											href={`/blogs/slug/${currentCard.sourceSlug}#${currentCard.sourceAnchor}`}
											class="mnemos-source-link"
										>
											Source: {currentCard.sourceTitle ?? currentCard.sourceSlug} →
										</a>
									</div>
								{/if}
							</div>

							<div class="mnemos-fsrs-bar">
								<div class="mnemos-fsrs-label">GRADE WITH FSRS-6 (UPDATES NEXT DUE INTERVAL):</div>
								<div class="mnemos-grade-grid">
									{#each GRADE_OPTIONS as opt (opt.grade)}
										<button
											type="button"
											class="mnemos-grade-btn"
											data-grade={opt.grade}
											onclick={() => handleGrade(opt.grade)}
										>
											<span class="mnemos-grade-name">{opt.key} · {opt.label}</span>
											<span class="mnemos-grade-interval">
												{predictedIntervals[opt.grade]}
											</span>
										</button>
									{/each}
								</div>
							</div>
						{/if}

						<!-- Live 21-Param FSRS-6 Forgetting Curve Visualizer -->
						<div class="mnemos-curve-panel">
							<div class="mnemos-curve-header">
								<span>
									FSRS-6 RETRIEVABILITY R(t){curveVisual.isPreview
										? ` · PREVIEW GOOD (S=${curveVisual.activeStability.toFixed(1)}d)`
										: ` · S=${curveVisual.activeStability.toFixed(1)}d`}
								</span>
								<span>90% TARGET · R={curveVisual.dueRetPct}% AT DUE</span>
							</div>
							<svg
								viewBox="0 0 360 92"
								class="mnemos-curve-svg"
								role="img"
								aria-label="FSRS-6 power-law forgetting curve plotting memory retrievability over days"
							>
								<title>FSRS-6 retrievability decay curve</title>
								<line
									x1={CURVE_LEFT}
									y1={CURVE_TOP}
									x2={CURVE_LEFT}
									y2={CURVE_BOTTOM}
									class="mnemos-curve-axis"
								/>
								<line
									x1={CURVE_LEFT}
									y1={CURVE_BOTTOM}
									x2={CURVE_RIGHT}
									y2={CURVE_BOTTOM}
									class="mnemos-curve-axis"
								/>
								<line
									x1={CURVE_LEFT}
									y1={curveVisual.thresholdY}
									x2={CURVE_RIGHT}
									y2={curveVisual.thresholdY}
									class="mnemos-curve-threshold"
								/>
								<polyline
									points={curveVisual.points}
									class="mnemos-curve-line"
									class:preview={curveVisual.isPreview}
								/>
								<circle
									cx={curveVisual.dotX}
									cy={curveVisual.dotY}
									r="4"
									class="mnemos-curve-dot"
								/>
								<text x="2" y={CURVE_TOP + 6} class="mnemos-curve-label">100%</text>
								<text x="4" y={curveVisual.thresholdY + 3} class="mnemos-curve-label">90%</text>
								<text x="10" y={CURVE_BOTTOM} class="mnemos-curve-label">0%</text>
								<text x={CURVE_LEFT} y="86" class="mnemos-curve-label">0d</text>
								<text x={curveVisual.dotX} y="86" text-anchor="middle" class="mnemos-curve-label">
									{curveVisual.dueDay < 1
										? `${Math.round(curveVisual.dueDay * 24)}h`
										: `${Math.round(curveVisual.dueDay)}d`}
								</text>
								<text x={CURVE_RIGHT} y="86" text-anchor="end" class="mnemos-curve-label">
									{curveVisual.horizon}d
								</text>
							</svg>
						</div>

						<div class="mnemos-card-footer">
							<div class="mnemos-fsrs-telemetry">
								<span>S: {currentState.stability.toFixed(1)}d</span>
								<span>D: {currentState.difficulty.toFixed(1)}</span>
								<span>Reps: {currentState.reps}</span>
								<span>Lapses: {currentState.lapses}</span>
							</div>
							<span class="mnemos-kbd-hint">SPACE REVEAL · 1–4 GRADE</span>
							<div class="mnemos-nav-btns">
								<button
									type="button"
									class="share-btn"
									disabled={filteredCards.length <= 1}
									onclick={() => stepCard(-1)}
								>
									← PREV
								</button>
								<button
									type="button"
									class="share-btn"
									disabled={filteredCards.length <= 1}
									onclick={() => stepCard(1)}
								>
									NEXT →
								</button>
							</div>
						</div>
					</div>
				{:else}
					<div class="mnemos-card-empty">
						<p>No corpus flashcards match your current search or filter.</p>
						<button type="button" class="tag-chip active" onclick={resetSandbox}>
							RESET FILTERS
						</button>
					</div>
				{/if}
			</div>
		</div>
	</div>
</div>
