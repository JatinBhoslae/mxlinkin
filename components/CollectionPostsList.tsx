"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Loader, Trash2 } from "lucide-react";
import { PostCard } from "@/components/PostCard";
import { useRemovePostFromCollection } from "@/hooks/useCollections";
import { Skeleton } from "@/components/Skeleton";
import { Modal } from "@/components/ui/Modal";
import { useSession } from "next-auth/react";

function formatTimeAgo(date: Date): string {
  const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);
  let interval = seconds / 31536000;

  if (interval > 1) return Math.floor(interval) + "y ago";
  interval = seconds / 2592000;
  if (interval > 1) return Math.floor(interval) + "mo ago";
  interval = seconds / 86400;
  if (interval > 1) return Math.floor(interval) + "d ago";
  interval = seconds / 3600;
  if (interval > 1) return Math.floor(interval) + "h ago";
  interval = seconds / 60;
  if (interval > 1) return Math.floor(interval) + "m ago";
  return Math.floor(seconds) + "s ago";
}

interface CollectionPostsListProps {
  collectionId: string;
  posts: any[];
  total: number;
  isOwner?: boolean;
  isLoading?: boolean;
  onLoadMore?: () => void;
  hasMore?: boolean;
}

export function CollectionPostsList({
  collectionId,
  posts,
  total,
  isOwner = false,
  isLoading = false,
  onLoadMore,
  hasMore = false,
}: CollectionPostsListProps) {
  const [localPosts, setLocalPosts] = useState(posts);
  const { data: session } = useSession();
  const currentUserId = session?.user?.id || "";

  if (isLoading && posts.length === 0) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-40" />
        ))}
      </div>
    );
  }

  if (localPosts.length === 0) {
    return (
      <div className="text-center py-12 bg-gray-50 rounded-lg">
        <p className="text-gray-600 text-lg mb-2">No posts in this collection yet</p>
        <p className="text-gray-500 text-sm">
          {isOwner ? "Start adding posts to this collection" : "Check back later for posts"}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {localPosts.map((post) => (
        <div key={post.id} className="relative">
          <PostCard post={post} currentUserId={currentUserId} formatTimeAgo={formatTimeAgo} />
          {isOwner && (
            <RemovePostButton
              collectionId={collectionId}
              postId={post.id}
              onRemove={() => {
                setLocalPosts((prev) => prev.filter((p) => p.id !== post.id));
              }}
            />
          )}
        </div>
      ))}

      {hasMore && (
        <div className="flex justify-center pt-4">
          <button
            onClick={onLoadMore}
            disabled={isLoading}
            className="px-6 py-2 rounded-lg border border-gray-300 text-gray-900 font-medium hover:bg-gray-50 disabled:opacity-50 flex items-center gap-2"
          >
            {isLoading && <Loader className="w-4 h-4 animate-spin" />}
            Load More Posts
          </button>
        </div>
      )}

      <div className="text-center text-sm text-gray-500 pt-4">
        Showing {localPosts.length} of {total} posts
      </div>
    </div>
  );
}

function RemovePostButton({
  collectionId,
  postId,
  onRemove,
}: {
  collectionId: string;
  postId: string;
  onRemove: () => void;
}) {
  const { mutate, isLoading } = useRemovePostFromCollection(collectionId, postId);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const handleRemove = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    setShowConfirmModal(true);
  };

  const confirmRemove = async () => {
    try {
      await mutate();
      onRemove();
    } catch (error) {
      console.error("Error removing post:", error);
    } finally {
      setShowConfirmModal(false);
    }
  };

  return (
    <>
      <button
        onClick={handleRemove}
        disabled={isLoading}
        className="absolute top-4 right-4 p-2 bg-white border border-gray-200 rounded-lg hover:bg-red-50 hover:border-red-300 text-gray-600 hover:text-red-600 transition-colors disabled:opacity-50"
        title="Remove from collection"
      >
        <Trash2 className="w-4 h-4" />
      </button>
      <Modal
        isOpen={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        title="Remove post"
        size="sm"
      >
        <p className="text-sm text-gray-700 mb-4">Remove this post from the collection?</p>
        <div className="flex justify-end gap-2">
          <button
            onClick={() => setShowConfirmModal(false)}
            className="px-3 py-2 text-sm rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50"
            disabled={isLoading}
          >
            Cancel
          </button>
          <button
            onClick={confirmRemove}
            className="px-3 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
            disabled={isLoading}
          >
            Remove
          </button>
        </div>
      </Modal>
    </>
  );
}
