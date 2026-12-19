import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bookmark, Clock, ExternalLink, Eye, MessageSquare, ThumbsUp } from 'lucide-react';
import type { Post } from '@/types';
import { useApp } from '@/stores/AppContext';
import { CATEGORY_LABELS, formatCompactNumber, formatRelativeTime, isSafeExternalUrl } from '@/utils/format';

interface PostItemProps {
  post: Post;
  scrollKey?: string;
}

export const PostItem: React.FC<PostItemProps> = ({ post, scrollKey }) => {
  const {
    dataset,
    readIdSet,
    bookmarkIdSet,
    readLaterIdSet,
    toggleBookmark,
    toggleReadLater,
    saveScrollPosition,
  } = useApp();
  const location = useLocation();

  const isRead = readIdSet.has(post.id);
  const isBookmarked = bookmarkIdSet.has(post.id);
  const isReadLater = readLaterIdSet.has(post.id);

  const sourceColor =
    dataset?.sourcesPayload.sources.find((s) => s.id === post.sourceId)?.color || '#2563eb';

  const handleOpenDetail = () => {
    const key = scrollKey || `${location.pathname}${location.search}`;
    saveScrollPosition(key, window.scrollY);
  };

  return (
    <article className="group border-b border-slate-200/80 bg-white px-4 py-3.5 transition-colors hover:bg-slate-50/70 dark:border-slate-800/80 dark:bg-slate-900 dark:hover:bg-slate-800/40 first:rounded-t-xl last:rounded-b-xl last:border-b-0">
      {/* Meta row: source badge + author + real published time */}
      <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
          <span
            className="h-2 w-2 rounded-full shrink-0"
            style={{ backgroundColor: sourceColor }}
          />
          <span>{post.sourceName}</span>
        </span>

        {post.author && (
          <>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span className="truncate max-w-[140px]">{post.author}</span>
          </>
        )}

        <span className="text-slate-300 dark:text-slate-700">·</span>
        <time dateTime={post.publishedAt} title={new Date(post.publishedAt).toLocaleString('zh-CN')}>
          {formatRelativeTime(post.publishedAt)}
        </time>

        {post.category && CATEGORY_LABELS[post.category] && (
          <span className="ml-auto rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {CATEGORY_LABELS[post.category]}
          </span>
        )}
      </div>

      {/* Title */}
      <h3 className="mb-1.5 text-[15px] sm:text-base font-semibold leading-snug">
        <Link
          to={`/post/${encodeURIComponent(post.id)}`}
          onClick={handleOpenDetail}
          className={`block transition-colors group-hover:text-blue-600 dark:group-hover:text-blue-400 ${
            isRead
              ? 'text-slate-500 dark:text-slate-400'
              : 'text-slate-900 dark:text-slate-100'
          }`}
        >
          {post.title}
        </Link>
      </h3>

      {/* Excerpt summary */}
      {post.summary && (
        <p className="mb-2.5 line-clamp-2 text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">
          {post.summary}
        </p>
      )}

      {/* Footer row: tags + real engagement + actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {post.tags.slice(0, 4).map((tag) => (
            <Link
              key={tag}
              to={`/search?q=${encodeURIComponent(tag)}`}
              className="rounded border border-slate-200/80 bg-slate-50 px-1.5 py-0.5 text-[11px] text-slate-600 hover:border-blue-300 hover:text-blue-700 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-blue-500"
            >
              #{tag}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          {/* Show ONLY genuine engagement metrics from source */}
          {typeof post.likes === 'number' && (
            <span className="inline-flex items-center gap-1" title="原平台点赞/推荐数">
              <ThumbsUp className="h-3.5 w-3.5" />
              <span>{formatCompactNumber(post.likes)}</span>
            </span>
          )}
          {typeof post.replies === 'number' && (
            <span className="inline-flex items-center gap-1" title="原平台回复/评论数">
              <MessageSquare className="h-3.5 w-3.5" />
              <span>{formatCompactNumber(post.replies)}</span>
            </span>
          )}
          {typeof post.views === 'number' && (
            <span className="hidden sm:inline-flex items-center gap-1" title="原平台浏览量">
              <Eye className="h-3.5 w-3.5" />
              <span>{formatCompactNumber(post.views)}</span>
            </span>
          )}

          <div className="flex items-center gap-1 border-l border-slate-200 pl-2 dark:border-slate-800">
            <button
              type="button"
              onClick={() => void toggleBookmark(post)}
              aria-label={isBookmarked ? '取消收藏' : '收藏帖子'}
              title={isBookmarked ? '取消收藏' : '收藏帖子'}
              className={`rounded p-1.5 transition-colors ${
                isBookmarked
                  ? 'text-blue-600 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-400'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => void toggleReadLater(post)}
              aria-label={isReadLater ? '移出稍后阅读' : '加入稍后阅读'}
              title={isReadLater ? '移出稍后阅读' : '加入稍后阅读'}
              className={`rounded p-1.5 transition-colors ${
                isReadLater
                  ? 'text-amber-600 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-400'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
            </button>

            {isSafeExternalUrl(post.originalUrl) && (
              <a
                href={post.originalUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="前往原社区查看"
                title="前往原社区查看原文"
                className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800 dark:hover:text-blue-400"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
