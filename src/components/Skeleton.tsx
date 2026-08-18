/** Shared loading placeholder — a pulsing grey block. */
export default function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`animate-pulse rounded-xl bg-steel-200 dark:bg-night-800 ${className}`}
    />
  )
}