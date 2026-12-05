<script lang="ts">
	import { NAV_LINKS, SOCIAL_LINKS } from '#lib/data/site.js';

	const year = new Date().getUTCFullYear();
</script>

<footer class="factory-footer">
	<div class="factory-container">
		<div class="factory-footer-row">
			<div class="factory-footer-col">
				<p class="factory-footer-brand">GABRIEL</p>
				<p class="factory-footer-tagline">Computational biology · foundation models · local AI</p>
			</div>

			<nav class="factory-footer-row" aria-label="Social links">
				{#each SOCIAL_LINKS as link (link.href)}
					{@const external = link.href.startsWith('http')}
					<a
						href={link.href}
						class="factory-footer-link"
						target={external ? '_blank' : undefined}
						rel={external ? 'noopener noreferrer' : undefined}
					>
						{link.label}
					</a>
				{/each}
				<a href="/feed.xml" class="factory-footer-link">RSS</a>
			</nav>
		</div>

		<div class="factory-footer-divider"></div>

		<div class="factory-footer-row">
			<p class="factory-footer-copyright">© {year} Gabriel Navarro</p>

			<nav class="factory-footer-row" aria-label="Footer navigation">
				{#each NAV_LINKS as link (link.href)}
					<a href={link.href} class="factory-footer-link">{link.label}</a>
				{/each}
			</nav>
		</div>
	</div>
</footer>
