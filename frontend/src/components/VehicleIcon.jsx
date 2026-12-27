const shapes = {
  bike: (
    <>
      <circle cx="9" cy="21" r="5" />
      <circle cx="31" cy="21" r="5" />
      <path d="M9 21l6-9h11l5 9M15 12l5 9h-11M26 12l-1-5h4" />
    </>
  ),
  auto: (
    <>
      <path className="fill" d="M6 12q1-7 8-7h12l7 9H6z" />
      <path d="M6 12q1-7 8-7h12q5 4 7 10l1 5h-4M6 12v8h3M16 20h7M18 5v15M18 14h14" />
      <circle cx="12" cy="21" r="3.5" />
      <circle cx="27" cy="21" r="3.5" />
    </>
  ),
  car: (
    <>
      <path d="M8 20H4v-6l6-2 5-6h11l6 6 5 2v6h-3M15 20h12M10 12h22M20 6v6" />
      <circle cx="11.5" cy="21" r="3.5" />
      <circle cx="30.5" cy="21" r="3.5" />
    </>
  ),
}

export default function VehicleIcon({ type }) {
  return (
    <svg className="vehicle-icon" viewBox="0 0 41 27" aria-hidden="true">
      {shapes[type]}
    </svg>
  )
}
