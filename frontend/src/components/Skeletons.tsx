import FlatsIntro from './FlatsIntro.tsx'

// Grey shapes for the first load. They have the size of the real content,
// so the page does not jump when the data arrives.

// Screen readers cannot see the grey shapes, so they get this text.
function LoadingText() {
  return <p role="status" className="sr-only">Loading</p>
}

export function FlatsSkeleton() {
  return (
    <main className="mx-auto grid w-full max-w-6xl flex-1 gap-10 px-5 pt-6 xl:grid-cols-[30rem_1fr]">
      <LoadingText />
      <div className="xl:self-center xl:pb-32">
        <FlatsIntro />
        <div className="skeleton mt-15.5 h-12" />
        <div className="mt-4 flex gap-2">
          <div className="skeleton h-11 w-17" />
          <div className="skeleton h-11 w-29" />
          <div className="skeleton h-11 w-23" />
        </div>
      </div>
      <div className="flex flex-col justify-end">
        <div className="skeleton building-size mx-auto w-full max-w-148" />
      </div>
    </main>
  )
}

export function BillsSkeleton() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-6 pb-32">
      <LoadingText />
      <h1 className="text-4xl font-extrabold tracking-tight">Bills</h1>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-6">
        <div className="skeleton h-11 w-full sm:w-96" />
        <div className="skeleton h-30 w-full lg:w-120" />
      </div>
      <div className="mt-10 grid gap-8 lg:grid-cols-[3fr_2fr]">
        <div>
          <div className="skeleton h-7 w-32" />
          <div className="skeleton mt-3 h-26" />
        </div>
        <div>
          <div className="skeleton h-7 w-24" />
          <div className="skeleton mt-3 h-26" />
        </div>
      </div>
    </main>
  )
}

export function ComplaintsSkeleton() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-6 pb-32">
      <LoadingText />
      <h1 className="text-4xl font-extrabold tracking-tight">Complaints</h1>
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {[1, 2, 3].map((column) => (
          <div key={column} className="skeleton h-64" />
        ))}
      </div>
    </main>
  )
}
