<script lang="ts">
	interface Props {
		beforeSrc: string;
		beforeAlt: string;
		beforeLabel?: string;
		afterSrc: string;
		afterAlt: string;
		afterLabel?: string;
	}

	let {
		beforeSrc,
		beforeAlt,
		beforeLabel = 'BEFORE',
		afterSrc,
		afterAlt,
		afterLabel = 'AFTER'
	}: Props = $props();

	const sliderId = $props.id();
	let position = $state(50);
	let containerEl: HTMLDivElement | undefined = $state();
	let dragging = $state(false);

	function updateFromClientX(clientX: number) {
		if (!containerEl) return;
		const rect = containerEl.getBoundingClientRect();
		if (rect.width <= 0) return;
		const pct = ((clientX - rect.left) / rect.width) * 100;
		position = Math.max(0, Math.min(100, Math.round(pct)));
	}

	function onPointerDown(event: PointerEvent) {
		dragging = true;
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		updateFromClientX(event.clientX);
	}

	function onPointerMove(event: PointerEvent) {
		if (!dragging) return;
		updateFromClientX(event.clientX);
	}

	function onPointerUp() {
		dragging = false;
	}
</script>

<div>
	<div
		bind:this={containerEl}
		class="wipe-container"
		role="group"
		aria-label={`Image comparison between ${beforeLabel} and ${afterLabel}`}
		onpointerdown={onPointerDown}
		onpointermove={onPointerMove}
		onpointerup={onPointerUp}
		onpointercancel={onPointerUp}
	>
		<img src={afterSrc} alt={afterAlt} class="wipe-img" loading="lazy" decoding="async" />
		<div class="wipe-overlay" style={`clip-path: inset(0 ${100 - position}% 0 0);`}>
			<img src={beforeSrc} alt={beforeAlt} class="wipe-img" loading="lazy" decoding="async" />
		</div>
		<div class="wipe-divider" style={`left: ${position}%;`} aria-hidden="true"></div>
	</div>

	<label for={sliderId} class="sr-only">
		Comparison slider position ({beforeLabel} vs {afterLabel})
	</label>
	<input id={sliderId} type="range" min="0" max="100" bind:value={position} class="wipe-range" />
	<div class="wipe-labels">
		<span>{beforeLabel}</span>
		<span>{position}%</span>
		<span>{afterLabel}</span>
	</div>
</div>
