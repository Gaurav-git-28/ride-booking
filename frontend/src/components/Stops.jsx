export default function Stops({ ride }) {
  return (
    <ol className="stops">
      <li>{ride.pickup.name}</li>
      <li>{ride.drop.name}</li>
    </ol>
  )
}
