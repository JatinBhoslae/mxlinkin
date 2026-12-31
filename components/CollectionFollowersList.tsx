"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Loader } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";

interface Follower {
  id: string;
  name: string;
  image?: string;
}

interface CollectionFollowersListProps {
  followers: Follower[];
  total: number;
  isLoading?: boolean;
  onLoadMore?: () => void;
  hasMore?: boolean;
}

export function CollectionFollowersList({
  followers,
  total,
  isLoading = false,
  onLoadMore,
  hasMore = false,
}: CollectionFollowersListProps) {
  if (isLoading && followers.length === 0) {
    return (
      <div className="space-y-2">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-12" />
        ))}
      </div>
    );
  }

  if (followers.length === 0) {
    return (
      <div className="text-center py-8 bg-gray-50 rounded-lg">
        <p className="text-gray-600">No followers yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {followers.map((follower) => (
        <Link
          key={follower.id}
          href={`/profile/${follower.id}`}
          className="p-3 rounded-lg border border-gray-200 hover:border-gray-300 flex items-center gap-3 transition-colors hover:bg-gray-50"
        >
          {follower.image && (
            <Image
              src={follower.image}
              alt={follower.name}
              width={48}
              height={48}
              className="w-12 h-12 rounded-full object-cover"
            />
          )}
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-gray-900 truncate">{follower.name}</p>
          </div>
        </Link>
      ))}

      {hasMore && (
        <div className="flex justify-center pt-4">
          <button
            onClick={onLoadMore}
            disabled={isLoading}
            className="px-6 py-2 rounded-lg border border-gray-300 text-gray-900 font-medium hover:bg-gray-50 disabled:opacity-50 flex items-center gap-2"
          >
            {isLoading && <Loader className="w-4 h-4 animate-spin" />}
            Load More
          </button>
        </div>
      )}

      <div className="text-center text-sm text-gray-500 py-4">
        Showing {followers.length} of {total} followers
      </div>
    </div>
  );
}
