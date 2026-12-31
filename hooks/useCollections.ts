import * as React from "react";
import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useSuspenseQuery, useMutation } from "@tanstack/react-query";

interface CreateCollectionPayload {
  title: string;
  description?: string;
  imageUrl?: string;
  topic: string;
  visibility?: "public" | "private" | "unlisted";
}

interface UpdateCollectionPayload {
  title?: string;
  description?: string;
  imageUrl?: string;
  topic?: string;
  visibility?: "public" | "private" | "unlisted";
}

/**
 * Hook to create a new collection
 */
export function useCreateCollection() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const mutate = useCallback(async (payload: CreateCollectionPayload) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to create collection");
      }

      const data = await response.json();
      await queryClient.invalidateQueries({ queryKey: ["collections"] });
      router.refresh();

      return data.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [router, queryClient]);

  return { mutate, isLoading, error };
}

/**
 * Hook to update a collection
 */
export function useUpdateCollection(collectionId: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const mutate = useCallback(async (payload: UpdateCollectionPayload) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/collections/${collectionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to update collection");
      }

      const data = await response.json();
      await queryClient.invalidateQueries({ queryKey: ["collection", collectionId] });
      router.refresh();

      return data.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [collectionId, router, queryClient]);

  return { mutate, isLoading, error };
}

/**
 * Hook to delete a collection
 */
export function useDeleteCollection(collectionId: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const mutate = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/collections/${collectionId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to delete collection");
      }

      await queryClient.invalidateQueries({ queryKey: ["collections"] });
      router.refresh();
      router.push("/collections");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [collectionId, router, queryClient]);

  return { mutate, isLoading, error };
}

/**
 * Hook to follow a collection
 */
export function useFollowCollection(collectionId: string) {
  const queryClient = useQueryClient();
  const [isFollowing, setIsFollowing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const follow = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/collections/${collectionId}/follow`, {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Failed to follow collection");
      }

      setIsFollowing(true);
      await queryClient.invalidateQueries({ queryKey: ["collection", collectionId] });
      await queryClient.invalidateQueries({ queryKey: ["collections"] });
    } finally {
      setIsLoading(false);
    }
  }, [collectionId, queryClient]);

  const unfollow = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/collections/${collectionId}/follow`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to unfollow collection");
      }

      setIsFollowing(false);
      await queryClient.invalidateQueries({ queryKey: ["collection", collectionId] });
      await queryClient.invalidateQueries({ queryKey: ["collections"] });
    } finally {
      setIsLoading(false);
    }
  }, [collectionId, queryClient]);

  return { follow, unfollow, isFollowing, isLoading };
}

/**
 * Hook to add a post to a collection
 */
export function useAddPostToCollection(collectionId: string) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const mutate = useCallback(async (postId: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/collections/${collectionId}/posts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to add post to collection");
      }

      await queryClient.invalidateQueries({ queryKey: ["collection", collectionId] });
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [collectionId, queryClient]);

  return { mutate, isLoading, error };
}

/**
 * Hook to remove a post from a collection
 */
export function useRemovePostFromCollection(collectionId: string, postId: string) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const mutate = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/collections/${collectionId}/posts/${postId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to remove post from collection");
      }

      await queryClient.invalidateQueries({ queryKey: ["collection", collectionId] });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [collectionId, postId, queryClient]);

  return { mutate, isLoading, error };
}

/**
 * Hook to fetch a single collection
 */
export function useCollection(collectionId: string, limit = 20, page = 1) {
  return useSuspenseQuery({
    queryKey: ["collection", collectionId, limit, page],
    queryFn: async () => {
      const response = await fetch(
        `/api/collections/${collectionId}?limit=${limit}&page=${page}`
      );

      if (!response.ok) {
        throw new Error("Failed to fetch collection");
      }

      return response.json();
    },
    staleTime: 60 * 1000,
  });
}

/**
 * Hook to fetch trending collections
 */
export function useTrendingCollections(limit = 20, page = 1) {
  const [data, setData] = React.useState<{
    data?: any[];
    pagination?: { pages: number };
  } | null>(null);
  const [isPending, setIsPending] = React.useState(true);
  const [error, setError] = React.useState<any>(null);

  React.useEffect(() => {
    const fetch = async () => {
      try {
        setIsPending(true);
        const response = await window.fetch(
          `/api/collections/trending?limit=${limit}&page=${page}`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch trending collections");
        }

        const result = await response.json();
        setData(result);
        setError(null);
      } catch (err) {
        setError(err);
      } finally {
        setIsPending(false);
      }
    };

    fetch();
  }, [limit, page]);

  return { data, isPending, error };
}

/**
 * Hook to fetch recommended collections
 */
export function useRecommendedCollections(limit = 20, page = 1) {
  const [data, setData] = React.useState<{
    data?: any[];
    pagination?: { pages: number };
  } | null>(null);
  const [isPending, setIsPending] = React.useState(true);
  const [error, setError] = React.useState<any>(null);

  React.useEffect(() => {
    const fetch = async () => {
      try {
        setIsPending(true);
        const response = await window.fetch(`/api/collections?type=recommended&limit=${limit}&page=${page}`);

        if (!response.ok) {
          throw new Error("Failed to fetch recommended collections");
        }

        const result = await response.json();
        setData(result);
        setError(null);
      } catch (err) {
        setError(err);
      } finally {
        setIsPending(false);
      }
    };

    fetch();
  }, [limit, page]);

  return { data, isPending, error };
}

/**
 * Hook to search collections
 */
export function useSearchCollections(query: string = "", topic?: string, limit = 20, page = 1) {
  const isEnabled = !!query || !!topic;

  return useSuspenseQuery({
    queryKey: ["collections", "search", query, topic, limit, page],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (query) params.append("q", query);
      if (topic) params.append("topic", topic);
      params.append("limit", limit.toString());
      params.append("page", page.toString());

      const response = await fetch(`/api/collections/search?${params.toString()}`);

      if (!response.ok) {
        throw new Error("Failed to search collections");
      }

      return response.json();
    },
    staleTime: 60 * 1000,
  });
}

/**
 * Hook to fetch collection followers
 */
export function useCollectionFollowers(collectionId: string, limit = 20, page = 1) {
  return useSuspenseQuery({
    queryKey: ["collection", collectionId, "followers", limit, page],
    queryFn: async () => {
      const response = await fetch(
        `/api/collections/${collectionId}/follow?limit=${limit}&page=${page}`
      );

      if (!response.ok) {
        throw new Error("Failed to fetch collection followers");
      }

      return response.json();
    },
    staleTime: 60 * 1000,
  });
}

/**
 * Hook to fetch user's curated collections
 */
export function useUserCuratedCollections(userId: string, limit = 20, page = 1) {
  return useSuspenseQuery({
    queryKey: ["user", userId, "collections", limit, page],
    queryFn: async () => {
      const response = await fetch(
        `/api/users/${userId}/collections?limit=${limit}&page=${page}`
      );

      if (!response.ok) {
        throw new Error("Failed to fetch user collections");
      }

      return response.json();
    },
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Hook to fetch user's followed collections
 */
export function useUserFollowedCollections(userId: string, limit = 20, page = 1) {
  return useSuspenseQuery({
    queryKey: ["user", userId, "followed-collections", limit, page],
    queryFn: async () => {
      const response = await fetch(
        `/api/users/${userId}/followed-collections?limit=${limit}&page=${page}`
      );

      if (!response.ok) {
        throw new Error("Failed to fetch followed collections");
      }

      return response.json();
    },
    staleTime: 5 * 60 * 1000,
  });
}
