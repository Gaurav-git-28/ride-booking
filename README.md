# Ryvo

Ride booking for Kanpur. Riders book a bike, auto or car, nearby drivers get the request, and both sides follow the trip on a live map.

React, Node.js, Express, MongoDB, Socket.IO and Leaflet.

## Running it

You need Node.js 22.12 or newer and MongoDB. Either use your own (local or Atlas) or run `npm run db`, which downloads one and keeps its data in `~/.ryvo-db`.

```bash
cd backend
npm install
cp .env.example .env     # then set JWT_SECRET
npm run db               # leave running, skip if you have MongoDB
npm run seed             # demo accounts and past rides
npm run dev
```

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5174.

### Trying a full ride

The seed script prints the demo logins. Open the app in a normal window as the rider and in a private window as the auto driver.

1. Driver: tick **Demo GPS** and go online. The car starts at Naveen Market and drives itself, so you don't need to be in Kanpur.
2. Rider: book an auto from somewhere central, like Kanpur Central Station.
3. Driver: accept, mark yourself as arrived, and type in the OTP from the rider's screen.
4. Complete the ride. The rider can then rate it.

Drivers only see requests for their own vehicle type within 6 km.

## How it works

**Roles.** `rider`, `driver` and `admin`, stored in a JWT in an httpOnly cookie. Nobody can sign up as admin, and drivers can't go online until an admin verifies them.

**Ride status.** `REQUESTED → ACCEPTED → ARRIVED → STARTED → COMPLETED`, or `CANCELLED` any time before it starts. Each step is a single `findOneAndUpdate` that matches on the current status, so when two drivers tap Accept together only one gets the ride.

**One ride at a time.** A partial unique index on `rider` (and another on `driver`) covers only rides with `active: true`. Checking in code first would let two quick requests through.

**Live updates.** The driver's browser sends its position over Socket.IO. The server saves it and passes it to the rider of that ride only. After a reconnect the client loads the ride again, since it may have missed events.

**Fares.** Base + per km + per minute, with a minimum, and 25% extra from 10 pm to 5 am. The server always works out the fare itself. Rates are in `backend/src/services/fare.service.js`.

**Routes.** Road distance comes from the public OSRM server. If it's down, the app falls back to straight line distance × 1.3.

## API

All paths start with `/api`.

| Method | Path | Who |
| --- | --- | --- |
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | anyone |
| GET | `/auth/me` | logged in |
| GET | `/places?q=` | anyone |
| POST | `/rides/estimate` | rider |
| POST | `/rides` | rider |
| GET | `/rides`, `/rides/active` | rider, driver |
| GET | `/rides/:id` | people on the ride, admin |
| PATCH | `/rides/:id/cancel` | rider, driver |
| POST | `/rides/:id/rating` | rider |
| PATCH | `/driver/status` | driver |
| GET | `/driver/requests`, `/driver/earnings` | driver |
| PATCH | `/driver/rides/:id/accept`, `/arrived`, `/start`, `/complete` | driver |
| GET | `/admin/summary`, `/admin/rides`, `/admin/drivers` | admin |
| PATCH | `/admin/drivers/:id/verify` | admin |

## Tests

```bash
cd backend && npm test
```

They run against a temporary MongoDB and cover the full ride, two drivers accepting at once, role checks, bad input and live location.

## Not done yet

- Payments. The rider pays the driver directly.
- A request stays open until someone accepts or the rider cancels. It should time out.
- Place search is a fixed list of landmarks, anything else is picked on the map.
- The public OSRM and OpenStreetMap servers are fine for a demo but not for real traffic.

Map data © OpenStreetMap contributors.
