import React, { useState } from 'react';
import {
  Search,
  PlusCircle,
  Flag,
  Trash2,
  CheckCircle,
  AlertCircle,
  Pin,
  Send,
  X,
  ChevronDown,
  ChevronUp,
  MessageSquare,
} from 'lucide-react';
import { ForumPost, StreamWatchTeam } from '../types.ts';
import {
  filterForumPosts,
  createForumPost,
  addForumReply,
  flagForumPost,
  deleteForumPost,
  dismissPostFlag,
  FORUM_TAG_OPTIONS,
} from '../utils/dashboardLogic.ts';
import { EditableBlock } from './EditableBlock.tsx';

interface DiscussionForumProps {
  posts: ForumPost[];
  isCoordinatorMode: boolean;
  onUpdatePosts: (updatedPosts: ForumPost[]) => void;
}

export const DiscussionForum: React.FC<DiscussionForumProps> = ({
  posts,
  isCoordinatorMode,
  onUpdatePosts,
}) => {
  // Filters
  const [teamFilter, setTeamFilter] = useState<string>('All');
  const [tagFilter, setTagFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showMoreOptions, setShowMoreOptions] = useState<boolean>(false);

  // Collapsible replies per post
  const [expandedPostIds, setExpandedPostIds] = useState<Record<string, boolean>>({});

  // Modals / forms
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [flaggingPostId, setFlaggingPostId] = useState<string | null>(null);
  const [flagReason, setFlagReason] = useState<string>('');
  const [flagNotification, setFlagNotification] = useState<string | null>(null);

  // New post state
  const [newTitle, setNewTitle] = useState<string>('');
  const [newContent, setNewContent] = useState<string>('');
  const [newAuthor, setNewAuthor] = useState<string>('');
  const [newTeam, setNewTeam] = useState<StreamWatchTeam>('Chemical Action Team');
  const [newTag, setNewTag] = useState<string>('Sampling procedures');

  // Active reply form states
  const [replyTexts, setReplyTexts] = useState<Record<string, string>>({});
  const [replyAuthors, setReplyAuthors] = useState<Record<string, string>>({});

  const filteredPosts = filterForumPosts(posts, teamFilter, tagFilter, searchQuery);
  const flaggedPosts = posts.filter((p) => p.isFlagged);

  const togglePostReplies = (postId: string) => {
    setExpandedPostIds((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;

    const updated = createForumPost(posts, {
      title: newTitle.trim(),
      content: newContent.trim(),
      authorName: newAuthor.trim() || 'Volunteer',
      authorTeam: newTeam,
      tags: [newTag || 'General'],
    });

    onUpdatePosts(updated);
    setNewTitle('');
    setNewContent('');
    setNewAuthor('');
    setShowCreateModal(false);
  };

  const handleSendReply = (postId: string) => {
    const text = replyTexts[postId];
    if (!text || !text.trim()) return;

    const author = replyAuthors[postId] || (isCoordinatorMode ? 'Jian (Coordinator)' : 'Volunteer');
    const role = isCoordinatorMode ? 'StreamWatch Coordinator' : 'StreamWatch Volunteer';

    const updated = addForumReply(posts, postId, {
      authorName: author.trim(),
      authorRole: role,
      content: text.trim(),
    });

    onUpdatePosts(updated);
    setReplyTexts((prev) => ({ ...prev, [postId]: '' }));
  };

  const handleConfirmFlag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!flaggingPostId) return;

    const updated = flagForumPost(posts, flaggingPostId, flagReason.trim());
    onUpdatePosts(updated);
    setFlaggingPostId(null);
    setFlagReason('');
    setFlagNotification('Post reported to Jian Smith for review.');
    setTimeout(() => setFlagNotification(null), 5000);
  };

  const handleDeletePost = (postId: string) => {
    const updated = deleteForumPost(posts, postId);
    onUpdatePosts(updated);
  };

  const handleDismissFlag = (postId: string) => {
    const updated = dismissPostFlag(posts, postId);
    onUpdatePosts(updated);
  };

  return (
    <div className="space-y-5">
      {/* Simple Top Card with 3 Controls */}
      <div className="bg-white rounded-2xl border border-[#9ACDED]/80 p-5 sm:p-6 shadow-2xs space-y-4">
        <div>
          <EditableBlock
            blockKey="forum_title"
            as="h2"
            className="text-2xl sm:text-3xl font-extrabold text-[#0A1118]"
            defaultText="Volunteer Forum"
          />
          <EditableBlock
            blockKey="forum_subtitle"
            as="p"
            className="text-base text-slate-600 mt-1 leading-relaxed"
            defaultText="Ask questions, share stream updates, and connect with Jian."
          />
        </div>

        {/* 3 Clean Front-Page Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="min-h-[48px] flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1077BF] hover:bg-[#0B5990] text-white rounded-xl text-base font-bold shadow-xs transition-colors whitespace-nowrap"
          >
            <PlusCircle className="w-5 h-5 shrink-0" />
            <span>New Post</span>
          </button>

          <div>
            <label
              htmlFor="forum-team-select"
              className="block text-sm font-bold text-[#083D63] mb-1"
            >
              Filter Team
            </label>
            <select
              id="forum-team-select"
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
              className="w-full min-h-[48px] px-3.5 py-2 text-base font-semibold bg-[#EDF7FD] border border-[#9ACDED] rounded-xl text-[#0A1118] focus:ring-2 focus:ring-[#1077BF]"
            >
              <option value="All">All Teams</option>
              <option value="Chemical Action Team">Chemical (CAT)</option>
              <option value="Biological Action Team">Biological (BAT)</option>
              <option value="Bacterial Action Team">Bacterial (BACT)</option>
            </select>
          </div>

          <button
            type="button"
            aria-expanded={showMoreOptions}
            onClick={() => setShowMoreOptions((prev) => !prev)}
            className={`min-h-[48px] px-4 py-2 rounded-xl border text-base font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              showMoreOptions
                ? 'bg-[#0A1118] text-white border-[#0A1118]'
                : 'bg-white hover:bg-[#EDF7FD] text-[#083D63] border-[#9ACDED]'
            }`}
          >
            <Search className="w-4 h-4 shrink-0" />
            <span>{showMoreOptions ? 'Hide Search & Safety' : 'Search & Safety Note'}</span>
          </button>
        </div>

        {/* Collapsible Search, Topic & Safety Callout */}
        {showMoreOptions && (
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="relative">
                <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#1077BF]" />
                <input
                  type="text"
                  placeholder="Search topics or creeks..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full min-h-[48px] pl-11 pr-4 py-2 text-base border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#1077BF]"
                />
              </div>

              <select
                aria-label="Filter by topic"
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
                className="w-full min-h-[48px] px-3.5 py-2 text-base font-semibold border border-slate-300 rounded-xl bg-white text-[#0A1118] focus:ring-2 focus:ring-[#1077BF]"
              >
                <option value="All">All Topics</option>
                {FORUM_TAG_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-sm sm:text-base text-amber-950 flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <EditableBlock
                blockKey="forum_safety_notice"
                defaultText="Urgent safety issue? Do not wait for a forum reply—call or email Jian Smith right away."
              />
            </div>
          </div>
        )}
      </div>

      {/* Flag notification banner */}
      {flagNotification && (
        <div className="p-4 bg-amber-50 border border-amber-300 text-amber-950 rounded-xl text-base flex items-center justify-between">
          <span>{flagNotification}</span>
          <button
            type="button"
            onClick={() => setFlagNotification(null)}
            className="text-amber-900 font-bold p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Coordinator Flagged Posts Banner */}
      {isCoordinatorMode && flaggedPosts.length > 0 && (
        <div className="p-4 bg-rose-50 border border-rose-300 rounded-xl text-base text-rose-950 flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 text-rose-700 shrink-0" />
          <span>
            <strong>Moderator:</strong> {flaggedPosts.length} flagged post(s) below for review.
          </span>
        </div>
      )}

      {/* Posts List */}
      <div className="space-y-4">
        {filteredPosts.map((post) => {
          const isExpanded = !!expandedPostIds[post.id];
          return (
            <article
              key={post.id}
              className={`bg-white rounded-2xl border p-5 sm:p-6 shadow-2xs space-y-3 ${
                post.isPinned
                  ? 'border-[#1077BF] bg-[#EDF7FD]/35'
                  : post.isFlagged
                  ? 'border-rose-300 bg-rose-50/20'
                  : 'border-[#9ACDED]/75'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap text-sm text-slate-600">
                    {post.isPinned && (
                      <span className="inline-flex items-center gap-1 font-bold text-[#2C5E0C]">
                        <Pin className="w-4 h-4 text-[#428915]" />
                        Pinned ·
                      </span>
                    )}
                    {post.isFlagged && (
                      <span className="font-bold text-rose-800">Flagged ·</span>
                    )}
                    <span className="font-semibold text-[#0B5990]">
                      {post.authorTeam.replace(' Action Team', '')}
                    </span>
                    <span>· {post.authorName}</span>
                    <span className="tabular-nums text-slate-500">· {post.timestamp}</span>
                  </div>

                  <h3 className="text-lg sm:text-xl font-bold text-[#0A1118]">{post.title}</h3>
                </div>

                {isCoordinatorMode && (
                  <div className="flex items-center gap-2 shrink-0">
                    {post.isFlagged && (
                      <button
                        type="button"
                        onClick={() => handleDismissFlag(post.id)}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#EEF9E5] text-[#2C5E0C] border border-[#6FC934] text-sm font-bold flex items-center gap-1"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>Keep</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeletePost(post.id)}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl bg-rose-50 text-rose-800 border border-rose-300 text-sm font-bold flex items-center gap-1"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Remove</span>
                    </button>
                  </div>
                )}
              </div>

              <p className="text-base text-slate-800 leading-relaxed whitespace-pre-line">
                {post.content}
              </p>

              {/* Collapsible Replies Toggle + Report */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => togglePostReplies(post.id)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EDF7FD] hover:bg-[#DFF1FB] border border-[#9ACDED] text-[#083D63] text-base font-bold flex items-center gap-2 transition-colors"
                >
                  <MessageSquare className="w-4 h-4 text-[#1077BF]" />
                  <span>
                    {isExpanded
                      ? 'Hide Replies'
                      : `Replies (${post.replies.length})`}
                  </span>
                  {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>

                {!isCoordinatorMode && (
                  <button
                    type="button"
                    onClick={() => setFlaggingPostId(post.id)}
                    className="min-h-[44px] px-3 py-2 text-sm font-semibold text-slate-600 hover:text-rose-700 flex items-center gap-1.5 rounded-xl hover:bg-rose-50"
                  >
                    <Flag className="w-4 h-4" />
                    <span>Report</span>
                  </button>
                )}
              </div>

              {/* Expanded Replies & Reply Form */}
              {isExpanded && (
                <div className="pt-3 space-y-3">
                  {post.replies.length > 0 && (
                    <div className="space-y-2.5 pl-3 sm:pl-4 border-l-2 border-[#9ACDED]">
                      {post.replies.map((reply) => (
                        <div
                          key={reply.id}
                          className={`p-3.5 rounded-xl text-base space-y-1 border ${
                            reply.authorRole?.includes('Coordinator')
                              ? 'bg-[#EDF7FD] border-[#9ACDED]'
                              : 'bg-[#F5FAFE] border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <span className="font-bold text-[#0A1118]">
                              {reply.authorName}
                              {reply.authorRole?.includes('Coordinator') ? ' · Coordinator' : ''}
                            </span>
                            <span className="text-slate-500 tabular-nums">{reply.timestamp}</span>
                          </div>
                          <p className="text-slate-800 leading-relaxed">{reply.content}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Reply Input Box */}
                  <div className="bg-[#EDF7FD]/70 p-4 rounded-xl border border-[#9ACDED] space-y-3">
                    <input
                      type="text"
                      maxLength={120}
                      placeholder="Your First Name (e.g. David)"
                      value={replyAuthors[post.id] || ''}
                      onChange={(e) =>
                        setReplyAuthors((prev) => ({
                          ...prev,
                          [post.id]: e.target.value,
                        }))
                      }
                      className="w-full sm:w-64 min-h-[44px] px-3.5 py-2 text-base border border-[#9ACDED] rounded-xl bg-white focus:ring-2 focus:ring-[#1077BF]"
                    />
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <textarea
                        rows={2}
                        maxLength={4000}
                        placeholder="Write your reply..."
                        value={replyTexts[post.id] || ''}
                        onChange={(e) =>
                          setReplyTexts((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }))
                        }
                        className="flex-1 p-3 text-base border border-[#9ACDED] rounded-xl bg-white focus:ring-2 focus:ring-[#1077BF]"
                      />
                      <button
                        type="button"
                        onClick={() => handleSendReply(post.id)}
                        className="min-h-[48px] px-5 py-2 bg-[#1077BF] hover:bg-[#0B5990] text-white text-base font-bold rounded-xl flex items-center justify-center gap-2 self-end transition-colors whitespace-nowrap"
                      >
                        <Send className="w-4 h-4" />
                        <span>Send Reply</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </article>
          );
        })}

        {filteredPosts.length === 0 && (
          <div className="text-center py-10 bg-white rounded-2xl border border-[#9ACDED]/70 p-6 space-y-3">
            <p className="text-slate-600 text-base">No posts match your filter.</p>
            <button
              type="button"
              onClick={() => {
                setTeamFilter('All');
                setTagFilter('All');
                setSearchQuery('');
              }}
              className="min-h-[44px] px-5 py-2 bg-[#1077BF] hover:bg-[#0B5990] text-white rounded-xl text-base font-bold"
            >
              Show All Posts
            </button>
          </div>
        )}
      </div>

      {/* CREATE POST MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-[#0A1118]/70 z-50 flex items-center justify-center p-4 backdrop-blur-2xs">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full border border-[#9ACDED] overflow-hidden">
            <div className="bg-[#0A1118] text-white px-5 py-4 flex items-center justify-between border-b border-[#1077BF]/50">
              <h3 className="font-bold text-lg">Create New Post</h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowCreateModal(false)}
                className="text-slate-300 hover:text-white p-1"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-bold text-[#083D63] mb-1">Title</label>
                <input
                  type="text"
                  required
                  maxLength={200}
                  placeholder="e.g. Stony Brook water check"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 py-2 border border-slate-300 rounded-xl text-base focus:ring-2 focus:ring-[#1077BF]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-bold text-[#083D63] mb-1">Your First Name</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    placeholder="e.g. Marcus T."
                    value={newAuthor}
                    onChange={(e) => setNewAuthor(e.target.value)}
                    className="w-full min-h-[48px] px-3.5 py-2 border border-slate-300 rounded-xl text-base focus:ring-2 focus:ring-[#1077BF]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#083D63] mb-1">Your Team</label>
                  <select
                    value={newTeam}
                    onChange={(e) => setNewTeam(e.target.value as StreamWatchTeam)}
                    className="w-full min-h-[48px] px-3.5 py-2 border border-slate-300 rounded-xl text-base bg-white focus:ring-2 focus:ring-[#1077BF]"
                  >
                    <option value="Chemical Action Team">Chemical (CAT)</option>
                    <option value="Biological Action Team">Biological (BAT)</option>
                    <option value="Bacterial Action Team">Bacterial (BACT)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#083D63] mb-1">Topic</label>
                <select
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 py-2 border border-slate-300 rounded-xl text-base bg-white focus:ring-2 focus:ring-[#1077BF]"
                >
                  {FORUM_TAG_OPTIONS.map((tag) => (
                    <option key={tag} value={tag}>
                      {tag}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#083D63] mb-1">Message</label>
                <textarea
                  required
                  rows={4}
                  maxLength={4000}
                  placeholder="Write your question or stream update..."
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-base focus:ring-2 focus:ring-[#1077BF]"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="min-h-[44px] px-5 py-2 border border-slate-300 rounded-xl text-base font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 bg-[#1077BF] hover:bg-[#0B5990] text-white rounded-xl text-base font-bold"
                >
                  Publish Post
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REPORT / FLAG POST MODAL */}
      {flaggingPostId && (
        <div className="fixed inset-0 bg-[#0A1118]/70 z-50 flex items-center justify-center p-4 backdrop-blur-2xs">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full border border-slate-200 overflow-hidden">
            <div className="bg-rose-900 text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flag className="w-5 h-5 text-rose-200" />
                <h3 className="font-bold text-lg">Report Post to Jian</h3>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setFlaggingPostId(null)}
                className="text-rose-200 hover:text-white p-1"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleConfirmFlag} className="p-5 space-y-4">
              <p className="text-base text-slate-700 leading-relaxed">
                Why does this post need coordinator review?
              </p>

              <textarea
                required
                rows={3}
                maxLength={500}
                placeholder="Reason for reporting..."
                value={flagReason}
                onChange={(e) => setFlagReason(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-base focus:ring-2 focus:ring-rose-500"
              />

              <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setFlaggingPostId(null)}
                  className="min-h-[44px] px-4 py-2 border border-slate-300 rounded-xl text-base font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-base font-bold"
                >
                  Send Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
