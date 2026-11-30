<script lang="ts">
	let email = $state('');
	let website = $state(''); // honeypot
	let submitting = $state(false);
	let feedback: { kind: 'ok' | 'err'; text: string } | null = $state(null);

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		if (submitting || !email.trim()) return;

		submitting = true;
		feedback = null;
		try {
			const resp = await fetch('/api/subscribe', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email: email.trim(), website })
			});
			const data = (await resp.json()) as {
				ok?: boolean;
				alreadySubscribed?: boolean;
				error?: string;
			};

			if (!resp.ok || !data.ok) {
				feedback = { kind: 'err', text: data.error ?? 'Could not subscribe right now.' };
				return;
			}

			feedback = {
				kind: 'ok',
				text: data.alreadySubscribed
					? 'You are already subscribed for new post updates.'
					: 'Subscribed — thank you for following along.'
			};
			email = '';
		} catch {
			feedback = { kind: 'err', text: 'Network error while subscribing.' };
		} finally {
			submitting = false;
		}
	}
</script>

<aside class="subscribe-card" aria-label="Subscribe for updates">
	<div class="subscribe-copy">
		<div class="factory-label">UPDATES &amp; SYNDICATION</div>
		<h2 class="subscribe-title">Follow new research notes &amp; tooling</h2>
		<p class="subscribe-desc">
			Occasional dispatches on foundation models, agentic AI systems, and computational biology — or
			follow directly via RSS.
		</p>
	</div>

	<div class="subscribe-actions">
		<form class="subscribe-form" onsubmit={handleSubmit}>
			<input
				type="text"
				name="website"
				bind:value={website}
				tabindex="-1"
				autocomplete="off"
				class="subscribe-honeypot"
				aria-hidden="true"
			/>
			<input
				type="email"
				name="email"
				bind:value={email}
				required
				placeholder="you@domain.com"
				aria-label="Email address"
				class="subscribe-input"
			/>
			<button type="submit" disabled={submitting} class="factory-btn factory-btn-primary">
				{submitting ? 'SENDING...' : 'SUBSCRIBE'}
			</button>
			<a href="/feed.xml" class="factory-btn factory-btn-outline">RSS FEED ↗</a>
		</form>

		{#if feedback}
			<p class="subscribe-feedback" data-kind={feedback.kind} role="status">
				{feedback.text}
			</p>
		{/if}
	</div>
</aside>
