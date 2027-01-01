<script lang="ts">
	import { goto } from '$app/navigation';
	import Dialog from '#lib/components/ui/Dialog.svelte';
	import { NAV_LINKS } from '#lib/data/site.js';
	import { uiModalStore } from '#lib/stores/ui-modals.svelte.js';
	import { setThemePreference } from '#lib/theme.svelte.js';
	import { useDebounced } from '#lib/utils/debounce.svelte.js';

	interface PaletteEntry {
		id: string;
		group: string;
		label: string;
		hint?: string;
		action: () => void | Promise<void>;
	}

	let { isVaultOwner = false }: { isVaultOwner?: boolean } = $props();

	let query = $state('');
	let activeIndex = $state(0);
	const debounced = useDebounced(() => query, 140);

	const baseItems = $derived.by((): PaletteEntry[] => {
		const nav: PaletteEntry[] = [
			{
				id: 'nav-home',
				group: 'Pages',
				label: 'Home',
				hint: '/',
				action: () => goto('/')
			},
			...NAV_LINKS.map((l) => ({
				id: `nav-${l.href}`,
				group: 'Pages',
				label: l.label,
				hint: l.href,
				action: () => goto(l.href)
			}))
		];
		if (isVaultOwner) {
			nav.push({
				id: 'nav-studio',
				group: 'Owner',
				label: 'Private Studio',
				hint: '/studio',
				action: () => goto('/studio')
			});
		}
		nav.push(
			{
				id: 'theme-light',
				group: 'Theme',
				label: 'Switch to Light theme',
				action: () => setThemePreference('light')
			},
			{
				id: 'theme-dark',
				group: 'Theme',
				label: 'Switch to Dark theme',
				action: () => setThemePreference('dark')
			},
			{
				id: 'theme-auto',
				group: 'Theme',
				label: 'Follow system theme',
				action: () => setThemePreference('auto')
			}
		);
		return nav;
	});

	const filtered = $derived.by(() => {
		const q = debounced.value.trim().toLowerCase();
		if (!q) return baseItems;
		return baseItems.filter(
			(item) =>
				item.label.toLowerCase().includes(q) ||
				item.group.toLowerCase().includes(q) ||
				(item.hint?.toLowerCase().includes(q) ?? false)
		);
	});

	$effect(() => {
		if (!uiModalStore.commandPaletteOpen) {
			query = '';
			activeIndex = 0;
		}
	});

	$effect(() => {
		if (activeIndex >= filtered.length) {
			activeIndex = Math.max(0, filtered.length - 1);
		}
	});

	function handleWindowKeydown(event: KeyboardEvent) {
		if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
			event.preventDefault();
			uiModalStore.commandPaletteOpen = !uiModalStore.commandPaletteOpen;
		}
	}

	function runEntry(entry: PaletteEntry) {
		uiModalStore.commandPaletteOpen = false;
		void entry.action();
	}

	function handleInputKeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			if (filtered.length > 0) activeIndex = (activeIndex + 1) % filtered.length;
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			if (filtered.length > 0) activeIndex = (activeIndex - 1 + filtered.length) % filtered.length;
		} else if (event.key === 'Enter' && filtered[activeIndex]) {
			event.preventDefault();
			runEntry(filtered[activeIndex]);
		}
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<Dialog
	bind:open={uiModalStore.commandPaletteOpen}
	title="Command palette"
	size="md"
	hideHeader={true}
	initialFocus="input[type='search']"
>
	<div class="cmd-palette">
		<div class="cmd-palette-input-row">
			<input
				type="search"
				bind:value={query}
				placeholder="Jump to page or switch theme..."
				role="combobox"
				aria-expanded="true"
				aria-controls="cmd-palette-list"
				aria-activedescendant={filtered[activeIndex]?.id}
				class="cmd-palette-input"
				onkeydown={handleInputKeydown}
			/>
			<kbd class="cmd-palette-esc">ESC</kbd>
		</div>

		<ul id="cmd-palette-list" role="listbox" class="cmd-palette-list">
			{#if filtered.length === 0}
				<li class="px-3 py-6 text-center font-mono text-xs text-[var(--ink-muted)]">
					No matching commands.
				</li>
			{:else}
				{#each filtered as entry, idx (entry.id)}
					<li role="option" id={entry.id} aria-selected={idx === activeIndex}>
						<button
							type="button"
							class={['cmd-palette-item', { active: idx === activeIndex }]}
							onmouseenter={() => (activeIndex = idx)}
							onclick={() => runEntry(entry)}
						>
							<span>
								<span class="cmd-palette-group">{entry.group}</span>
								<span>{entry.label}</span>
							</span>
							{#if entry.hint}
								<span class="font-mono text-[11px] text-[var(--ink-muted)]">{entry.hint}</span>
							{/if}
						</button>
					</li>
				{/each}
			{/if}
		</ul>
	</div>
</Dialog>
