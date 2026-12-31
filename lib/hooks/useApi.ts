import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api'

// ========== Posts ==========
export function usePosts(limit = 10, skip = 0) {
  return useQuery({
    queryKey: ['posts', limit, skip],
    queryFn: async () => {
      const res = await axios.get(`${API_BASE}/posts?limit=${limit}&skip=${skip}`)
      return res.data
    }
  })
}

export function usePost(id: string) {
  return useQuery({
    queryKey: ['post', id],
    queryFn: async () => {
      const res = await axios.get(`${API_BASE}/posts/${id}`)
      return res.data.post
    },
    enabled: !!id
  })
}

export function useCreatePost() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: { content: string; image?: string }) => {
      const res = await axios.post(`${API_BASE}/posts`, data)
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] })
    }
  })
}

export function useUpdatePost(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: { content: string; image?: string }) => {
      const res = await axios.patch(`${API_BASE}/posts/${id}`, data)
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post', id] })
      queryClient.invalidateQueries({ queryKey: ['posts'] })
    }
  })
}

export function useDeletePost(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const res = await axios.delete(`${API_BASE}/posts/${id}`)
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] })
    }
  })
}

export function useLikePost(postId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const res = await axios.post(`${API_BASE}/posts/${postId}/like`)
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post', postId] })
      queryClient.invalidateQueries({ queryKey: ['posts'] })
    }
  })
}

// ========== Users ==========
export function useUser(id: string) {
  return useQuery({
    queryKey: ['user', id],
    queryFn: async () => {
      const res = await axios.get(`${API_BASE}/users/${id}`)
      return res.data.user
    },
    enabled: !!id
  })
}

export function useUpdateUser(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await axios.patch(`${API_BASE}/users/${id}`, data)
      return res.data.user
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', id] })
    }
  })
}

export function useUserStats(userId: string) {
  return useQuery({
    queryKey: ['user-stats', userId],
    queryFn: async () => {
      const res = await axios.get(`${API_BASE}/users/${userId}/stats`)
      return res.data
    },
    enabled: !!userId
  })
}

// ========== Following ==========
export function useFollowing(userId: string) {
  return useQuery({
    queryKey: ['following', userId],
    queryFn: async () => {
      const res = await axios.get(`${API_BASE}/users/${userId}/following`)
      return res.data.following
    },
    enabled: !!userId
  })
}

export function useFollowUser(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const res = await axios.post(`${API_BASE}/users/${userId}/following`)
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['following'] })
      queryClient.invalidateQueries({ queryKey: ['followers'] })
    }
  })
}

// ========== Skills ==========
export function useSkills(userId: string) {
  return useQuery({
    queryKey: ['skills', userId],
    queryFn: async () => {
      const res = await axios.get(`${API_BASE}/users/${userId}/skills`)
      return res.data.skills
    },
    enabled: !!userId
  })
}

export function useAddSkill(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (name: string) => {
      const res = await axios.post(`${API_BASE}/users/${userId}/skills`, { name })
      return res.data.skill
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['skills', userId] })
    }
  })
}

// ========== Jobs ==========
export function useJobs(limit = 10, skip = 0, filters?: any) {
  return useQuery({
    queryKey: ['jobs', limit, skip, filters],
    queryFn: async () => {
      let url = `${API_BASE}/jobs?limit=${limit}&skip=${skip}`
      if (filters?.search) url += `&search=${filters.search}`
      if (filters?.jobType) url += `&jobType=${filters.jobType}`
      if (filters?.location) url += `&location=${filters.location}`
      
      const res = await axios.get(url)
      return res.data
    }
  })
}

export function useJob(id: string) {
  return useQuery({
    queryKey: ['job', id],
    queryFn: async () => {
      const res = await axios.get(`${API_BASE}/jobs/${id}`)
      return res.data.job
    },
    enabled: !!id
  })
}

export function useApplyJob(jobId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const res = await axios.post(`${API_BASE}/jobs/${jobId}/apply`)
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['job', jobId] })
    }
  })
}

export function useJobPreferences() {
  return useQuery({
    queryKey: ['job-preferences'],
    queryFn: async () => {
      const res = await axios.get(`${API_BASE}/job-preferences`)
      return res.data.jobPreferences
    }
  })
}

// ========== Messages ==========
export function useConversations() {
  return useQuery({
    queryKey: ['conversations'],
    queryFn: async () => {
      const res = await axios.get(`${API_BASE}/messages`)
      return res.data.conversations
    }
  })
}

export function useConversation(id: string) {
  return useQuery({
    queryKey: ['conversation', id],
    queryFn: async () => {
      const res = await axios.get(`${API_BASE}/messages/${id}`)
      return res.data.conversation
    },
    enabled: !!id
  })
}

export function useSendMessage() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: { conversationId: string; content: string }) => {
      const res = await axios.post(`${API_BASE}/messages`, data)
      return res.data.message
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
      queryClient.invalidateQueries({ queryKey: ['conversation', data.conversationId] })
    }
  })
}

// ========== Notifications ==========
export function useNotifications() {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await axios.get(`${API_BASE}/notifications`)
      return res.data
    }
  })
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (notificationId: string) => {
      const res = await axios.patch(`${API_BASE}/notifications`, { notificationId })
      return res.data.notification
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    }
  })
}

// ========== Search & Recommendations ==========
export function useSearch(query: string, type = 'users', limit = 10) {
  return useQuery({
    queryKey: ['search', query, type, limit],
    queryFn: async () => {
      const res = await axios.get(
        `${API_BASE}/search?q=${query}&type=${type}&limit=${limit}`
      )
      return res.data.results
    },
    enabled: !!query
  })
}

export function useRecommendations(type = 'all') {
  return useQuery({
    queryKey: ['recommendations', type],
    queryFn: async () => {
      const res = await axios.get(`${API_BASE}/recommendations?type=${type}`)
      return res.data.recommendations
    }
  })
}

// ========== Payments ==========
export function useCreatePaymentIntent() {
  return useMutation({
    mutationFn: async (data: { amount: number; description: string }) => {
      const res = await axios.post(`${API_BASE}/payments/create-payment-intent`, data)
      return res.data
    }
  })
}
