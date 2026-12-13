import mongoose from "mongoose";
const eventSchema = new mongoose.Schema({
  eventCode: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 30 },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  venue: { type: String, required: true, trim: true, maxlength: 160 },
  category: { type: String, required: true, enum: ["concert", "conference", "sports", "theatre", "workshop", "other"] },
  dateTime: { type: Date, required: true },
  ticketPrice: { type: Number, required: true, min: 0 },
  seatsAvailable: { type: Number, required: true, min: 0, validate: Number.isInteger }
}, { timestamps: true });
eventSchema.index({ dateTime: 1, category: 1 });
eventSchema.index({ name: "text", venue: "text" });
export default mongoose.model("Event", eventSchema);