import { LoaderCircle } from 'lucide-react'
import type { ReactNode } from 'react'

export function Status({ title, children, loading = false, error = false }: {
  title: string
  children?: ReactNode
  loading?: boolean
  error?: boolean
}) {
  return (
    <div className="status-panel" role={error ? 'alert' : loading ? 'status' : undefined}>
      {loading && <LoaderCircle className="spinner" size={22} aria-hidden="true" />}
      <p className="status-title">{title}</p>
      {children}
    </div>
  )
}
