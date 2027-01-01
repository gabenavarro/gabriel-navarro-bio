export interface LightboxFigure {
	kind: 'image' | 'svg';
	src?: string;
	svgHtml?: string;
	alt: string;
	caption?: string;
}

class UiModalStore {
	commandPaletteOpen = $state(false);
	authModalOpen = $state(false);
	authReturnTo = $state('/blogs');
	lightboxOpen = $state(false);
	lightboxFigures = $state<LightboxFigure[]>([]);
	lightboxIndex = $state(0);

	openCommandPalette() {
		this.commandPaletteOpen = true;
	}

	openAuthModal(returnTo = '/blogs') {
		this.authReturnTo = returnTo;
		this.authModalOpen = true;
	}

	openLightbox(figures: LightboxFigure[], startIndex = 0) {
		if (figures.length === 0) return;
		this.lightboxFigures = figures;
		this.lightboxIndex = Math.max(0, Math.min(startIndex, figures.length - 1));
		this.lightboxOpen = true;
	}
}

export const uiModalStore = new UiModalStore();
