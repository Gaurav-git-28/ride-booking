export const VEHICLES = {
  bike: { base: 15, perKm: 6, perMin: 0.5, minimum: 30 },
  auto: { base: 25, perKm: 10, perMin: 1, minimum: 45 },
  car: { base: 45, perKm: 14, perMin: 1.5, minimum: 90 },
}

const NIGHT_CHARGE = 1.25

const hourInIndia = (date) =>
  Number(
    new Intl.DateTimeFormat('en-IN', {
      hour: '2-digit',
      hourCycle: 'h23',
      timeZone: 'Asia/Kolkata',
    }).format(date),
  )

export const isNight = (date = new Date()) => {
  const hour = hourInIndia(date)
  return hour >= 22 || hour < 5
}

export function calculateFare(vehicleType, distanceKm, durationMin, date = new Date()) {
  const rate = VEHICLES[vehicleType]
  const metered = rate.base + distanceKm * rate.perKm + durationMin * rate.perMin
  const fare = Math.max(metered, rate.minimum)
  return Math.round(isNight(date) ? fare * NIGHT_CHARGE : fare)
}
