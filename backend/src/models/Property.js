import mongoose from "mongoose";
import {
  AMENITY_KEYS,
  ENTRANCE_OPTIONS,
  KITCHEN_OPTIONS,
  PROPERTY_TYPES,
  WASHROOM_OPTIONS,
  emptyAmenities,
} from "../config/constants.js";

const amenityShape = Object.fromEntries(AMENITY_KEYS.map((key) => [key, { type: Boolean, default: false }]));

const photoSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    provider: { type: String, enum: ["local", "cloudinary", "external"], required: true },
  },
  { _id: false }
);

const propertySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 120 },
    description: { type: String, required: true, trim: true, minlength: 20, maxlength: 4000 },
    propertyType: {
      type: String,
      enum: PROPERTY_TYPES,
      required: true,
    },
    kitchen: { type: String, enum: KITCHEN_OPTIONS },
    washroom: { type: String, enum: WASHROOM_OPTIONS },
    entrance: { type: String, enum: ENTRANCE_OPTIONS },
    furnishing: { type: String, enum: ["furnished", "unfurnished"], required: true },
    rent: { type: Number, required: true, min: 1, max: 10000000 },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    locality: { type: String, required: true, trim: true, maxlength: 80 },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        required: true,
        default: "Point",
      },
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: (value) =>
            Array.isArray(value) &&
            value.length === 2 &&
            value[0] >= -180 &&
            value[0] <= 180 &&
            value[1] >= -90 &&
            value[1] <= 90,
          message: "Location must be [longitude, latitude]",
        },
      },
    },
    shareExactLocation: { type: Boolean, default: false },
    amenities: { type: amenityShape, default: emptyAmenities },
    photos: { type: [photoSchema], validate: [(value) => value.length >= 1 && value.length <= 8, "Add between 1 and 8 photos"] },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    availabilityStatus: { type: String, enum: ["available", "unavailable"], default: "available" },
    sample: { type: Boolean, default: false },
  },
  { timestamps: true }
);

propertySchema.pre("validate", function clearNonSharedArrangements() {
  if (this.propertyType !== "shared_house_portion") {
    this.kitchen = undefined;
    this.washroom = undefined;
    this.entrance = undefined;
  }
});

propertySchema.index({ location: "2dsphere" });
propertySchema.index({ city: 1, locality: 1 });
propertySchema.index({ owner: 1, createdAt: -1 });
propertySchema.index({ availabilityStatus: 1, createdAt: -1 });

export default mongoose.model("Property", propertySchema);
