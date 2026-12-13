import request from "supertest";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Event from "../src/models/Event.js";
import Booking from "../src/models/Booking.js";
import { connectTestDb, clearTestDb, closeTestDb } from "./setup.js";
import { signToken } from "../src/utils/token.js";
beforeAll(connectTestDb);
afterAll(closeTestDb);
beforeEach(clearTestDb);
const future = () => new Date(Date.now() + 86400000 * 5);
async function seed() {
  const user = await User.create({ name: "Test User", email: "user@test.dev", password: "Password123!", role: "user" });
  const admin = await User.create({ name: "Admin", email: "admin@test.dev", password: "Password123!", role: "admin" });
  const event = await Event.create({ eventCode: "EVT-1", name: "Tech Summit", venue: "Hyderabad", category: "conference", dateTime: future(), ticketPrice: 500, seatsAvailable: 5 });
  return { user, admin, event, userToken: signToken(user), adminToken: signToken(admin) };
}
describe("booking business rules", () => {
  test("rejects zero, negative, fractional and non-numeric ticket counts without changing seats", async () => {
    const { user, event, userToken } = await seed();
    for (const tickets of [0, -1, 1.5, "two", null]) {
      await request(app).post(`/api/events/${event.id}/book`).set("Authorization", `Bearer ${userToken}`).send({ tickets }).expect(400);
    }
    expect((await Event.findById(event.id)).seatsAvailable).toBe(5);
    expect(await Booking.countDocuments()).toBe(0);
  });
  test("books tickets, snapshots price, and decrements available seats", async () => {
    const { event, userToken } = await seed();
    const response = await request(app).post(`/api/events/${event.id}/book`).set("Authorization", `Bearer ${userToken}`).send({ tickets: 2 }).expect(201);
    expect(response.body.data.totalPrice).toBe(1000);
    expect((await Event.findById(event.id)).seatsAvailable).toBe(3);
  });
  test("rejects overbooking and leaves capacity unchanged", async () => {
    const { event, userToken } = await seed();
    await request(app).post(`/api/events/${event.id}/book`).set("Authorization", `Bearer ${userToken}`).send({ tickets: 6 }).expect(409);
    expect((await Event.findById(event.id)).seatsAvailable).toBe(5);
  });
  test("cancellation restores seats once and cannot be repeated", async () => {
    const { event, userToken } = await seed();
    const booked = await request(app).post(`/api/events/${event.id}/book`).set("Authorization", `Bearer ${userToken}`).send({ tickets: 2 }).expect(201);
    const id = booked.body.data._id;
    await request(app).post(`/api/bookings/${id}/cancel`).set("Authorization", `Bearer ${userToken}`).expect(200);
    await request(app).post(`/api/bookings/${id}/cancel`).set("Authorization", `Bearer ${userToken}`).expect(409);
    expect((await Event.findById(event.id)).seatsAvailable).toBe(5);
  });
  test("prevents another user from cancelling a booking", async () => {
    const { event, userToken } = await seed();
    const other = await User.create({ name: "Other", email: "other@test.dev", password: "Password123!" });
    const token = signToken(other);
    const booked = await request(app).post(`/api/events/${event.id}/book`).set("Authorization", `Bearer ${userToken}`).send({ tickets: 1 }).expect(201);
    await request(app).post(`/api/bookings/${booked.body.data._id}/cancel`).set("Authorization", `Bearer ${token}`).expect(403);
  });
});