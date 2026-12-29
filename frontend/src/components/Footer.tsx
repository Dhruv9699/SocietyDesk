import { scrollToTop } from '../motion.ts'
import type { Page } from './Header.tsx'

type Props = {
  // null means that the data is still loading.
  flatCount: number | null
  overdueCount: number | null
  openComplaintCount: number | null
  onNavigate: (page: Page) => void
}

const pages: { page: Page; label: string }[] = [
  { page: 'flats', label: 'Flats' },
  { page: 'bills', label: 'Bills' },
  { page: 'complaints', label: 'Complaints' },
]

const emergencyNumbers = [
  { number: '112', label: 'All emergencies' },
  { number: '101', label: 'Fire' },
  { number: '108', label: 'Ambulance' },
]

const year = new Date().getFullYear()

function Tree({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 48 72" className={`tree ${className}`}>
      <rect x="21" y="40" width="6" height="32" fill="var(--trunk)" />
      <ellipse cx="24" cy="27" rx="21" ry="26" fill="var(--leaf)" />
    </svg>
  )
}

function Lamp({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 40 96" className={`lamp ${className}`}>
      <rect x="18" y="26" width="4" height="70" fill="var(--lamp-post)" />
      <circle cx="20" cy="20" r="8" fill="var(--lamp-off)" />
      <g className="lamp-light" fill="var(--color-primary)">
        <circle cx="20" cy="20" r="19" opacity="0.2" />
        <circle cx="20" cy="20" r="8" />
      </g>
    </svg>
  )
}

function Footer({ flatCount, overdueCount, openComplaintCount, onNavigate }: Props) {
  const today: { page: Page; label: string; count: number | null }[] = [
    { page: 'flats', label: 'Total flats', count: flatCount },
    { page: 'bills', label: 'Flats with an overdue bill', count: overdueCount },
    { page: 'complaints', label: 'Open complaints', count: openComplaintCount },
  ]

  return (
    <footer className="relative bg-ground text-ground-text">
      {/* Only decoration, so screen readers skip it. */}
      <div aria-hidden="true">
        <div className="skyline" />
        <Tree className="left-[3%]" />
        <Lamp className="lamp-first left-[14%]" />
        <Tree className="left-[25%] max-sm:hidden" />
        <Tree className="left-[36%] max-sm:hidden" />
        <Lamp className="lamp-second left-[47%] xl:left-[30.5%] max-sm:right-[4%] max-sm:left-auto" />
      </div>

      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 pt-14 pb-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_0.8fr_1.4fr_1.2fr]">
        <section>
          <h2 className="text-3xl font-extrabold tracking-tight">SocietyDesk</h2>
          <p className="mt-3 max-w-xs text-ground-muted">
            Flats, bills and complaints of your housing society in one place.
          </p>
        </section>

        <nav aria-label="Footer">
          <h2 className="text-lg font-bold">Pages</h2>
          <ul className="mt-2">
            {pages.map((item) => (
              <li key={item.page}>
                <button type="button" onClick={() => onNavigate(item.page)} className="footer-link">
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <section>
          <h2 className="text-lg font-bold">Society today</h2>
          <ul className="mt-2">
            {today.map((item) => (
              <li key={item.page}>
                <button type="button" onClick={() => onNavigate(item.page)} className="footer-link gap-3 text-left">
                  <span className="min-w-7 text-xl font-extrabold tabular-nums">{item.count ?? '–'}</span>
                  <span className="text-ground-muted">{item.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-bold">Emergency numbers (India)</h2>
          <ul className="mt-2">
            {emergencyNumbers.map((item) => (
              <li key={item.number}>
                <a href={`tel:${item.number}`} className="footer-link gap-3">
                  <span className="min-w-10 text-xl font-extrabold tabular-nums">{item.number}</span>
                  <span className="text-ground-muted">{item.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mx-auto w-full max-w-6xl px-5 pb-6">
        <div className="flex flex-col gap-x-8 border-t border-ground-line pt-4 text-sm text-ground-muted lg:flex-row lg:items-center lg:justify-between">
          <p>© {year} SocietyDesk</p>
          <p className="flex flex-wrap items-center gap-x-3 max-lg:mt-3">
            Built by Dhruv Joshi with Spring Boot, PostgreSQL and React
            <a
              href="https://github.com/Dhruv9699/SocietyDesk"
              target="_blank"
              rel="noreferrer"
              className="footer-link font-bold text-ground-text"
            >
              View on GitHub
            </a>
          </p>
          <button type="button" onClick={scrollToTop} className="footer-link self-start font-bold text-ground-text lg:self-auto">
            Back to top
          </button>
        </div>
      </div>
    </footer>
  )
}

export default Footer
