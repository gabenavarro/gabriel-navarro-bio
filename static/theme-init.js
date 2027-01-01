(function () {
	try {
		var pref = localStorage.getItem('theme') || 'auto';
		if (pref !== 'light' && pref !== 'dark' && pref !== 'auto') pref = 'auto';
		var dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
		var resolved = pref === 'auto' ? (dark ? 'dark' : 'light') : pref;
		document.documentElement.dataset.theme = resolved;
		document.documentElement.dataset.themePreference = pref;
	} catch {
		document.documentElement.dataset.theme = 'light';
		document.documentElement.dataset.themePreference = 'auto';
	}
})();
