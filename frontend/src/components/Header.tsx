export type Page = 'flats' | 'bills'

type Props = {
  page: Page
  onNavigate: (page: Page) => void
  actionLabel: string
  onAction: () => void
}

const links: { page: Page; label: string }[] = [
  { page: 'flats', label: 'Flats' },
  { page: 'bills', label: 'Bills' },
]

function Header({ page, onNavigate, actionLabel, onAction }: Props) {
  return (
    <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-5 py-5">
      <p className="text-xl font-semibold">SocietyDesk</p>

      <nav aria-label="Main" className="order-last flex w-full gap-6 sm:order-none sm:w-auto">
        {links.map((link) => (
          <button
            key={link.page}
            type="button"
            onClick={() => onNavigate(link.page)}
            aria-current={page === link.page ? 'page' : undefined}
            className="min-h-11 border-b-2 border-transparent text-muted hover:text-text aria-[current=page]:border-primary aria-[current=page]:font-semibold aria-[current=page]:text-text"
          >
            {link.label}
          </button>
        ))}
      </nav>

      <button
        type="button"
        onClick={onAction}
        className="ml-auto min-h-11 rounded-card bg-primary px-5 font-semibold text-background hover:bg-primary-dark"
      >
        {actionLabel}
      </button>
    </header>
  )
}

export default Header
