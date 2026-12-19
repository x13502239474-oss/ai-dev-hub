import React, { useMemo, useState } from 'react';
import { Layers } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { PostItem } from '@/components/PostItem';
import { useApp } from '@/stores/AppContext';

const PRACTICE_CATEGORIES = [
  { id: 'all', name: '全部实战' },
  { id: 'ai-coding', name: 'AI 编程实战' },
  { id: 'web-dev', name: '网站开发' },
  { id: 'pwa', name: 'PWA 开发' },
  { id: 'miniprogram', name: '微信小程序' },
  { id: 'app-dev', name: 'App 开发' },
  { id: 'saas', name: 'SaaS 产品' },
  { id: 'ai-agent', name: 'AI Agent' },
  { id: 'mcp', name: 'MCP' },
  { id: 'ai-skills', name: 'AI Skills' },
  { id: 'rag', name: 'RAG' },
  { id: 'automation', name: 'AI 自动化' },
  { id: 'indie-dev', name: '独立开发' },
  { id: 'open-source', name: '开源项目' },
  { id: 'frontend', name: '前端开发' },
  { id: 'backend', name: '后端开发' },
  { id: 'python', name: 'Python' },
  { id: 'javascript', name: 'JavaScript' },
  { id: 'typescript', name: 'TypeScript' },
  { id: 'react', name: 'React' },
  { id: 'vue', name: 'Vue' },
  { id: 'nextjs', name: 'Next.js' },
  { id: 'deployment', name: '产品部署' },
  { id: 'monetization', name: '项目变现' },
];

export const PracticePage: React.FC = () => {
  const { visiblePosts } = useApp();
  const [selected, setSelected] = useState('all');

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of visiblePosts) {
      for (const c of p.practiceCategories || []) {
        map.set(c, (map.get(c) || 0) + 1);
      }
    }
    return map;
  }, [visiblePosts]);

  const filtered = useMemo(() => {
    if (selected === 'all') {
      return visiblePosts.filter((p) => (p.practiceCategories || []).length > 0);
    }
    return visiblePosts.filter((p) => (p.practiceCategories || []).includes(selected));
  }, [visiblePosts, selected]);

  return (
    <Layout>
      <div className="mb-3 rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-base font-bold">开发实战专区</h1>
          </div>
          <span className="text-xs text-slate-400">{filtered.length} 条实战帖</span>
        </div>
        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
          按真实开发场景、技术栈、独立开发与变现复盘聚合社区帖子。
        </p>

        <div className="flex flex-wrap gap-1.5">
          {PRACTICE_CATEGORIES.map((cat) => {
            const count = cat.id === 'all' ? filtered.length : counts.get(cat.id) || 0;
            const active = selected === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelected(cat.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-blue-600 text-white'
                    : count > 0
                      ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      : 'bg-slate-50 text-slate-400 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-500'
                }`}
              >
                {cat.name}
                {cat.id !== 'all' && count > 0 && <span className="ml-1 opacity-70">{count}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          该开发实战分类下近 30 天暂无真实采集帖子（等待定时采集持续积累）。
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
          {filtered.map((post) => (
            <PostItem key={post.id} post={post} />
          ))}
        </div>
      )}
    </Layout>
  );
};
