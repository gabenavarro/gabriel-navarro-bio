class ReadingContextStore {
	articleTitle = $state<string | null>(null);
	activeSectionId = $state('');
	activeSectionTitle = $state('');
	progress = $state(0);
	showHeaderContext = $state(false);

	setArticle(title: string) {
		this.articleTitle = title;
		this.progress = 0;
		this.showHeaderContext = false;
	}

	setSection(id: string, title: string) {
		this.activeSectionId = id;
		this.activeSectionTitle = title;
	}

	setProgress(value: number) {
		this.progress = Math.max(0, Math.min(100, Math.round(value)));
	}

	setShowHeaderContext(show: boolean) {
		this.showHeaderContext = show;
	}

	reset() {
		this.articleTitle = null;
		this.activeSectionId = '';
		this.activeSectionTitle = '';
		this.progress = 0;
		this.showHeaderContext = false;
	}
}

export const readingContext = new ReadingContextStore();
