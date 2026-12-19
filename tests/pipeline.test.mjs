import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { classifyPost } from '../scripts/classifiers/classifier.mjs';
import { mergeAndDedupePosts, computePopularityScores } from '../scripts/processors/dedupe.mjs';
import { generateDailyDigest } from '../scripts/processors/digest.mjs';
import { makeExcerpt, normalizeUrl, stripHtml, toIsoTimestamp } from '../scripts/lib/sanitize.mjs';

const keywordsConfig = JSON.parse(
  fs.readFileSync(path.resolve('config/keywords.json'), 'utf8')
);
const categoriesConfig = JSON.parse(
  fs.readFileSync(path.resolve('config/categories.json'), 'utf8')
);

describe('Sanitization & URL Normalization', () => {
  it('strips HTML tags and dangerous script blocks safely', () => {
    const clean = stripHtml('<p>Hello <b>Claude Code</b><script>alert(1)</script></p>');
    expect(clean).toBe('Hello Claude Code');
  });

  it('removes tracking query parameters without losing core URL params', () => {
    const u = normalizeUrl('https://example.com/post?id=42&utm_source=x&spm=abc#section');
    expect(u).toBe('https://example.com/post?id=42');
  });

  it('rejects non-http protocols', () => {
    expect(normalizeUrl('javascript:alert(1)')).toBe('');
  });

  it('truncates excerpts cleanly without copying full articles', () => {
    const longText = 'A'.repeat(300);
    const ex = makeExcerpt(longText, 120);
    expect(ex.length).toBeLessThanOrEqual(122);
    expect(ex.endsWith('…')).toBe(true);
  });

  it('parses unix seconds and ISO strings reliably', () => {
    const iso = toIsoTimestamp(1766100000);
    expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});

describe('Local Rule Classifier', () => {
  it('detects multi-tool and multi-model AI coding posts accurately', () => {
    const res = classifyPost(
      {
        title: '从 Cursor 转到 Claude Code 与 Codex 实测对比：Claude 和 GPT 编程额度怎么选？',
        summary: '深度对比 Claude Code、Cursor 与 Codex 在 MCP 与 PWA 项目中的踩坑体验。',
        sourceTags: ['AI编程'],
      },
      keywordsConfig,
      categoriesConfig
    );

    expect(res.accepted).toBe(true);
    expect(res.tools).toContain('cursor');
    expect(res.tools).toContain('claude-code');
    expect(res.tools).toContain('codex');
    expect(res.models).toContain('claude');
    expect(res.models).toContain('gpt');
    expect(res.practiceCategories).toContain('mcp');
    expect(res.practiceCategories).toContain('pwa');
    expect(res.discussionTopics).toContain('tool-comparison');
    expect(res.discussionTopics).toContain('pricing-quota');
  });

  it('rejects recruitment spam and irrelevant posts', () => {
    const res = classifyPost(
      {
        title: '【高薪诚聘】急聘 AI 工程师，内推薪资面议',
        summary: '欢迎简历投递，岗位职责如下',
        sourceTags: ['招聘'],
      },
      keywordsConfig,
      categoriesConfig
    );
    expect(res.isExcluded).toBe(true);
    expect(res.accepted).toBe(false);
  });

  it('does not falsely match short English tokens inside unrelated words', () => {
    const res = classifyPost(
      {
        title: '如何制作美味的番茄炒蛋',
        summary: '家常菜教程，简单易上手',
        sourceTags: ['美食'],
      },
      keywordsConfig,
      categoriesConfig
    );
    expect(res.accepted).toBe(false);
    expect(res.tools).toHaveLength(0);
    expect(res.models).toHaveLength(0);
  });
});

describe('Deduplication, Popularity & Digest Pipeline', () => {
  const nowIso = new Date().toISOString();

  it('deduplicates by normalized URL and preserves original publishedAt', () => {
    const oldPost = {
      id: 'juejin_1',
      sourceId: 'juejin',
      sourceName: '稀土掘金',
      sourceType: 'community',
      title: '测试帖子：Antigravity 开发 PWA 实战',
      author: 'dev1',
      originalUrl: 'https://juejin.cn/post/1',
      summary: '初版摘要',
      publishedAt: '2026-12-18T10:00:00.000Z',
      fetchedAt: '2026-12-18T11:00:00.000Z',
      updatedAt: '2026-12-18T11:00:00.000Z',
      category: 'ai-tools',
      tags: ['Antigravity'],
      tools: ['antigravity'],
      models: [],
      likes: 5,
      replies: 2,
      views: 100,
      relevanceScore: 60,
      popularityScore: null,
    };

    const updatedIncoming = {
      ...oldPost,
      id: 'juejin_new_id',
      originalUrl: 'https://juejin.cn/post/1?utm_source=feed',
      publishedAt: nowIso,
      likes: 18,
      replies: 9,
      views: 540,
    };

    const merged = mergeAndDedupePosts([oldPost], [updatedIncoming], 30);
    expect(merged).toHaveLength(1);
    expect(merged[0].publishedAt).toBe('2026-12-18T10:00:00.000Z');
    expect(merged[0].likes).toBe(18);
    expect(merged[0].replies).toBe(9);
  });

  it('keeps popularityScore null when source has no engagement fields', () => {
    const scored = computePopularityScores([
      {
        id: 'sspai_1',
        sourceId: 'sspai',
        publishedAt: nowIso,
        likes: null,
        replies: null,
        views: null,
      },
    ]);
    expect(scored[0].popularityScore).toBeNull();
  });

  it('generates daily digest and flags insufficientData honestly', () => {
    const digest = generateDailyDigest(
      [
        {
          id: 'p1',
          title: 'Claude Code 实测',
          sourceId: 'juejin',
          sourceName: '稀土掘金',
          author: 'tester',
          summary: '真实测试摘要内容，长度足够展示。',
          originalUrl: 'https://juejin.cn/post/123',
          publishedAt: nowIso,
          likes: 10,
          replies: 3,
          views: 200,
          tags: ['Claude Code'],
          tools: ['claude-code'],
          models: ['claude'],
          practiceCategories: ['ai-coding'],
          relevanceScore: 70,
          popularityScore: 80,
        },
      ],
      [],
      [],
      30
    );
    expect(digest.digests).toHaveLength(1);
    expect(digest.digests[0].insufficientData).toBe(true);
    expect(digest.digests[0].sections.hotDiscussions).toHaveLength(1);
  });
});
