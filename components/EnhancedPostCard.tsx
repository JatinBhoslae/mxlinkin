// Enhanced Post Card with all interactions
'use client';

// QA remediation: accepted collaborator display.
import { PostCollaborators } from '@/components/PostCollaborators'
import { useEffect, useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Dropdown, DropdownItem, DropdownDivider } from '@/components/ui/Dropdown';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import Link from 'next/link';
import {
  enqueueOfflineAction,
  getOfflineActionByClientId,
  subscribeOfflineQueue,
} from '@/lib/offlineActionQueue'

interface Post {
  id: string;
  content: string;
  createdAt: string;
  visibility?: string;
  author: {
    id: string;
    name: string | null;
    image?: string | null;
    email?: string | null;
    profile?: {
      photoUrl?: string;
      headline?: string;
    };
  };
  reactions: any[];
  comments?: any[];
  _count?: {
    reactions: number;
    comments: number;
  };
  media?: any[];
  hashtags?: string[] | { name: string }[];
}

interface EnhancedPostCardProps {
  post: Post;
  onUpdate?: () => void;
  onDelete?: (postId: string) => void;
  onPostUpdated?: () => Promise<void>;
}

// QA remediation (EnhancedPostCard): accepted collaborator display.
export const EnhancedPostCard = ({ post, onUpdate, onDelete, onPostUpdated }: EnhancedPostCardProps) => {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [isCommenting, setIsCommenting] = useState(false);
  const [reactions, setReactions] = useState(post._count?.reactions || 0);
  const [hasReacted, setHasReacted] = useState(false);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [commentQueueActionId, setCommentQueueActionId] = useState<string | null>(null)
  const [commentQueueState, setCommentQueueState] = useState<'queued' | 'retrying' | 'failed' | null>(null)
  const [commentQueueAttempts, setCommentQueueAttempts] = useState(0)
  const { showToast } = useToast();

  useEffect(() => {
    if (!commentQueueActionId) return

    const applyState = () => {
      const queuedAction = getOfflineActionByClientId(commentQueueActionId)

      if (!queuedAction) {
        setCommentQueueActionId(null)
        setCommentQueueState(null)
        setCommentQueueAttempts(0)
        return
      }

      setCommentQueueState(queuedAction.state)
      setCommentQueueAttempts(queuedAction.attempts)
    }

    applyState()
    return subscribeOfflineQueue(applyState)
  }, [commentQueueActionId])

  const reactionTypes = [
    { type: 'LIKE', emoji: '👍', label: 'Like' },
    { type: 'CELEBRATE', emoji: '🎉', label: 'Celebrate' },
    { type: 'SUPPORT', emoji: '💪', label: 'Support' },
    { type: 'INSIGHTFUL', emoji: '💡', label: 'Insightful' },
    { type: 'CURIOUS', emoji: '🤔', label: 'Curious' },
  ];

  const handleReaction = async (type: string) => {
    try {
      const res = await fetch(`/api/posts/${post.id}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      });

      if (res.ok) {
        setReactions(prev => hasReacted ? prev : prev + 1);
        setHasReacted(true);
        setShowReactionPicker(false);
      }
    } catch (error) {
      showToast('Failed to react', 'error');
    }
  };

  const handleComment = async () => {
    if (!commentText.trim()) return;

    setIsCommenting(true);

    const queuedComment = commentText
    const enqueueComment = () => {
      const clientActionId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
      enqueueOfflineAction({
        type: 'create_comment',
        endpoint: `/api/posts/${post.id}/comments`,
        method: 'POST',
        payload: {
          content: queuedComment,
          clientActionId,
        },
      })
      setCommentQueueActionId(clientActionId)
      setCommentQueueState('queued')
      setCommentQueueAttempts(0)
      setCommentText('')
      showToast('Comment queued offline', 'warning')
    }

    if (!navigator.onLine) {
      enqueueComment()
      setIsCommenting(false)
      return
    }

    try {
      const res = await fetch(`/api/posts/${post.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: queuedComment }),
      });

      if (res.ok) {
        setCommentText('');
        showToast('Comment posted!', 'success');
        onUpdate?.();
      }
    } catch (error) {
      const isNetworkError =
        !navigator.onLine ||
        (error instanceof TypeError && /fetch|network/i.test(error.message))

      if (isNetworkError) {
        enqueueComment()
      } else {
        showToast('Failed to post comment', 'error');
      }
    } finally {
      setIsCommenting(false);
    }
  };

  const handleSave = async () => {
    try {
      await fetch(`/api/feed/${post.id}/save`, { method: 'POST' });
      showToast('Post saved!', 'success');
    } catch (error) {
      showToast('Failed to save post', 'error');
    }
  };

  const handleReport = async () => {
    try {
      await fetch(`/api/feed/${post.id}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'SPAM' }),
      });
      showToast('Post reported', 'success');
    } catch (error) {
      showToast('Failed to report post', 'error');
    }
  };

  const timeAgo = (date: string) => {
    const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);
    
    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
    return new Date(date).toLocaleDateString();
  };

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Header */}
      <div className="p-4 flex items-start justify-between">
        <div className="flex items-start gap-3">
          <Link href={`/profile/${post.author.id}`}>
            <Avatar 
              src={post.author.profile?.photoUrl || post.author.image} 
              alt={post.author.name || 'User'} 
              size="md"
              fallback={post.author.name || 'U'}
            />
          </Link>
          <div>
            <Link href={`/profile/${post.author.id}`}>
              <p className="font-semibold hover:underline">{post.author.name}</p>
            </Link>
              <PostCollaborators postId={post.id} />
            {post.author.profile?.headline && (
              <p className="text-sm text-gray-600">{post.author.profile.headline}</p>
            )}
            <p className="text-xs text-gray-500 flex items-center gap-1">
              {timeAgo(post.createdAt)} • 
              {post.visibility === 'PUBLIC' ? '🌐' : post.visibility === 'CONNECTIONS' ? '👥' : post.visibility === 'PRIVATE' ? '🔒' : '🌐'}
            </p>
          </div>
        </div>

        <Dropdown
          trigger={
            <button className="p-2 hover:bg-gray-100 rounded-full">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
              </svg>
            </button>
          }
        >
          <DropdownItem onClick={handleSave}>
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
            </svg>
            Save post
          </DropdownItem>
          <DropdownDivider />
          <DropdownItem onClick={handleReport} danger>
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            Report post
          </DropdownItem>
        </Dropdown>
      </div>

      {/* Content */}
      <div className="px-4 pb-3">
        <p className="whitespace-pre-wrap">{post.content}</p>
        {post.hashtags && post.hashtags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {post.hashtags.map((tag) => {
              const tagName = typeof tag === 'string' ? tag : tag.name;
              return (
                <Link key={tagName} href={`/feed/hashtag/${tagName}`}>
                  <Badge variant="info">
                    #{tagName}
                  </Badge>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Media */}
      {post.media && post.media.length > 0 && (
        <div className="grid grid-cols-2 gap-1">
          {post.media.map((item: any, index: number) => (
            <img 
              key={index}
              src={item.url} 
              alt="Post media"
              className="w-full h-64 object-cover cursor-pointer"
            />
          ))}
        </div>
      )}

      {/* Stats */}
      <div className="px-4 py-2 flex items-center justify-between text-sm text-gray-600 border-t">
        <button className="hover:underline">{reactions} reactions</button>
        <div className="flex gap-4">
          <button 
            onClick={() => setShowComments(!showComments)}
            className="hover:underline"
          >
            {post._count?.comments || 0} comments
          </button>
        </div>
      </div>

      {/* Actions */}
      <div className="px-4 py-2 border-t flex items-center justify-around">
        <div className="relative">
          <button
            onMouseEnter={() => setShowReactionPicker(true)}
            onMouseLeave={() => setTimeout(() => setShowReactionPicker(false), 200)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-gray-100 ${hasReacted ? 'text-blue-600' : 'text-gray-600'}`}
          >
            <svg className="w-5 h-5" fill={hasReacted ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
            </svg>
            Like
          </button>
          
          {/* Reaction Picker */}
          {showReactionPicker && (
            <div 
              onMouseEnter={() => setShowReactionPicker(true)}
              onMouseLeave={() => setShowReactionPicker(false)}
              className="absolute bottom-full mb-2 left-0 bg-white rounded-full shadow-lg border p-2 flex gap-1"
            >
              {reactionTypes.map((reaction) => (
                <button
                  key={reaction.type}
                  onClick={() => handleReaction(reaction.type)}
                  className="hover:scale-125 transition-transform text-2xl p-1"
                  title={reaction.label}
                >
                  {reaction.emoji}
                </button>
              ))}
            </div>
          )}
        </div>

        <button 
          onClick={() => setShowComments(!showComments)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-gray-100 text-gray-600"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          Comment
        </button>

        <button 
          onClick={() => setShowShareModal(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-gray-100 text-gray-600"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
          </svg>
          Share
        </button>
      </div>

      {/* Comments Section */}
      {showComments && (
        <div className="border-t px-4 py-3 space-y-3 bg-gray-50">
          {/* Comment Input */}
          <div className="flex gap-2">
            <textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Add a comment..."
              className="flex-1 px-3 py-2 border rounded-lg resize-none"
              rows={2}
            />
            <button
              onClick={handleComment}
              disabled={!commentText.trim() || isCommenting}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 h-fit"
            >
              Post
            </button>
          </div>
          {commentQueueState && (
            <p className={`text-xs ${commentQueueState === 'failed' ? 'text-red-600' : 'text-gray-600'}`}>
              {commentQueueState === 'queued' && 'Comment queued offline'}
              {commentQueueState === 'retrying' && `Comment retrying (${commentQueueAttempts})`}
              {commentQueueState === 'failed' && 'Comment failed to sync'}
            </p>
          )}

          {/* Comments List would go here */}
          {post.comments && post.comments.length > 0 && (
            <div className="space-y-3">
              {post.comments.map((comment: any) => (
                <div key={comment.id} className="flex gap-2 bg-white p-3 rounded-lg">
                  <Avatar src={comment.user?.profile?.photoUrl} alt={comment.user?.name} size="sm" />
                  <div className="flex-1">
                    <p className="font-medium text-sm">{comment.user?.name}</p>
                    <p className="text-sm text-gray-700">{comment.content}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Share Modal */}
      <Modal isOpen={showShareModal} onClose={() => setShowShareModal(false)} title="Share post">
        <div className="space-y-3">
          <button className="w-full p-3 text-left hover:bg-gray-100 rounded-lg flex items-center gap-3">
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
              <path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z" />
            </svg>
            Share via message
          </button>
          <button className="w-full p-3 text-left hover:bg-gray-100 rounded-lg flex items-center gap-3">
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
              <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
              <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
            </svg>
            Copy link
          </button>
        </div>
      </Modal>
    </div>
  );
};
