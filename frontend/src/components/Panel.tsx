import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

type Props = {
  title: string
  onClose: () => void
  children: ReactNode
}

function Panel({ title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  // showModal() locks the page behind it and makes the Esc key work.
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      className="panel"
      aria-label={title}
      onClose={onClose}
      onClick={(event) => {
        // A click on the dark area outside the panel closes it. The Enter key also
        // makes a click, at position 0, but its target is a button and not the panel.
        if (event.target !== event.currentTarget) return
        if (event.clientX < event.currentTarget.getBoundingClientRect().left) onClose()
      }}
    >
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-3xl font-semibold wrap-anywhere">{title}</h2>
        <button type="button" onClick={onClose} className="min-h-11 px-3 text-muted hover:text-text">
          Close
        </button>
      </div>
      {children}
    </dialog>
  )
}

export default Panel
