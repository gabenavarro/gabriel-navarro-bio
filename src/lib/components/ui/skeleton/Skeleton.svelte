<script lang="ts">
	interface Props {
		variant?: 'line' | 'rect' | 'circle' | 'pill';
		width?: string;
		height?: string;
		aspect?: '16/10' | '4/3' | '1/1' | '3/4';
		class?: string;
	}

	let {
		variant = 'line',
		width = '100%',
		height = undefined,
		aspect = undefined,
		class: extraClass = ''
	}: Props = $props();

	const styleAttr = $derived(
		[`width:${width}`, height ? `height:${height}` : '', aspect ? `aspect-ratio:${aspect}` : '']
			.filter(Boolean)
			.join(';')
	);
</script>

<span
	aria-hidden="true"
	class={[
		'skeleton-bone block',
		variant === 'circle'
			? 'rounded-full'
			: variant === 'pill'
				? 'rounded-full'
				: variant === 'rect'
					? 'rounded-md'
					: 'rounded-sm',
		extraClass
	]}
	style={styleAttr}
></span>
