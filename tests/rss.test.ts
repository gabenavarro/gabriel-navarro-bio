import { describe, expect, it } from 'vitest';
import type { BlogPost } from '#lib/server/blog-frontmatter.js';
import { buildRssFeed } from '#lib/server/rss.js';

function makePost(idx: number, overrides: Partial<BlogPost> = {}): BlogPost {
	return {
		id: `id-${idx}`,
		title: `Post ${idx}`,
		description: `Description ${idx}`,
		image: '',
		tags: ['genomics', 'bioinformatics'],
		type: 'note',
		category: 'guide',
		featured: false,
		draft: false,
		disabled: false,
		views: 0,
		likes: 0,
		date: `2025-04-${String(20 + (idx % 10)).padStart(2, '0')}T00:00:00Z`,
		slug: `post-${idx}`,
		filename: `000${idx}-post.md`,
		body: 'body',
		bodyHtml: '<p>body</p>',
		readingTimeMinutes: 1,
		toc: [],
		...overrides
	};
}

describe('rss feed', () => {
	it('emits valid RSS 2.0 XML with full content:encoded, author, CDATA safety, and RFC 822 pubDate', () => {
		const posts = [
			makePost(0, { bodyHtml: '<p>Full body with ]]> marker</p>' }),
			makePost(1),
			makePost(2)
		];
		const xml = buildRssFeed(posts);

		expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
		expect(xml).toContain('xmlns:content="http://purl.org/rss/1.0/modules/content/"');
		expect(xml).toContain('<channel>');
		expect(xml.match(/<item>/g)?.length).toBe(3);
		expect(xml).toContain('<author>gchinonavarro@gmail.com (Gabriel Navarro)</author>');
		expect(xml).toContain(
			'<content:encoded><![CDATA[<p>Full body with ]]]]><![CDATA[> marker</p>]]></content:encoded>'
		);
		expect(xml).toContain('<category>genomics</category>');
		expect(xml).toContain('<category>bioinformatics</category>');
		expect(xml).toContain('/blogs/slug/post-0');
		expect(xml).toContain('<![CDATA[Post 0]]>');
		expect(xml).toContain('<guid isPermaLink="false">id-0</guid>');
		expect(xml).toContain('<pubDate>Sun, 20 Apr 2025 00:00:00 GMT</pubDate>');
	});

	it('caps feed output at 50 items', () => {
		const posts = Array.from({ length: 75 }, (_, i) => makePost(i));
		const xml = buildRssFeed(posts);
		expect(xml.match(/<item>/g)?.length).toBe(50);
	});
});
