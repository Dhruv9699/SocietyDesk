import { buttonClass } from '../styles.ts'

export type Page = 'flats' | 'bills' | 'complaints'

type Props = {
  page: Page
  onNavigate: (page: Page) => void
  actionLabel: string
  actionDisabled: boolean
  onAction: () => void
}

const links: { page: Page; label: string }[] = [
  { page: 'flats', label: 'Flats' },
  { page: 'bills', label: 'Bills' },
  { page: 'complaints', label: 'Complaints' },
]

function Header({ page, onNavigate, actionLabel, actionDisabled, onAction }: Props) {
  return (
    // The large right padding keeps the button to the left of the sun.
    <header className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-5 py-5 lg:gap-x-10 lg:pr-80 lg:pl-8">
      <p className="text-2xl font-extrabold tracking-tight">SocietyDesk</p>

      <nav aria-label="Main" className="order-last flex w-full gap-1 lg:order-none lg:w-auto xl:ml-[19vw]">
        {links.map((link) => (
          <button
            key={link.page}
            type="button"
            onClick={() => onNavigate(link.page)}
            aria-current={page === link.page ? 'page' : undefined}
            className="soft-button font-medium text-muted hover:text-text aria-[current=page]:font-bold aria-[current=page]:text-text"
          >
            {link.label}
            {/* Only the active item has this shape. The browser slides it to the next one. */}
            {page === link.page && <span className="nav-pill" />}
          </button>
        ))}
      </nav>

      <button
        type="button"
        onClick={onAction}
        disabled={actionDisabled}
        className={`ml-auto ${buttonClass}`}
      >
        {actionLabel}
      </button>
    </header>
  )
}

export default Header
