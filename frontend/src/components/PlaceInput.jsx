import { useState } from 'react'

export default function PlaceInput({ id, label, value, places, onChange, onFocus }) {
  const [text, setText] = useState(null) // null when not being typed in
  const query = (text ?? '').trim().toLowerCase()
  const matches = places.filter((p) => p.name.toLowerCase().includes(query)).slice(0, 6)

  const choose = (place) => {
    onChange(place)
    setText(null)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') setText(null)
    if (e.key === 'Enter' && text !== null) {
      e.preventDefault()
      if (matches.length) choose(matches[0])
    }
  }

  return (
    <div
      className={`place place-${id}`}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setText(null)}
    >
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        autoComplete="off"
        spellCheck={false}
        placeholder="Search, or tap the map"
        value={text ?? value?.name ?? ''}
        onFocus={() => {
          onFocus()
          setText('')
        }}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
      />
      {text !== null && (
        <ul className="suggestions">
          {matches.map((place) => (
            <li key={place.name}>
              {/* keeps focus in the input so the list isn't closed before the click lands */}
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => choose(place)}>
                {place.name}
              </button>
            </li>
          ))}
          {!matches.length && <li className="none">Not in our list. Tap the spot on the map.</li>}
        </ul>
      )}
    </div>
  )
}
