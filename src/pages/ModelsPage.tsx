import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Cpu, Heart } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { PostItem } from '@/components/PostItem';
import { useApp } from '@/stores/AppContext';

const MODEL_FOCUSES = [
  { id: 'all', label: '全部讨论', pattern: null },
  { id: 'coding', label: '编程能力', pattern: /(编程|代码|开发|coding|重构|ide|cli)/i },
  { id: 'bench', label: '评测与对比', pattern: /(评测|测评|对比|实测|vs|基准)/i },
  { id: 'api', label: 'API 与价格额度', pattern: /(api|价格|额度|订阅|免费|token|充值|成本)/i },
  { id: 'local', label: '开源与本地部署', pattern: /(开源|本地|部署|ollama|vllm|量化|微调)/i },
];

export const ModelsPage: React.FC = () => {
  const { modelId } = useParams<{ modelId?: string }>();
  const { dataset, visiblePosts, prefs, toggleFollow } = useApp();
  const [focus, setFocus] = useState('all');

  const models = dataset?.models || [];
  const selectedModel = useMemo(
    () => (modelId ? models.find((m) => m.id === modelId) : null),
    [models, modelId]
  );

  const modelPosts = useMemo(() => {
    if (!selectedModel) return [];
    const focusObj = MODEL_FOCUSES.find((f) => f.id === focus);
    return visiblePosts.filter((p) => {
      if (!p.models.includes(selectedModel.id)) return false;
      if (focusObj?.pattern) {
        return focusObj.pattern.test(`${p.title} ${p.summary} ${p.tags.join(' ')}`);
      }
      return true;
    });
  }, [selectedModel, visiblePosts, focus]);

  if (selectedModel) {
    const isFollowed = prefs.followedModels.includes(selectedModel.id);
    return (
      <Layout>
        <div className="mb-3">
          <Link
            to="/models"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-blue-600 dark:text-slate-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回大模型专区
          </Link>
        </div>

        <section className="mb-3 rounded-xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">{selectedModel.name} 讨论专区</h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{selectedModel.description}</p>
            </div>
            <button
              type="button"
              onClick={() => toggleFollow('followedModels', selectedModel.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                isFollowed
                  ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {isFollowed ? <Check className="h-3.5 w-3.5" /> : <Heart className="h-3.5 w-3.5" />}
              <span>{isFollowed ? '已关注' : '关注模型'}</span>
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
            {MODEL_FOCUSES.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFocus(f.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  focus === f.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </section>

        {modelPosts.length === 0 ? (
          <div className="rounded-xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            当前筛选维度下暂无关于「{selectedModel.name}」的真实社区讨论。
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
            {modelPosts.map((post) => (
              <PostItem key={post.id} post={post} />
            ))}
          </div>
        )}
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-3 rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-base font-bold">大模型讨论专区</h1>
          </div>
          <span className="text-xs text-slate-400">支持多模型交叉识别</span>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          例如同时对比 Claude 与 GPT 的帖子会自动出现在两个模型专区中，便于横向阅读真实开发口碑。
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {models.map((model) => {
          const isFollowed = prefs.followedModels.includes(model.id);
          const count = visiblePosts.filter((p) => p.models.includes(model.id)).length;
          return (
            <div
              key={model.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-4 transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Link
                    to={`/models/${model.id}`}
                    className="text-sm font-bold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                  >
                    {model.name}
                  </Link>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {count} 帖
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {model.description}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => toggleFollow('followedModels', model.id)}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
                    isFollowed
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  {isFollowed ? <Check className="h-3 w-3" /> : <Heart className="h-3 w-3" />}
                  <span>{isFollowed ? '已关注' : '关注'}</span>
                </button>
                <Link
                  to={`/models/${model.id}`}
                  className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  查看讨论 →
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </Layout>
  );
};
