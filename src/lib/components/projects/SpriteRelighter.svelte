<script lang="ts">
	interface Props {
		albedoSrc: string;
		normalSrc: string;
		alt: string;
		caption?: string;
	}

	let { albedoSrc, normalSrc, alt, caption = undefined }: Props = $props();

	const baseId = $props.id();
	const azimuthId = `${baseId}-azimuth`;
	const elevationId = `${baseId}-elevation`;
	let canvasEl: HTMLCanvasElement | undefined = $state();
	let azimuth = $state(35);
	let elevation = $state(42);
	let loadError = $state(false);
	let dragging = $state(false);

	let albedoData: ImageData | null = $state(null);
	let normalData: ImageData | null = $state(null);
	let dims = $state<{ width: number; height: number } | null>(null);

	function loadImage(src: string): Promise<HTMLImageElement> {
		return new Promise((resolve, reject) => {
			const img = new Image();
			img.crossOrigin = 'anonymous';
			img.onload = () => resolve(img);
			img.onerror = () => reject(new Error('Image load failed'));
			img.src = src;
		});
	}

	$effect(() => {
		let cancelled = false;
		loadError = false;
		void Promise.all([loadImage(albedoSrc), loadImage(normalSrc)])
			.then(([albedo, normal]) => {
				if (cancelled) return;
				const maxDim = 480;
				const scale = Math.min(1, maxDim / Math.max(albedo.naturalWidth, albedo.naturalHeight));
				const w = Math.max(1, Math.round(albedo.naturalWidth * scale));
				const h = Math.max(1, Math.round(albedo.naturalHeight * scale));

				const offA = document.createElement('canvas');
				offA.width = w;
				offA.height = h;
				const ctxA = offA.getContext('2d');
				ctxA?.drawImage(albedo, 0, 0, w, h);

				const offN = document.createElement('canvas');
				offN.width = w;
				offN.height = h;
				const ctxN = offN.getContext('2d');
				ctxN?.drawImage(normal, 0, 0, w, h);

				if (!ctxA || !ctxN) {
					loadError = true;
					return;
				}
				albedoData = ctxA.getImageData(0, 0, w, h);
				normalData = ctxN.getImageData(0, 0, w, h);
				dims = { width: w, height: h };
			})
			.catch(() => {
				if (!cancelled) loadError = true;
			});
		return () => {
			cancelled = true;
		};
	});

	$effect(() => {
		if (!canvasEl || !albedoData || !normalData || !dims) return;
		const { width, height } = dims;
		if (canvasEl.width !== width || canvasEl.height !== height) {
			canvasEl.width = width;
			canvasEl.height = height;
		}
		const ctx = canvasEl.getContext('2d');
		if (!ctx) return;

		const azRad = (azimuth * Math.PI) / 180;
		const elRad = (elevation * Math.PI) / 180;
		const lx = Math.cos(elRad) * Math.cos(azRad);
		const ly = Math.cos(elRad) * Math.sin(azRad);
		const lz = Math.sin(elRad);

		const out = ctx.createImageData(width, height);
		const a = albedoData.data;
		const n = normalData.data;
		const d = out.data;

		for (let i = 0; i < a.length; i += 4) {
			const alpha = a[i + 3];
			if (alpha === 0) {
				d[i + 3] = 0;
				continue;
			}
			const nx = (n[i] / 255) * 2 - 1;
			const ny = (n[i + 1] / 255) * 2 - 1;
			const nz = (n[i + 2] / 255) * 2 - 1;
			const ndotl = Math.max(0, nx * lx + ny * ly + nz * lz);
			const shade = 0.28 + ndotl * 0.92;
			d[i] = Math.min(255, Math.round(a[i] * shade));
			d[i + 1] = Math.min(255, Math.round(a[i + 1] * shade));
			d[i + 2] = Math.min(255, Math.round(a[i + 2] * shade));
			d[i + 3] = alpha;
		}
		ctx.putImageData(out, 0, 0);
	});

	function updateLightFromPointer(event: PointerEvent) {
		if (!canvasEl) return;
		const rect = canvasEl.getBoundingClientRect();
		if (rect.width <= 0 || rect.height <= 0) return;
		const nx = (event.clientX - rect.left) / rect.width;
		const ny = (event.clientY - rect.top) / rect.height;
		azimuth = Math.round(nx * 360 - 180);
		elevation = Math.round(Math.max(10, Math.min(85, (1 - ny) * 85)));
	}
</script>

<div class="relighter-grid">
	<div>
		{#if loadError}
			<img src={albedoSrc} {alt} class="plate-img rounded border border-[var(--border-subtle)]" />
		{:else}
			<canvas
				bind:this={canvasEl}
				class="relighter-canvas"
				aria-label={alt}
				onpointerdown={(e) => {
					dragging = true;
					(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
					updateLightFromPointer(e);
				}}
				onpointermove={(e) => {
					if (dragging) updateLightFromPointer(e);
				}}
				onpointerup={() => {
					dragging = false;
				}}
				onpointercancel={() => {
					dragging = false;
				}}
			></canvas>
		{/if}
		{#if caption}
			<p class="plate-caption mt-2">{caption}</p>
		{/if}
	</div>

	<div class="space-y-4 rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4">
		<div class="factory-label">DIRECTIONAL LIGHT</div>
		<p class="text-sm text-[var(--ink-secondary)]">
			Drag on the canvas or adjust sliders to inspect surface normal response.
		</p>
		<div>
			<label
				for={azimuthId}
				class="mb-1 flex justify-between font-mono text-xs text-[var(--ink-muted)]"
			>
				<span>AZIMUTH</span>
				<span>{azimuth}°</span>
			</label>
			<input
				id={azimuthId}
				type="range"
				min="-180"
				max="180"
				bind:value={azimuth}
				class="wipe-range"
			/>
		</div>
		<div>
			<label
				for={elevationId}
				class="mb-1 flex justify-between font-mono text-xs text-[var(--ink-muted)]"
			>
				<span>ELEVATION</span>
				<span>{elevation}°</span>
			</label>
			<input
				id={elevationId}
				type="range"
				min="10"
				max="85"
				bind:value={elevation}
				class="wipe-range"
			/>
		</div>
	</div>
</div>
