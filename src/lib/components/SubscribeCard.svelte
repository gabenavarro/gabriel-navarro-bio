<script lang="ts">
	import { useDebounced } from '#lib/utils/debounce.svelte.js';

	let email = $state('');
	let website = $state(''); // honeypot
	let touched = $state(false);
	let submitting = $state(false);
	let feedback: { kind: 'ok' | 'err'; text: string } | null = $state(null);

	const debouncedEmail = useDebounced(() => email, 300);
	const emailError = $derived.by(() => {
		if (!touched) return '';
		const v = debouncedEmail.value.trim();
		if (!v) return '';
		return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Please enter a valid email address.';
	});

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		touched = true;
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
				status?: string;
				alreadySubscribed?: boolean;
				confirmationSent?: boolean;
				error?: string;
			};

			if (!resp.ok || !data.ok) {
				feedback = { kind: 'err', text: data.error ?? 'Could not subscribe right now.' };
				return;
			}

			feedback = {
				kind: 'ok',
				text: data.confirmationSent
					? 'Check your inbox to confirm your subscription.'
					: data.alreadySubscribed
						? 'You are already subscribed. New notes will arrive by email.'
						: 'Subscribed. New notes will arrive by email.'
			};
			email = '';
			touched = false;
		} catch {
			feedback = { kind: 'err', text: 'Network error while subscribing.' };
		} finally {
			submitting = false;
		}
	}
</script>

<aside class="subscribe-card print:hidden" aria-label="Subscribe for updates">
	<div class="subscribe-copy">
		<div class="factory-label">UPDATES &amp; RSS</div>
		<h2 class="subscribe-title">Follow new research notes and tooling</h2>
		<p class="subscribe-desc">
			Occasional notes on genomic foundation models, local-first scientific AI, and bioinformatics
			pipelines, or follow via RSS.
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
				aria-invalid={Boolean(emailError)}
				aria-describedby={emailError ? 'subscribe-inline-err' : undefined}
				class="subscribe-input min-h-11"
				onblur={() => (touched = true)}
			/>
			<button
				type="submit"
				disabled={submitting || Boolean(emailError)}
				class="factory-btn factory-btn-primary min-h-11"
			>
				{submitting ? 'SENDING...' : 'SUBSCRIBE'}
			</button>
			<a href="/feed.xml" class="factory-btn factory-btn-outline inline-flex min-h-11 items-center">
				RSS FEED ↗
			</a>
		</form>

		{#if emailError}
			<p id="subscribe-inline-err" class="subscribe-feedback" data-kind="err" role="alert">
				{emailError}
			</p>
		{:else if feedback}
			<p class="subscribe-feedback" data-kind={feedback.kind} role="status">
				{feedback.text}
			</p>
		{/if}
	</div>
</aside>
