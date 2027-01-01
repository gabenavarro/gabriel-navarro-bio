<script lang="ts">
	import { NAV_LINKS, SOCIAL_LINKS } from '#lib/data/site.js';

	const year = new Date().getUTCFullYear();
	const formattedSocials = SOCIAL_LINKS.map((link) => ({
		...link,
		external: link.href.startsWith('http')
	}));
</script>

<footer class="factory-footer print:hidden">
	<div class="factory-container">
		<div class="factory-footer-row">
			<div class="factory-footer-col">
				<p class="factory-footer-brand">GABRIEL</p>
				<p class="factory-footer-tagline">Computational biology · foundation models · local AI</p>
			</div>

			<nav class="factory-footer-row" aria-label="Social links">
				{#each formattedSocials as link (link.href)}
					<a
						href={link.href}
						class="factory-footer-link"
						target={link.external ? '_blank' : undefined}
						rel={link.external ? 'noopener noreferrer' : undefined}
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
