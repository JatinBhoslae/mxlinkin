"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, Users, BookmarkIcon } from "lucide-react";
import { useFollowCollection } from "@/hooks/useCollections";

interface CollectionCardProps {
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
  onFollowChange?: () => void;
}

export function CollectionCard({
  id,
  title,
  description,
  imageUrl,
  topic,
  curator,
  followersCount,
  postsCount,
  isFollowing = false,
  onFollowChange,
}: CollectionCardProps) {
  const { follow, unfollow, isLoading } = useFollowCollection(id);
  const [localIsFollowing, setLocalIsFollowing] = useState(isFollowing);

  const handleFollowClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      if (localIsFollowing) {
        await unfollow();
        setLocalIsFollowing(false);
      } else {
        await follow();
        setLocalIsFollowing(true);
      }
      onFollowChange?.();
    } catch (error) {
      console.error("Error following collection:", error);
    }
  };

  return (
    <Link href={`/collections/${id}`}>
      <div className="bg-white rounded-lg border border-gray-200 hover:border-gray-300 overflow-hidden transition-all hover:shadow-md cursor-pointer h-full flex flex-col">
        {/* Image */}
        {imageUrl && (
          <div className="relative w-full h-40 bg-gray-100">
            <Image
              src={imageUrl}
              alt={title}
              fill
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
          </div>
        )}

        {/* Content */}
        <div className="p-4 flex-1 flex flex-col">
          {/* Topic Badge */}
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 mb-2 w-fit">
            {topic}
          </span>

          {/* Title */}
          <h3 className="font-semibold text-base text-gray-900 mb-2 line-clamp-2">
            {title}
          </h3>

          {/* Description */}
          {description && (
            <p className="text-sm text-gray-600 mb-3 line-clamp-2 flex-shrink-0">
              {description}
            </p>
          )}

          {/* Curator Info */}
          <div className="flex items-center gap-2 mb-3 mt-auto pt-3 border-t border-gray-100">
            {curator.image && (
              <Image
                src={curator.image}
                alt={curator.name}
                width={32}
                height={32}
                className="w-8 h-8 rounded-full object-cover"
              />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-600 font-medium truncate">
                {curator.name}
              </p>
            </div>
          </div>

          {/* Stats Row */}
          <div className="flex items-center justify-between text-xs text-gray-600 mb-3 pb-3 border-b border-gray-100">
            <div className="flex items-center gap-1">
              <Users className="w-4 h-4" />
              <span>{followersCount.toLocaleString()} followers</span>
            </div>
            <div className="flex items-center gap-1">
              <BookmarkIcon className="w-4 h-4" />
              <span>{postsCount} posts</span>
            </div>
          </div>

          {/* Follow Button */}
          <button
            onClick={handleFollowClick}
            disabled={isLoading}
            className={`w-full py-2 px-3 rounded-lg font-medium text-sm transition-colors ${
              localIsFollowing
                ? "bg-gray-100 text-gray-900 hover:bg-gray-200"
                : "bg-blue-50 text-blue-600 hover:bg-blue-100"
            } disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2`}
          >
            <Heart className="w-4 h-4" fill={localIsFollowing ? "currentColor" : "none"} />
            {localIsFollowing ? "Following" : "Follow"}
          </button>
        </div>
      </div>
    </Link>
  );
}
