import { Router } from "express";
import mongoose from "mongoose";
import Event from "../models/Event.js";
import Booking from "../models/Booking.js";
import { protect } from "../middleware/auth.js";
const router = Router();
router.post("/events/:id/book", protect, async (req, res, next) => {
  let reservedEvent;
  try {
    const tickets = req.body.tickets;
    if (!Number.isInteger(tickets) || tickets < 1) return res.status(400).json({ message: "tickets must be a whole number of at least 1" });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Event not found" });
    const now = new Date();
    reservedEvent = await Event.findOneAndUpdate(
      { _id: req.params.id, dateTime: { $gt: now }, seatsAvailable: { $gte: tickets } },
      { $inc: { seatsAvailable: -tickets } }, { new: true }
    );
    if (!reservedEvent) {
      const event = await Event.findById(req.params.id);
      if (!event) return res.status(404).json({ message: "Event not found" });
      if (event.dateTime <= now) return res.status(409).json({ message: "This event has already started" });
      return res.status(409).json({ message: "Not enough seats available" });
    }
    const booking = await Booking.create({
      user: req.user.id, event: reservedEvent.id, tickets,
      ticketPrice: reservedEvent.ticketPrice, totalPrice: reservedEvent.ticketPrice * tickets
    });
    return res.status(201).json({ data: booking });
  } catch (e) {
    if (reservedEvent) await Event.updateOne({ _id: reservedEvent.id }, { $inc: { seatsAvailable: req.body.tickets } }).catch(() => {});
    next(e);
  }
});
router.get("/bookings/me", protect, async (req, res, next) => {
  try {
    const bookings = await Booking.find({ user: req.user.id }).populate("event", "eventCode name venue category dateTime").sort({ bookedAt: -1 });
    res.json({ data: bookings });
  } catch (e) { next(e); }
});
router.post("/bookings/:id/cancel", protect, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Booking not found" });
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user.id });
    if (!booking) {
      const exists = await Booking.exists({ _id: req.params.id });
      return res.status(exists ? 403 : 404).json({ message: exists ? "You can only cancel your own bookings" : "Booking not found" });
    }
    if (booking.status === "cancelled") return res.status(409).json({ message: "Booking has already been cancelled" });
    const event = await Event.findById(booking.event);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (event.dateTime <= new Date()) return res.status(409).json({ message: "Bookings can only be cancelled before the event starts" });
    const updated = await Booking.findOneAndUpdate({ _id: booking.id, user: req.user.id, status: "confirmed" }, { $set: { status: "cancelled" } }, { new: true });
    if (!updated) return res.status(409).json({ message: "Booking has already been cancelled" });
    await Event.updateOne({ _id: event.id }, { $inc: { seatsAvailable: updated.tickets } });
    res.json({ data: updated, message: "Booking cancelled and seats restored" });
  } catch (e) { next(e); }
});
export default router;