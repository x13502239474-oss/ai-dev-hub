import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Bookmark,
  BookOpen,
  ChevronRight,
  Clock,
  Compass,
  Info,
  Newspaper,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  User,
} from 'lucide-react';
import { Layout } from '@/components/Layout';
import { useApp } from '@/stores/AppContext';

export const MeHubPage: React.FC = () => {
  const { bookmarks, readLater, history, prefs, dataset } = useApp();

  const items = [
    { to: '/bookmarks', label: '本地收藏夹', desc: `${bookmarks.length} 条收藏`, icon: Bookmark },
    { to: '/read-later', label: '稍后阅读', desc: `${readLater.length} 篇待读`, icon: BookOpen },
    { to: '/history', label: '阅读历史', desc: `${history.length} 条记录`, icon: Clock },
    {
      to: '/follows',
      label: '关注与屏蔽管理',
      desc: `已关注 ${prefs.followedTools.length} 工具 / ${prefs.followedModels.length} 模型`,
      icon: SlidersHorizontal,
    },
    {
      to: '/sources-status',
      label: '数据源状态',
      desc: `${dataset?.sourceStatusPayload.succeededSources ?? 0} 个自动源在线`,
      icon: Activity,
    },
    { to: '/digest', label: '每日开发者简报', desc: '最近 30 天归档', icon: Newspaper },
    { to: '/communities', label: '社区平台与入口', desc: 'A/B/C/D 分级清单', icon: Compass },
    { to: '/settings', label: '应用设置与备份', desc: '主题、PWA 安装、JSON 导入导出', icon: Settings },
    { to: '/about', label: '关于与使用说明', desc: '零服务器架构与版权声明', icon: Info },
  ];

  return (
    <Layout>
      <div className="mb-3 rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold">个人中心（本地免注册）</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              所有收藏、关注、屏蔽与阅读历史均保存在您的设备本地。
            </p>
          </div>
        </div>
      </div>

      <div className="divide-y divide-slate-200/80 rounded-xl border border-slate-200/80 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40"
            >
              <div className="flex items-center gap-3">
                <Icon className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{item.label}</div>
                  <div className="text-xs text-slate-400">{item.desc}</div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </Link>
          );
        })}
      </div>
    </Layout>
  );
};

export const AboutPage: React.FC = () => {
  return (
    <Layout>
      <div className="space-y-4">
        <section className="rounded-xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 flex items-center gap-2">
            <Info className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-base font-bold">关于 AI Dev Hub｜中文 AI 开发者社区</h1>
          </div>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            发现 AI 编程的最新讨论、实战经验与开发灵感。AI Dev Hub 是一个零服务器成本、纯静态托管的中文 AI 开发者社区信息聚合 PWA，
            帮助你在一个页面集中浏览来自多个中文技术社区的真实 AI 编程讨论、模型评测、踩坑记录与开源工具版本动态。
          </p>
        </section>

        <section className="rounded-xl border border-slate-200/80 bg-white p-5 space-y-2.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">核心架构与原则</h2>
          <ul className="list-disc space-y-1.5 pl-4">
            <li>
              <strong>零服务器成本</strong>：前端采用 React + TypeScript + Vite 构建并托管于 GitHub Pages；数据通过 GitHub Actions 每 3 小时定时采集并保存为静态 JSON 文件；无需自建后端、数据库或付费 AI API。
            </li>
            <li>
              <strong>100% 真实数据</strong>：所有正式展示的帖子与项目均来自公开 RSS 或官方公开接口，保留真实原作者、发布时间与原文链接。缺失的互动字段留空或隐藏，绝不编造帖子、评论或热度。
            </li>
            <li>
              <strong>诚实的数据源分级</strong>：对小黑盒、百度贴吧、魔搭社区、知乎等存在签名/反爬/登录限制的平台，严格标注为 C 类「手动访问」，提供快捷入口与本地外链收藏功能，绝不绕过限制。
            </li>
            <li>
              <strong>刷新机制说明</strong>：页面顶部的刷新按钮仅重新拉取 GitHub Pages 上最新发布的静态 JSON 数据；如需立即执行新一轮全网采集，请在 GitHub 仓库的 Actions 页面手动触发工作流。
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200/80 bg-white p-5 space-y-2.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>隐私、安全与版权声明</span>
          </h2>
          <ul className="list-disc space-y-1.5 pl-4">
            <li>无需注册账号，您的收藏夹、稍后阅读、阅读历史、关注与屏蔽设置全部保存在本机 IndexedDB 与 localStorage 中，绝不会上传至任何服务器或仓库。</li>
            <li>本站仅展示原平台公开的标题与简短摘要，不复制整篇受版权保护的正文内容，所有帖子均提供醒目的「前往原社区查看完整讨论」跳转链接。</li>
            <li>所有外部链接均经过协议校验并以 <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">noopener noreferrer</code> 安全打开，不执行第三方站点的任何脚本。</li>
          </ul>
        </section>
      </div>
    </Layout>
  );
};
