"use client";

import React, { useState, Suspense } from "react";
import { useCollection, useUpdateCollection } from "@/hooks/useCollections";
import { CollectionHeader } from "@/components/CollectionHeader";
import { CollectionPostsList } from "@/components/CollectionPostsList";
import { useSession } from "next-auth/react";
import { Skeleton } from "@/components/Skeleton";
import { useRouter } from "next/navigation";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function CollectionDetailPage({ params }: PageProps) {
  return (
    <Suspense fallback={<CollectionDetailLoading />}>
      <CollectionDetailContent params={params} />
    </Suspense>
  );
}

function CollectionDetailContent({ params }: PageProps) {
  const unwrappedParams = React.use(params);
  const { data: collectionData, isPending, error } = useCollection(unwrappedParams.id);
  const { data: session } = useSession();
  const [page, setPage] = useState(1);
  const [showEditModal, setShowEditModal] = useState(false);
  const router = useRouter();
  const { mutate: updateCollection, isLoading: isUpdating } = useUpdateCollection(unwrappedParams.id);

  if (isPending) {
    return <CollectionDetailLoading />;
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <p className="text-red-700 font-semibold">Failed to load collection</p>
        </div>
      </div>
    );
  }

  const { data: collection, posts = [], pagination } = collectionData || {};
  const hasMore = (pagination?.page || 1) < (pagination?.pages || 1);
  const isOwner = session?.user?.id === collection?.curator?.id;

  const handleLoadMore = () => {
    setPage((prev) => prev + 1);
  };

  const handleEdit = async (updates: any) => {
    try {
      await updateCollection(updates);
      setShowEditModal(false);
      router.refresh();
    } catch (error) {
      console.error("Error updating collection:", error);
    }
  };

  return (
    <div className="bg-white min-h-screen">
      {/* Header */}
      <CollectionHeader
        id={collection.id}
        title={collection.title}
        description={collection.description}
        imageUrl={collection.imageUrl}
        topic={collection.topic}
        curator={collection.curator}
        followersCount={collection.followersCount}
        postsCount={collection.postsCount}
        isFollowing={collection.isFollowing}
        isOwner={isOwner}
        onEdit={() => setShowEditModal(true)}
      />

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Posts Section */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Posts</h2>
          <CollectionPostsList
            collectionId={unwrappedParams.id}
            posts={posts}
            total={collection.total}
            isOwner={isOwner}
            hasMore={hasMore}
            onLoadMore={handleLoadMore}
          />
        </div>
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <EditCollectionModal
          collection={collection}
          onSave={handleEdit}
          onClose={() => setShowEditModal(false)}
          isLoading={isUpdating}
        />
      )}
    </div>
  );
}

interface EditCollectionModalProps {
  collection: any;
  onSave: (data: any) => Promise<void>;
  onClose: () => void;
  isLoading: boolean;
}

function EditCollectionModal({ collection, onSave, onClose, isLoading }: EditCollectionModalProps) {
  const [title, setTitle] = useState(collection.title);
  const [description, setDescription] = useState(collection.description || "");
  const [topic, setTopic] = useState(collection.topic);
  const [imageUrl, setImageUrl] = useState(collection.imageUrl || "");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave({
      title,
      description: description || undefined,
      topic,
      imageUrl: imageUrl || undefined,
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Edit Collection</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-1">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none resize-none"
              rows={3}
            />
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 rounded-lg border border-gray-300 text-gray-900 font-medium hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 px-4 py-2 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:bg-gray-400"
            >
              {isLoading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CollectionDetailLoading() {
  return (
    <div className="bg-white min-h-screen">
      <Skeleton className="w-full h-64" />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Skeleton className="h-8 mb-6" />
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      </div>
    </div>
  );
}
