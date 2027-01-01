let lockCount = 0;
let prevOverflow = '';

export function acquireModalLock(): () => void {
	if (typeof document === 'undefined') return () => {};
	lockCount += 1;
	if (lockCount === 1) {
		prevOverflow = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		const shell = document.getElementById('app-shell');
		if (shell) shell.setAttribute('inert', '');
	}

	let released = false;
	return () => {
		if (released) return;
		released = true;
		lockCount = Math.max(0, lockCount - 1);
		if (lockCount === 0) {
			document.body.style.overflow = prevOverflow;
			const shell = document.getElementById('app-shell');
			if (shell) shell.removeAttribute('inert');
		}
	};
}
