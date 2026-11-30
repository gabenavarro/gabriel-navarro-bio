import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from '#lib/data/site.js';
import type { BlogPost } from '#lib/server/blog-frontmatter.js';

function escapeXml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}

function safeCdata(value: string): string {
	return value.replace(/]]>/g, ']]]]><![CDATA[>');
}

function projectLink(post: BlogPost, base: string): string {
	if (post.slug) {
		return `${base}/blogs/slug/${post.slug}`;
	}
	return `${base}/blogs/${post.id}`;
}

function formatPubDate(dateStr: string): string {
	if (!dateStr) return '';
	const ms = Date.parse(dateStr);
	if (Number.isNaN(ms)) return '';
	return new Date(ms).toUTCString();
}

function itemXml(post: BlogPost, base: string): string {
	const pubDate = formatPubDate(post.date);
	const categories = post.tags.map((t) => `<category>${escapeXml(t)}</category>`).join('\n      ');
	return `    <item>
      <title><![CDATA[${safeCdata(post.title)}]]></title>
      <link>${escapeXml(projectLink(post, base))}</link>
      <guid isPermaLink="false">${escapeXml(post.id)}</guid>
      <pubDate>${pubDate}</pubDate>
      <author>gchinonavarro@gmail.com (Gabriel Navarro)</author>
      <description><![CDATA[${safeCdata(post.description)}]]></description>
      <content:encoded><![CDATA[${safeCdata(post.bodyHtml)}]]></content:encoded>
      ${categories}
    </item>`;
}

/**
 * Render an RSS 2.0 feed for the given posts (capped at 50 items).
 */
export function buildRssFeed(posts: BlogPost[], siteUrl = SITE_URL): string {
	const lastBuild = new Date().toUTCString();
	const items = posts
		.slice(0, 50)
		.map((p) => itemXml(p, siteUrl))
		.join('\n');

	return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${escapeXml(SITE_TITLE)}</title>
    <link>${escapeXml(siteUrl)}/blogs</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>en-us</language>
    <lastBuildDate>${lastBuild}</lastBuildDate>
    <atom:link href="${escapeXml(siteUrl)}/feed.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}
