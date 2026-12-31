"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, MoreVertical, Edit2, Trash2 } from "lucide-react";
import { useFollowCollection, useDeleteCollection } from "@/hooks/useCollections";
import { Modal } from "@/components/ui/Modal";

interface CollectionHeaderProps {
  id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  topic: string;
  curator: {
    id: string;
    name: string;
    image?: string;
  };
  followersCount: number;
  postsCount: number;
  isFollowing?: boolean;
  isOwner?: boolean;
  onEdit?: () => void;
}

export function CollectionHeader({
  id,
  title,
  description,
  imageUrl,
  topic,
  curator,
  followersCount,
  postsCount,
  isFollowing = false,
  isOwner = false,
  onEdit,
}: CollectionHeaderProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [localIsFollowing, setLocalIsFollowing] = useState(isFollowing);
  const { follow, unfollow, isLoading: followLoading } = useFollowCollection(id);
  const { mutate: deleteCollection } = useDeleteCollection(id);

  const handleFollow = async () => {
    try {
      if (localIsFollowing) {
        await unfollow();
        setLocalIsFollowing(false);
      } else {
        await follow();
        setLocalIsFollowing(true);
      }
    } catch (error) {
      console.error("Error following collection:", error);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteCollection();
    } catch (error) {
      console.error("Error deleting collection:", error);
    } finally {
      setShowDeleteModal(false);
    }
  };

  return (
    <div className="bg-white border-b border-gray-200">
      {/* Cover Image */}
      {imageUrl && (
        <div className="relative w-full h-64 bg-gray-100">
          <Image
            src={imageUrl}
            alt={title}
            fill
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        </div>
      )}

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Topic Badge */}
        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800 mb-3">
          {topic}
        </span>

        {/* Title */}
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{title}</h1>

        {/* Description */}
        {description && (
          <p className="text-gray-600 text-base mb-4 max-w-2xl">{description}</p>
        )}

        {/* Meta Info Row */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-8">
            {/* Curator */}
            <Link href={`/profile/${curator.id}`}>
              <div className="flex items-center gap-3 hover:opacity-70 transition-opacity">
                {curator.image && (
                  <Image
                    src={curator.image}
                    alt={curator.name}
                    width={48}
                    height={48}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                )}
                <div>
                  <p className="text-sm text-gray-500">Curated by</p>
                  <p className="font-semibold text-gray-900">{curator.name}</p>
                </div>
              </div>
            </Link>

            {/* Stats */}
            <div className="flex gap-6">
              <div>
                <p className="text-sm text-gray-500">Followers</p>
                <p className="text-xl font-bold text-gray-900">
                  {followersCount.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Posts</p>
                <p className="text-xl font-bold text-gray-900">
                  {postsCount.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {!isOwner && (
              <button
                onClick={handleFollow}
                disabled={followLoading}
                className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
                  localIsFollowing
                    ? "bg-gray-100 text-gray-900 hover:bg-gray-200"
                    : "bg-blue-600 text-white hover:bg-blue-700"
                } disabled:opacity-50`}
              >
                <Heart
                  className="w-5 h-5"
                  fill={localIsFollowing ? "currentColor" : "none"}
                />
                {localIsFollowing ? "Following" : "Follow"}
              </button>
            )}

            {isOwner && (
              <div className="relative">
                <button
                  onClick={() => setShowMenu(!showMenu)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <MoreVertical className="w-5 h-5" />
                </button>

                {showMenu && (
                  <div className="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-20">
                    <button
                      onClick={() => {
                        onEdit?.();
                        setShowMenu(false);
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center gap-2 text-gray-700 font-medium border-b border-gray-100"
                    >
                      <Edit2 className="w-4 h-4" />
                      Edit Collection
                    </button>
                    <button
                      onClick={() => {
                        setShowDeleteModal(true);
                        setShowMenu(false);
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center gap-2 text-red-600 font-medium"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete Collection
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete collection"
        size="sm"
      >
        <p className="text-sm text-gray-700 mb-4">Are you sure you want to delete this collection?</p>
        <div className="flex justify-end gap-2">
          <button
            onClick={() => setShowDeleteModal(false)}
            className="px-3 py-2 text-sm rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleDelete}
            className="px-3 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700"
          >
            Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}
