import { Router } from "express";
import mongoose from "mongoose";
import Event from "../models/Event.js";
import Booking from "../models/Booking.js";
import { protect, adminOnly } from "../middleware/auth.js";
const router = Router();
const fields = ["eventCode", "name", "venue", "category", "dateTime", "ticketPrice", "seatsAvailable"];
function validateEvent(body, partial = false) {
  const data = {};
  for (const key of fields) if (body[key] !== undefined) data[key] = body[key];
  if (!partial && fields.some(k => data[k] === undefined)) return "All event fields are required";
  if (data.eventCode !== undefined) data.eventCode = String(data.eventCode).trim().toUpperCase();
  if (data.dateTime !== undefined && Number.isNaN(new Date(data.dateTime).getTime())) return "A valid dateTime is required";
  if (data.ticketPrice !== undefined && (!Number.isFinite(Number(data.ticketPrice)) || Number(data.ticketPrice) < 0)) return "ticketPrice must be a non-negative number";
  if (data.seatsAvailable !== undefined && (!Number.isInteger(Number(data.seatsAvailable)) || Number(data.seatsAvailable) < 0)) return "seatsAvailable must be a non-negative whole number";
  return data;
}
router.get("/", async (req, res, next) => {
  try {
    const events = await Event.find({ dateTime: { $gt: new Date() } }).sort({ dateTime: 1 }).limit(100);
    res.json({ data: events });
  } catch (e) { next(e); }
});
router.get("/search", async (req, res, next) => {
  try {
    const { q, name, venue, category, from, to, minPrice, maxPrice } = req.query;
    const filter = { dateTime: { $gt: new Date() } };
    if (q || name) filter.name = { $regex: String(q || name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    if (venue) filter.venue = { $regex: String(venue).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    if (category) filter.category = category;
    if (from || to) filter.dateTime = { ...filter.dateTime, ...(from ? { $gte: new Date(from) } : {}), ...(to ? { $lte: new Date(to) } : {}) };
    if (minPrice || maxPrice) filter.ticketPrice = { ...(minPrice ? { $gte: Number(minPrice) } : {}), ...(maxPrice ? { $lte: Number(maxPrice) } : {}) };
    if ((minPrice && (!Number.isFinite(Number(minPrice)) || Number(minPrice) < 0)) || (maxPrice && (!Number.isFinite(Number(maxPrice)) || Number(maxPrice) < 0)))
      return res.status(400).json({ message: "Price filters must be non-negative numbers" });
    const events = await Event.find(filter).sort({ dateTime: 1 }).limit(100);
    res.json({ data: events });
  } catch (e) { next(e); }
});
router.post("/", protect, adminOnly, async (req, res, next) => {
  try {
    const data = validateEvent(req.body);
    if (typeof data === "string") return res.status(400).json({ message: data });
    const event = await Event.create(data);
    res.status(201).json({ data: event });
  } catch (e) { next(e); }
});
router.put("/:id", protect, adminOnly, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Event not found" });
    const data = validateEvent(req.body, true);
    if (typeof data === "string") return res.status(400).json({ message: data });
    const event = await Event.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
    if (!event) return res.status(404).json({ message: "Event not found" });
    res.json({ data: event });
  } catch (e) { next(e); }
});
router.delete("/:id", protect, adminOnly, async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (await Booking.exists({ event: event.id, status: "confirmed" })) return res.status(409).json({ message: "Cannot delete an event with confirmed bookings" });
    await event.deleteOne();
    res.json({ message: "Event deleted" });
  } catch (e) { next(e); }
});
router.post("/:id/add-seats", protect, adminOnly, async (req, res, next) => {
  try {
    const seats = req.body.seats;
    if (!Number.isInteger(seats) || seats < 1) return res.status(400).json({ message: "seats must be a whole number of at least 1" });
    const event = await Event.findByIdAndUpdate(req.params.id, { $inc: { seatsAvailable: seats } }, { new: true });
    if (!event) return res.status(404).json({ message: "Event not found" });
    res.json({ data: event });
  } catch (e) { next(e); }
});
export default router;