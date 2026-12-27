import mongoose from 'mongoose'
import { VEHICLES } from '../services/fare.service.js'

const driverSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    vehicleType: {
      type: String,
      enum: { values: Object.keys(VEHICLES), message: 'Choose bike, auto or car' },
      required: [true, 'Vehicle type is required'],
    },
    vehicleNumber: {
      type: String,
      required: [true, 'Vehicle number is required'],
      uppercase: true,
      unique: true,
      set: (value) => (typeof value === 'string' ? value.replace(/[\s-]/g, '') : value),
      match: [/^[A-Z]{2}\d{1,2}[A-Z]{1,3}\d{4}$/, 'Vehicle number should look like UP78AB1234'],
    },
    isVerified: { type: Boolean, default: false },
    isOnline: { type: Boolean, default: false },
    // GeoJSON order: [longitude, latitude]. Not set until the driver first goes online.
    location: {
      type: new mongoose.Schema(
        { type: { type: String, enum: ['Point'], default: 'Point' }, coordinates: [Number] },
        { _id: false },
      ),
    },
    ratingSum: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true },
)

driverSchema.index({ location: '2dsphere', vehicleType: 1, isOnline: 1 })

driverSchema.methods.summary = function () {
  return {
    vehicleType: this.vehicleType,
    vehicleNumber: this.vehicleNumber,
    isVerified: this.isVerified,
    isOnline: this.isOnline,
    location: this.location?.coordinates,
    rating: this.ratingCount ? Number((this.ratingSum / this.ratingCount).toFixed(1)) : null,
  }
}

export default mongoose.model('Driver', driverSchema)
