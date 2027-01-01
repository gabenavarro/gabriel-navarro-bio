<script lang="ts">
	import type { ProjectTableRow } from '#lib/types/project-manifest.js';
	import { useDebounced } from '#lib/utils/debounce.svelte.js';

	interface Props {
		columns: string[];
		rows: ProjectTableRow[];
		caption?: string;
	}

	let { columns, rows, caption = undefined }: Props = $props();

	let sortColumn = $state<string | null>(null);
	let sortDir = $state<'asc' | 'desc'>('asc');
	let filterQuery = $state('');
	const debouncedFilter = useDebounced(() => filterQuery, 180);

	function toggleSort(col: string) {
		if (sortColumn === col) {
			sortDir = sortDir === 'asc' ? 'desc' : 'asc';
		} else {
			sortColumn = col;
			sortDir = 'asc';
		}
	}

	function formatCell(value: string | number | boolean | null | undefined): string {
		if (value === null || value === undefined) return '—';
		if (typeof value === 'boolean') return value ? 'Yes' : 'No';
		return String(value);
	}

	const filteredSortedRows = $derived.by(() => {
		const q = debouncedFilter.value.trim().toLowerCase();
		const filtered = q
			? rows.filter((row) => columns.some((col) => formatCell(row[col]).toLowerCase().includes(q)))
			: rows;

		if (!sortColumn) return filtered;
		const col = sortColumn;
		const factor = sortDir === 'asc' ? 1 : -1;
		return [...filtered].sort((a, b) => {
			const av = a[col];
			const bv = b[col];
			if (typeof av === 'number' && typeof bv === 'number') {
				return (av - bv) * factor;
			}
			return formatCell(av).localeCompare(formatCell(bv)) * factor;
		});
	});
</script>

<div class="space-y-3">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<input
			type="search"
			bind:value={filterQuery}
			placeholder="Filter rows..."
			aria-label="Filter table rows"
			class="min-h-10 rounded border border-[var(--border-control)] bg-[var(--surface-card)] px-3 py-1.5 font-mono text-xs text-[var(--ink-primary)]"
		/>
		<span class="font-mono text-xs text-[var(--ink-muted)]" aria-live="polite">
			{filteredSortedRows.length} / {rows.length} rows
		</span>
	</div>

	<div class="metric-table-wrap">
		<table class="metric-table">
			{#if caption}
				<caption class="sr-only">{caption}</caption>
			{/if}
			<thead>
				<tr>
					{#each columns as col (col)}
						<th
							aria-sort={sortColumn === col
								? sortDir === 'asc'
									? 'ascending'
									: 'descending'
								: 'none'}
						>
							<button type="button" class="metric-table-sort-btn" onclick={() => toggleSort(col)}>
								<span>{col}</span>
								<span aria-hidden="true">
									{sortColumn === col ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
								</span>
							</button>
						</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each filteredSortedRows as row, rIdx (rIdx)}
					<tr>
						{#each columns as col (col)}
							<td>{formatCell(row[col])}</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>
