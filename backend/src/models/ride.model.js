import mongoose from 'mongoose'
import { VEHICLES } from '../services/fare.service.js'

const { ObjectId } = mongoose.Schema.Types

const stopSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true },
  },
  { _id: false },
)

const rideSchema = new mongoose.Schema(
  {
    rider: { type: ObjectId, ref: 'User', required: true },
    driver: { type: ObjectId, ref: 'User' },
    vehicleType: { type: String, enum: Object.keys(VEHICLES), required: true },
    pickup: { type: stopSchema, required: true },
    drop: { type: stopSchema, required: true },
    route: { type: [[Number]], select: false },
    distanceKm: { type: Number, required: true },
    durationMin: { type: Number, required: true },
    fare: { type: Number, required: true },
    status: {
      type: String,
      enum: ['REQUESTED', 'ACCEPTED', 'ARRIVED', 'STARTED', 'COMPLETED', 'CANCELLED'],
      default: 'REQUESTED',
    },
    // true until the ride is completed or cancelled
    active: { type: Boolean, default: true },
    otp: { type: String, required: true, select: false },
    rating: { type: Number, min: 1, max: 5 },
    cancelledBy: { type: String, enum: ['rider', 'driver'] },
    acceptedAt: Date,
    startedAt: Date,
    completedAt: Date,
  },
  { timestamps: true },
)

// Only one unfinished ride per rider and per driver. It's an index because
// checking in code lets two requests at the same time through.
rideSchema.index(
  { rider: 1 },
  { name: 'one_active_per_rider', unique: true, partialFilterExpression: { active: true } },
)
rideSchema.index(
  { driver: 1 },
  {
    name: 'one_active_per_driver',
    unique: true,
    partialFilterExpression: { active: true, driver: { $type: 'objectId' } },
  },
)

rideSchema.index({ rider: 1, createdAt: -1 })
rideSchema.index({ driver: 1, createdAt: -1 })
rideSchema.index({ driver: 1, status: 1, completedAt: -1 })
rideSchema.index({ status: 1, createdAt: -1 })
rideSchema.index({ pickup: '2dsphere', status: 1, vehicleType: 1 })

export default mongoose.model('Ride', rideSchema)
