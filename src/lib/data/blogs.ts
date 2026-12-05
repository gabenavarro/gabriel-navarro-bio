export type BlogCategory = 'paper-note' | 'essay' | 'guide';
export type BlogCoverAspect = 'portrait' | 'square' | 'landscape' | 'wide';

export const BLOG_COVER_DIMENSIONS: Record<BlogCoverAspect, { width: number; height: number }> = {
	portrait: { width: 720, height: 960 },
	square: { width: 768, height: 768 },
	landscape: { width: 800, height: 600 },
	wide: { width: 880, height: 550 }
};
