<script lang="ts">
	import {
		MNEMOS_SAMPLE_CARDS,
		MNEMOS_SAMPLE_EDGES,
		MNEMOS_SAMPLE_NODES,
		type MnemosCardType,
		type MnemosGraphEdge,
		type MnemosGraphNode
	} from '#lib/data/projects.js';
	import {
		createInitialFsrsState,
		formatInterval,
		scheduleFsrsCard,
		type FsrsCardState,
		type FsrsGrade
	} from '#lib/fsrs.js';

	type CardTypeFilter = 'all' | MnemosCardType;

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

	function buildInitialStates(): Record<string, FsrsCardState> {
		const map: Record<string, FsrsCardState> = {};
		for (const card of MNEMOS_SAMPLE_CARDS) {
			map[card.id] = createInitialFsrsState();
		}
		return map;
	}

	let selectedNodeId: string | null = $state('evo2');
	let selectedEdgeId: string | null = $state('e-evo2-fa');
	let filterByGraphSelection = $state(false);
	let cardTypeFilter: CardTypeFilter = $state('all');
	let searchQuery = $state('');
	let activeCardIndex = $state(0);
	let revealed = $state(false);
	let reviewsCompleted = $state(0);
	let fsrsStates: Record<string, FsrsCardState> = $state(buildInitialStates());

	const nodeLookup = $derived.by(() => {
		const out: Record<string, MnemosGraphNode> = {};
		for (const node of MNEMOS_SAMPLE_NODES) out[node.id] = node;
		return out;
	});

	const edgeLookup = $derived.by(() => {
		const out: Record<string, MnemosGraphEdge> = {};
		for (const edge of MNEMOS_SAMPLE_EDGES) out[edge.id] = edge;
		return out;
	});

	const selectedNode = $derived(selectedNodeId ? (nodeLookup[selectedNodeId] ?? null) : null);
	const selectedEdge = $derived(selectedEdgeId ? (edgeLookup[selectedEdgeId] ?? null) : null);

	const filteredCards = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		return MNEMOS_SAMPLE_CARDS.filter((card) => {
			if (cardTypeFilter !== 'all' && card.cardType !== cardTypeFilter) return false;
			if (filterByGraphSelection && selectedNodeId) {
				if (card.anchorNodeId !== selectedNodeId) return false;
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

	function syncGraphHighlightFromCard(card: typeof currentCard) {
		if (!card) return;
		selectedNodeId = card.anchorNodeId;
		if (card.anchorEdgeId) {
			selectedEdgeId = card.anchorEdgeId;
		} else {
			const connected = MNEMOS_SAMPLE_EDGES.find(
				(e) => e.from === card.anchorNodeId || e.to === card.anchorNodeId
			);
			selectedEdgeId = connected ? connected.id : null;
		}
	}

	function selectNode(nodeId: string) {
		selectedNodeId = nodeId;
		const connectedEdge = MNEMOS_SAMPLE_EDGES.find((e) => e.from === nodeId || e.to === nodeId);
		selectedEdgeId = connectedEdge ? connectedEdge.id : null;
		filterByGraphSelection = true;
		activeCardIndex = 0;
		revealed = false;
	}

	function selectEdge(edge: MnemosGraphEdge) {
		selectedEdgeId = edge.id;
		selectedNodeId = edge.from;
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
		if (selectedEdgeId === edge.id) return true;
		if (!selectedEdgeId && selectedNodeId) {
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
			return MNEMOS_SAMPLE_EDGES.some(
				(e) =>
					(e.from === selectedNodeId && e.to === nodeId) ||
					(e.to === selectedNodeId && e.from === nodeId)
			);
		}
		return false;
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
		syncGraphHighlightFromCard(MNEMOS_SAMPLE_CARDS[0] ?? null);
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
</script>

<div class="mnemos-explorer">
	<div class="mnemos-explorer-topbar">
		<div>
			<div class="factory-label">INTERACTIVE SANDBOX · PROVENANCE GRAPH &amp; FSRS-6</div>
			<h2 class="mnemos-explorer-title">Inspect Provenance Edges &amp; Five-Type Recall Cards</h2>
		</div>
		<div class="mnemos-explorer-stats">
			<span class="mnemos-stat-pill">REVIEWS: {reviewsCompleted}</span>
			<button type="button" class="share-btn" onclick={resetSandbox}>RESET SANDBOX</button>
		</div>
	</div>

	<div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
		<!-- Left: Interactive Knowledge Subgraph & Provenance Inspector -->
		<div class="lg:col-span-6">
			<div class="mnemos-panel">
				<div class="mnemos-panel-header">
					<span class="mnemos-panel-label">MEMGRAPH 1-HOP SUBGRAPH</span>
					<span class="mnemos-panel-hint">
						Click any node or edge to inspect source chunk provenance
					</span>
				</div>

				<div class="mnemos-graph-wrap">
					<svg
						viewBox="0 0 560 360"
						class="mnemos-graph-svg"
						role="region"
						aria-roledescription="interactive knowledge graph"
						aria-label="Interactive knowledge graph of computational biology models and Mnemos systems"
					>
						<title>Mnemos interactive knowledge subgraph</title>
						<defs>
							<marker
								id="mnemos-arrow"
								viewBox="0 0 10 10"
								refX="20"
								refY="5"
								markerWidth="6"
								markerHeight="6"
								orient="auto"
							>
								<path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" />
							</marker>
						</defs>

						<!-- Edges -->
						{#each MNEMOS_SAMPLE_EDGES as edge (edge.id)}
							{@const fromNode = nodeLookup[edge.from]}
							{@const toNode = nodeLookup[edge.to]}
							{@const active = isEdgeHighlighted(edge)}
							{@const mid = edgeMidpoint(edge)}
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
										marker-end="url(#mnemos-arrow)"
									/>
									<line
										x1={fromNode.x}
										y1={fromNode.y}
										x2={toNode.x}
										y2={toNode.y}
										class="mnemos-edge-hit"
									/>
									{#if active}
										<rect
											x={mid.x - 42}
											y={mid.y - 10}
											width="84"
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
						{#each MNEMOS_SAMPLE_NODES as node (node.id)}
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
								<text x={node.x} y={node.y + 34} text-anchor="middle" class="mnemos-node-label">
									{node.label}
								</text>
							</g>
						{/each}
					</svg>
				</div>

				<!-- Provenance & Node Inspector -->
				<div class="mnemos-inspector">
					{#if selectedEdge}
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
					{:else if selectedNode}
						<div class="mnemos-inspector-row">
							<span class="cv-status-badge" data-status="published">
								NODE · {selectedNode.type.toUpperCase()}
							</span>
							<span class="mnemos-confidence">{selectedNode.domain.toUpperCase()}</span>
						</div>
						<div class="mnemos-triple">{selectedNode.label}</div>
						<p class="mnemos-inspector-rationale">{selectedNode.definition}</p>
					{/if}
				</div>
			</div>
		</div>

		<!-- Right: FTS5 Search + 5-Type Flashcard Reviewer + Live FSRS-6 Grading -->
		<div class="lg:col-span-6">
			<div class="mnemos-panel">
				<div class="mnemos-controls">
					<div class="mnemos-search-row">
						<input
							type="search"
							bind:value={searchQuery}
							placeholder="Search cards (FTS5 preview)..."
							aria-label="Search Mnemos sample flashcards"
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

						<div class="mnemos-card-footer">
							<div class="mnemos-fsrs-telemetry">
								<span>S: {currentState.stability.toFixed(1)}d</span>
								<span>D: {currentState.difficulty.toFixed(1)}</span>
								<span>Reps: {currentState.reps}</span>
								<span>Lapses: {currentState.lapses}</span>
							</div>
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
						<p>No sample cards match your current search or filter.</p>
						<button type="button" class="tag-chip active" onclick={resetSandbox}>
							RESET FILTERS
						</button>
					</div>
				{/if}
			</div>
		</div>
	</div>
</div>
