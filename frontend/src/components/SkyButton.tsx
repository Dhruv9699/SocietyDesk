import { useState } from 'react'

type Theme = 'dark' | 'light'

// localStorage remembers the choice after the page is closed.
function savedTheme(): Theme {
  return localStorage.getItem('theme') === 'light' ? 'light' : 'dark'
}

// The colours in index.css depend on data-theme of the <html> tag.
function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
}

// This runs once when the file loads, so the page opens in the saved mode.
applyTheme(savedTheme())

// The moon in the sky is a button. A click turns it into the sun, and back.
function SkyButton() {
  const [theme, setTheme] = useState<Theme>(savedTheme)

  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    applyTheme(next)
    localStorage.setItem('theme', next)
  }

  const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'

  return (
    <button type="button" onClick={toggle} aria-label={label} title={label} className="sky-button">
      <span className="sun" />
      <span className="moon" />
    </button>
  )
}

export default SkyButton
