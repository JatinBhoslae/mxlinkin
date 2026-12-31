'use client'

import { useRef, useEffect } from 'react'

interface UseStickySidebarOptions {
  topOffset?: number // default: 76px (approx 64px navbar + 12px margin)
  bottomOffset?: number // default: 16px from viewport bottom
}

export function useStickySidebar<T extends HTMLElement = HTMLElement>(
  options: UseStickySidebarOptions = {}
) {
  const { topOffset = 76, bottomOffset = 16 } = options
  const ref = useRef<T>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    // Apply sticky positioning
    el.style.position = 'sticky'

    let lastScrollY = typeof window !== 'undefined' ? window.scrollY : 0

    const calculateBounds = () => {
      const windowHeight = window.innerHeight
      const contentHeight = el.offsetHeight

      // If sidebar fits completely inside the viewport:
      if (contentHeight + topOffset + bottomOffset <= windowHeight) {
        return {
          isShorter: true,
          minTop: topOffset,
          maxTop: topOffset,
        }
      }

      // If sidebar is taller than viewport:
      // It must scroll with the page until its bottom reaches bottomOffset from viewport bottom.
      const minTop = windowHeight - contentHeight - bottomOffset
      const maxTop = topOffset

      return {
        isShorter: false,
        minTop,
        maxTop,
      }
    }

    const initial = calculateBounds()
    const isAtTop = lastScrollY < 10
    let currentTop = initial.isShorter || isAtTop ? initial.maxTop : initial.minTop
    el.style.top = `${Math.round(currentTop)}px`

    const updatePosition = () => {
      const { isShorter, minTop, maxTop } = calculateBounds()

      if (isShorter) {
        currentTop = topOffset
        el.style.top = `${topOffset}px`
        return
      }

      const scrollY = window.scrollY
      const delta = scrollY - lastScrollY
      lastScrollY = scrollY

      // When scrolling down (delta > 0): currentTop decreases towards minTop
      // When scrolling up (delta < 0): currentTop increases towards maxTop
      currentTop = Math.min(maxTop, Math.max(minTop, currentTop - delta))
      el.style.top = `${Math.round(currentTop)}px`
    }

    let rafId: number | null = null
    const handleScroll = () => {
      if (rafId !== null) return
      rafId = window.requestAnimationFrame(() => {
        updatePosition()
        rafId = null
      })
    }

    const handleResize = () => {
      lastScrollY = window.scrollY
      updatePosition()
    }

    const resizeObserver = new ResizeObserver(() => {
      updatePosition()
    })
    resizeObserver.observe(el)

    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleResize)

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
      }
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleResize)
      resizeObserver.disconnect()
    }
  }, [topOffset, bottomOffset])

  return ref
}
