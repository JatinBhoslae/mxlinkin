"use client";

export const dynamic = 'force-dynamic'

import React, { useState, useEffect } from "react";
import dynamicImport from "next/dynamic";
import { SearchBar } from "@/components/SearchBar";
import { CollectionCard } from "@/components/CollectionCard";
import { Skeleton } from "@/components/Skeleton";

const CollectionCreator = dynamicImport(() => import("@/components/CollectionCreator").then(mod => ({ default: mod.CollectionCreator })), {
  ssr: false,
  loading: () => <div className="w-24 h-10 bg-gray-200 rounded-lg animate-pulse" />
});

interface Collection {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  topic: string;
  curator?: { id?: string; name: string; image?: string };
  followersCount: number;
  postsCount: number;
}

interface CollectionsResponse {
  data: Collection[];
  pagination: { pages: number };
}

export default function CollectionsPage() {
  const [activeTab, setActiveTab] = useState<"trending" | "recommended">("trending");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<CollectionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCollections();
  }, [activeTab, page]);

  const fetchCollections = async () => {
    setLoading(true);
    setError(null);
    try {
      const endpoint = activeTab === "trending" 
        ? `/api/collections/trending?limit=20&page=${page}`
        : `/api/collections?type=recommended&limit=20&page=${page}`;
      
      const res = await fetch(endpoint);
      if (!res.ok) throw new Error("Failed to fetch collections");
      
      const result = await res.json();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load collections");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Collections</h1>
        <p className="text-gray-600">Discover curated collections of posts on topics you care about</p>
      </div>

      <div className="flex items-center gap-4 mb-8">
        <div className="flex-1">
          <SearchBar />
        </div>
        <CollectionCreator />
      </div>

      {/* Tabs */}
      <div className="flex gap-8 border-b border-gray-200 mb-8">
        <button
          onClick={() => {
            setActiveTab("trending");
            setPage(1);
          }}
          className={`pb-4 font-semibold border-b-2 transition-colors ${
            activeTab === "trending"
              ? "text-blue-600 border-blue-600"
              : "text-gray-600 border-transparent hover:text-gray-900"
          }`}
        >
          Trending
        </button>
        <button
          onClick={() => {
            setActiveTab("recommended");
            setPage(1);
          }}
          className={`pb-4 font-semibold border-b-2 transition-colors ${
            activeTab === "recommended"
              ? "text-blue-600 border-blue-600"
              : "text-gray-600 border-transparent hover:text-gray-900"
          }`}
        >
          Recommended
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="gap-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-64 w-full" />
          ))}
        </div>
      ) : error ? (
        <div className="text-center py-12 bg-red-50 rounded-lg">
          <p className="text-red-600 font-medium">Failed to load collections</p>
        </div>
      ) : !data?.data || data.data.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <p className="text-gray-600 text-lg">
            {activeTab === "trending"
              ? "No trending collections yet"
              : "No recommendations available"}
          </p>
          {activeTab === "recommended" && (
            <p className="text-gray-500 text-sm mt-2">Follow collections to get personalized recommendations</p>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.data.map((collection) => (
              <CollectionCard
                key={collection.id}
                id={collection.id}
                title={collection.title}
                description={collection.description}
                imageUrl={collection.imageUrl}
                topic={collection.topic}
                curator={(collection.curator || { id: '', name: 'Unknown', image: undefined }) as any}
                followersCount={collection.followersCount}
                postsCount={collection.postsCount}
              />
            ))}
          </div>

          {data.pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-900 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <div className="flex items-center gap-2">
                {[...Array(Math.min(5, data.pagination.pages))].map((_, i) => {
                  const pageNum = i + 1;
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setPage(pageNum)}
                      className={`w-10 h-10 rounded-lg font-medium transition-colors ${
                        page === pageNum
                          ? "bg-blue-600 text-white"
                          : "border border-gray-300 text-gray-900 hover:bg-gray-50"
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => setPage(Math.min(data.pagination.pages, page + 1))}
                disabled={page === data.pagination.pages}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-900 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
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
