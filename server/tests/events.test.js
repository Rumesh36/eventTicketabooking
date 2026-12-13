import request from "supertest";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Event from "../src/models/Event.js";
import { connectTestDb, clearTestDb, closeTestDb } from "./setup.js";
import { signToken } from "../src/utils/token.js";
beforeAll(connectTestDb); afterAll(closeTestDb); beforeEach(clearTestDb);
const dateTime = new Date(Date.now() + 86400000 * 4);
const payload = (overrides={}) => ({eventCode:"SHOW-01",name:"Live Show",venue:"Hyderabad",category:"concert",dateTime,ticketPrice:499,seatsAvailable:30,...overrides});
describe("event administration and discovery",()=>{
 test("requires admin role to create an event",async()=>{
  const user=await User.create({name:"Regular",email:"regular@test.dev",password:"Password123!"});
  await request(app).post("/api/events").set("Authorization",`Bearer ${signToken(user)}`).send(payload()).expect(403);
  expect(await Event.countDocuments()).toBe(0);
 });
 test("creates an event for admins and rejects duplicate event codes",async()=>{
  const admin=await User.create({name:"Admin",email:"admin@test.dev",password:"Password123!",role:"admin"});
  const token=signToken(admin);
  await request(app).post("/api/events").set("Authorization",`Bearer ${token}`).send(payload()).expect(201);
  await request(app).post("/api/events").set("Authorization",`Bearer ${token}`).send(payload({eventCode:"show-01"})).expect(409);
  expect(await Event.countDocuments()).toBe(1);
 });
 test("searches events by category and price range",async()=>{
  await Event.create(payload());
  await Event.create(payload({eventCode:"SHOW-02",ticketPrice:1200}));
  const r=await request(app).get("/api/events/search?category=concert&minPrice=300&maxPrice=600").expect(200);
  expect(r.body.data).toHaveLength(1);
  expect(r.body.data[0].eventCode).toBe("SHOW-01");
 });
});
