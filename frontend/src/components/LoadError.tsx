import { buttonClass } from '../styles.ts'

// Shown when the first load fails, so there is no saved data to show.
function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-10 pb-32 lg:pt-24">
      <div role="alert" className="rounded-card bg-surface p-6">
        <p className="font-semibold text-danger">Could not load the data</p>
        <p className="mt-1">Check that the backend is running on port 8080, then try again.</p>
        <button
          type="button"
          onClick={onRetry}
          className={`mt-4 ${buttonClass}`}
        >
          Try again
        </button>
      </div>
    </main>
  )
}

export default LoadError
