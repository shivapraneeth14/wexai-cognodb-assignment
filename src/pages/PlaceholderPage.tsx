import EmptyState from '../components/EmptyState'

interface PlaceholderPageProps {
  title: string
  description: string
}

/** Temporary stand-in for views that land in the stretch build step. */
export default function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="mb-6 font-display text-3xl font-bold tracking-tight text-steel-900 dark:text-white">
        {title}
      </h1>
      <EmptyState icon="🚧" title="Coming up in the next build step" description={description} />
    </div>
  )
}