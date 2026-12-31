import { useState, useCallback, useEffect } from 'react'

interface UseFetchOptions {
  method?: string
  headers?: Record<string, string>
  onSuccess?: (data: any) => void
  onError?: (error: Error) => void
}

export function useFetch<T = any>(url: string, options?: UseFetchOptions) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const execute = useCallback(
    async (body?: any) => {
      setLoading(true)
      setError(null)
      try {
        const response = await fetch(url, {
          method: options?.method || 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...options?.headers
          },
          body: body ? JSON.stringify(body) : undefined
        })

        if (!response.ok) {
          throw new Error(`API error: ${response.statusText}`)
        }

        const result = await response.json()
        setData(result)
        options?.onSuccess?.(result)
        return result
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Unknown error')
        setError(error)
        options?.onError?.(error)
        throw error
      } finally {
        setLoading(false)
      }
    },
    [url, options]
  )

  const reset = useCallback(() => {
    setData(null)
    setError(null)
    setLoading(false)
  }, [])

  return { data, loading, error, execute, reset }
}

interface UseFormOptions<T> {
  initialValues: T
  onSubmit: (values: T) => Promise<void> | void
  onError?: (error: Error) => void
}

export function useForm<T extends Record<string, any>>({
  initialValues,
  onSubmit,
  onError
}: UseFormOptions<T>) {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    const fieldValue = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value

    setValues(prev => ({
      ...prev,
      [name]: fieldValue
    }))
  }, [])

  const setValue = useCallback((name: keyof T, value: any) => {
    setValues(prev => ({
      ...prev,
      [name]: value
    }))
  }, [])

  const setError = useCallback((name: keyof T, message: string) => {
    setErrors(prev => ({
      ...prev,
      [name]: message
    }))
  }, [])

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      setIsSubmitting(true)
      try {
        await onSubmit(values)
      } catch (error) {
        const err = error instanceof Error ? error : new Error('Submission failed')
        onError?.(err)
      } finally {
        setIsSubmitting(false)
      }
    },
    [values, onSubmit, onError]
  )

  const reset = useCallback(() => {
    setValues(initialValues)
    setErrors({})
  }, [initialValues])

  return {
    values,
    errors,
    isSubmitting,
    handleChange,
    handleSubmit,
    setValue,
    setError,
    reset
  }
}

export function useDebounce<T>(value: T, delay: number = 500): T {
  const [debouncedValue, setDebouncedValue] = useState(value)

  const[timerId, setTimerId] = useState<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (timerId) clearTimeout(timerId)

    const id = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    setTimerId(id)

    return () => clearTimeout(id)
  }, [value, delay])

  return debouncedValue
}

export function usePagination(initialPage: number = 1, pageSize: number = 10) {
  const [page, setPage] = useState(initialPage)
  const [totalItems, setTotalItems] = useState(0)

  const totalPages = Math.ceil(totalItems / pageSize)

  const goToPage = useCallback((newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage)
    }
  }, [totalPages])

  const nextPage = useCallback(() => {
    goToPage(page + 1)
  }, [page, goToPage])

  const prevPage = useCallback(() => {
    goToPage(page - 1)
  }, [page, goToPage])

  const reset = useCallback(() => {
    setPage(initialPage)
  }, [initialPage])

  return {
    page,
    pageSize,
    totalItems,
    totalPages,
    setTotalItems,
    goToPage,
    nextPage,
    prevPage,
    reset,
    offset: (page - 1) * pageSize
  }
}
