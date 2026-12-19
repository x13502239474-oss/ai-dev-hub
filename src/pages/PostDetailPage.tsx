import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  MessageSquare,
  ThumbsUp,
} from 'lucide-react';
import { Layout } from '@/components/Layout';
import { useApp } from '@/stores/AppContext';
import {
  CATEGORY_LABELS,
  formatCompactNumber,
  formatLocalDateTime,
  formatRelativeTime,
  isSafeExternalUrl,
} from '@/utils/format';

export const PostDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    allPosts,
    bookmarks,
    bookmarkIdSet,
    readLaterIdSet,
    allFolders,
    toggleBookmark,
    updateBookmarkMeta,
    toggleReadLater,
    markAsRead,
  } = useApp();

  const decodedId = id ? decodeURIComponent(id) : '';
  const post = useMemo(() => allPosts.find((p) => p.id === decodedId), [allPosts, decodedId]);
  const bookmarkRecord = useMemo(
    () => bookmarks.find((b) => b.id === decodedId),
    [bookmarks, decodedId]
  );

  const [folder, setFolder] = useState(bookmarkRecord?.folder || allFolders[0] || 'AI 编程工具');
  const [note, setNote] = useState(bookmarkRecord?.note || '');
  const [copied, setCopied] = useState(false);
  const [savedNoteMsg, setSavedNoteMsg] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [decodedId]);

  useEffect(() => {
    if (post) {
      void markAsRead(post);
    }
  }, [post, markAsRead]);

  useEffect(() => {
    if (bookmarkRecord) {
      setFolder(bookmarkRecord.folder);
      setNote(bookmarkRecord.note);
    }
  }, [bookmarkRecord]);

  const relatedPosts = useMemo(() => {
    if (!post) return [];
    return allPosts
      .filter((p) => p.id !== post.id)
      .map((p) => {
        let overlap = 0;
        for (const t of p.tools) if (post.tools.includes(t)) overlap += 3;
        for (const m of p.models) if (post.models.includes(m)) overlap += 2;
        for (const tag of p.tags) if (post.tags.includes(tag)) overlap += 1;
        if (p.category === post.category) overlap += 1;
        return { post: p, overlap };
      })
      .filter((x) => x.overlap > 0)
      .sort((a, b) => b.overlap - a.overlap)
      .slice(0, 5)
      .map((x) => x.post);
  }, [allPosts, post]);

  const activeItem = post || bookmarkRecord;

  const handleCopyUrl = async () => {
    if (!activeItem) return;
    try {
      await navigator.clipboard.writeText(activeItem.originalUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be restricted
    }
  };

  if (!activeItem) {
    return (
      <Layout>
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <h1 className="mb-2 text-base font-semibold">未找到该帖子</h1>
          <p className="mb-4 text-xs text-slate-500">
            该帖子可能已超过 30 天保留周期被清理；已收藏的帖子会永久保存在本地收藏夹中。
          </p>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            返回上一页
          </button>
        </div>
      </Layout>
    );
  }

  const isBookmarked = bookmarkIdSet.has(activeItem.id);
  const isReadLater = readLaterIdSet.has(activeItem.id);

  return (
    <Layout>
      {/* Top sticky back bar */}
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>返回列表</span>
        </button>

        <button
          type="button"
          onClick={() => void handleCopyUrl()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? '已复制原文链接' : '复制原文链接'}</span>
        </button>
      </div>

      {/* Main Post Detail Card */}
      <article className="rounded-xl border border-slate-200/80 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="rounded-md bg-blue-50 px-2 py-0.5 font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
            {activeItem.sourceName}
          </span>
          {activeItem.author && <span>作者：{activeItem.author}</span>}
          <span>·</span>
          <time dateTime={activeItem.publishedAt}>
            发布于 {formatLocalDateTime(activeItem.publishedAt)}（{formatRelativeTime(activeItem.publishedAt)}）
          </time>
          {post?.category && CATEGORY_LABELS[post.category] && (
            <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {CATEGORY_LABELS[post.category]}
            </span>
          )}
        </div>

        <h1 className="mb-4 text-lg sm:text-xl font-bold leading-snug text-slate-900 dark:text-white">
          {activeItem.title}
        </h1>

        {/* Real engagement metrics if provided */}
        {post && (post.likes !== null || post.replies !== null || post.views !== null) && (
          <div className="mb-4 flex flex-wrap items-center gap-4 border-y border-slate-100 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
            {typeof post.likes === 'number' && (
              <span className="inline-flex items-center gap-1.5">
                <ThumbsUp className="h-3.5 w-3.5" /> 点赞 {formatCompactNumber(post.likes)}
              </span>
            )}
            {typeof post.replies === 'number' && (
              <span className="inline-flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5" /> 回复 {formatCompactNumber(post.replies)}
              </span>
            )}
            {typeof post.views === 'number' && (
              <span className="inline-flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5" /> 浏览 {formatCompactNumber(post.views)}
              </span>
            )}
          </div>
        )}

        {/* Copyright-respecting summary */}
        <div className="mb-5 rounded-lg bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 dark:bg-slate-950/60 dark:text-slate-300">
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            原文摘要（尊重原作者版权，完整正文与评论请前往原社区阅读）
          </div>
          <p>{activeItem.summary || '该来源未提供公开正文摘要，请点击下方按钮前往原社区阅读完整讨论。'}</p>
        </div>

        {/* Tags */}
        {activeItem.tags.length > 0 && (
          <div className="mb-5 flex flex-wrap gap-1.5">
            {activeItem.tags.map((tag) => (
              <Link
                key={tag}
                to={`/search?q=${encodeURIComponent(tag)}`}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                #{tag}
              </Link>
            ))}
          </div>
        )}

        {/* Prominent CTA to original community */}
        <div className="flex flex-wrap items-center gap-2.5">
          {isSafeExternalUrl(activeItem.originalUrl) && (
            <a
              href={activeItem.originalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-blue-700"
            >
              <span>前往原社区查看完整讨论</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          )}

          {post && (
            <>
              <button
                type="button"
                onClick={() => void toggleBookmark(post, folder, note)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2.5 text-sm font-medium ${
                  isBookmarked
                    ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
                <span>{isBookmarked ? '已收藏' : '收藏'}</span>
              </button>

              <button
                type="button"
                onClick={() => void toggleReadLater(post)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2.5 text-sm font-medium ${
                  isReadLater
                    ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                <Clock className="h-4 w-4" />
                <span>{isReadLater ? '已在稍后阅读' : '稍后阅读'}</span>
              </button>
            </>
          )}
        </div>

        {/* Bookmark folder & note editor when bookmarked */}
        {isBookmarked && (
          <div className="mt-5 rounded-lg border border-blue-100 bg-blue-50/40 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
            <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
              收藏分类与个人备注（保存在本地 IndexedDB）
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <select
                value={folder}
                onChange={(e) => setFolder(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                {allFolders.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="写点笔记或踩坑备忘…"
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={() => {
                  void updateBookmarkMeta(activeItem.id, folder, note);
                  setSavedNoteMsg(true);
                  setTimeout(() => setSavedNoteMsg(false), 1500);
                }}
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-blue-600"
              >
                {savedNoteMsg ? '已保存' : '更新备注'}
              </button>
            </div>
          </div>
        )}

        {/* Honest comments notice */}
        <div className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          评论说明：为遵守各社区版权与接口规范，本平台不抓取或伪造评论内容，请点击上方按钮在原社区参与真实回复讨论。
        </div>
      </article>

      {/* Related real posts */}
      {relatedPosts.length > 0 && (
        <section className="mt-4 rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">相关社区讨论</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {relatedPosts.map((rp) => (
              <Link
                key={rp.id}
                to={`/post/${encodeURIComponent(rp.id)}`}
                className="block py-2.5 hover:text-blue-600 dark:hover:text-blue-400"
              >
                <div className="text-sm font-medium leading-snug">{rp.title}</div>
                <div className="mt-1 text-xs text-slate-400">
                  {rp.sourceName} · {formatRelativeTime(rp.publishedAt)}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </Layout>
  );
};
