"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useCollectionFollowers, useCollection } from "@/hooks/useCollections";
import { CollectionFollowersList } from "@/components/CollectionFollowersList";
import { ArrowLeft } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function CollectionFollowersPage({ params }: PageProps) {
  return (
    <Suspense fallback={<CollectionFollowersLoading />}>
      <CollectionFollowersContent params={params} />
    </Suspense>
  );
}

function CollectionFollowersContent({ params }: PageProps) {
  const unwrappedParams = React.use(params);
  const [page, setPage] = useState(1);
  const { data: collectionData } = useCollection(unwrappedParams.id);
  const { data: followersData, isPending, error } = useCollectionFollowers(
    unwrappedParams.id,
    20,
    page
  );

  const collection = collectionData?.data?.collection;
  const followers = followersData?.data || [];
  const pagination = followersData?.pagination || {};
  const hasMore = (pagination.page || 1) < (pagination.pages || 1);
  const total = pagination.total || 0;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Back Link */}
      <Link
        href={`/collections/${unwrappedParams.id}`}
        className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Collection
      </Link>

      {/* Header */}
      {collection && (
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">{collection.title}</h1>
          <p className="text-gray-600 mt-2">
            {total.toLocaleString()} {total === 1 ? "follower" : "followers"}
          </p>
        </div>
      )}

      {/* Followers List */}
      {isPending ? (
        <CollectionFollowersLoading />
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <p className="text-red-700 font-semibold">Failed to load followers</p>
        </div>
      ) : (
        <>
          <CollectionFollowersList
            followers={followers}
            total={total}
            hasMore={hasMore}
            onLoadMore={() => setPage((prev) => prev + 1)}
          />

          {/* Pagination */}
          {pagination.pages && pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-900 hover:bg-gray-50 disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-sm text-gray-600">
                Page {page} of {pagination.pages}
              </span>
              <button
                onClick={() => setPage(Math.min(pagination.pages, page + 1))}
                disabled={page === pagination.pages}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-900 hover:bg-gray-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function CollectionFollowersLoading() {
  return (
    <div className="space-y-4">
      {[...Array(5)].map((_, i) => (
        <Skeleton key={i} className="h-12" />
      ))}
    </div>
  );
}
