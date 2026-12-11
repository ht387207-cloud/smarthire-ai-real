import { useState, useMemo, useCallback } from 'react'

export interface UsePaginationOptions {
  initialPage?: number
  initialPageSize?: number
  totalItems?: number
}

export function usePagination({
  initialPage = 1,
  initialPageSize = 10,
  totalItems = 0,
}: UsePaginationOptions = {}) {
  const [page, setPage] = useState<number>(initialPage)
  const [pageSize, setPageSize] = useState<number>(initialPageSize)

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(totalItems / pageSize))
  }, [totalItems, pageSize])

  const hasNextPage = useMemo(() => page < totalPages, [page, totalPages])
  const hasPrevPage = useMemo(() => page > 1, [page])

  const nextPage = useCallback(() => {
    if (hasNextPage) {
      setPage((prev) => prev + 1)
    }
  }, [hasNextPage])

  const prevPage = useCallback(() => {
    if (hasPrevPage) {
      setPage((prev) => prev - 1)
    }
  }, [hasPrevPage])

  const goToPage = useCallback(
    (pageNumber: number) => {
      const validPage = Math.max(1, Math.min(pageNumber, totalPages))
      setPage(validPage)
    },
    [totalPages]
  )

  const reset = useCallback(() => {
    setPage(1)
  }, [])

  return {
    page,
    pageSize,
    totalPages,
    hasNextPage,
    hasPrevPage,
    setPage,
    setPageSize,
    nextPage,
    prevPage,
    goToPage,
    reset,
  }
}
