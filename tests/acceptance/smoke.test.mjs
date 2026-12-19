import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

describe('Acceptance: data integrity and GitHub Pages subpath build', () => {
  it('all required public/data JSON snapshots exist and parse cleanly', () => {
    const requiredFiles = [
      'daily-digest.json',
      'keywords.json',
      'models.json',
      'posts-index.json',
      'posts.json',
      'projects.json',
      'source-status.json',
      'sources.json',
      'tools.json',
    ];
    for (const file of requiredFiles) {
      const fullPath = path.join(root, 'public', 'data', file);
      expect(fs.existsSync(fullPath), `Missing ${file}`).toBe(true);
      const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
      expect(parsed).toBeTruthy();
    }
  });

  it('dist/index.html is built and respects subpath assets when dist exists', () => {
    const distHtmlPath = path.join(root, 'dist', 'index.html');
    if (!fs.existsSync(distHtmlPath)) return;

    const html = fs.readFileSync(distHtmlPath, 'utf8');
    expect(html).toMatch(/<title>[^<]+<\/title>/i);

    const expectedBase = process.env.VITE_BASE_PATH;
    if (expectedBase && expectedBase.startsWith('/')) {
      expect(html).toContain(expectedBase);
      expect(html).not.toMatch(/(?:src|href)="\/assets\//);
    }
  });
});
