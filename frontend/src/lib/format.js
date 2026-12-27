export const rupees = (amount) => `₹${amount.toLocaleString('en-IN')}`

export const dateTime = (value) =>
  new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })

export const vehicleNames = { bike: 'Bike', auto: 'Auto', car: 'Car' }

export const statusNames = {
  REQUESTED: 'Waiting',
  ACCEPTED: 'Driver on the way',
  ARRIVED: 'At pickup',
  STARTED: 'On trip',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
}
