import request from "supertest";
import app from "../src/app.js";
import User from "../src/models/User.js";
import { connectTestDb, clearTestDb, closeTestDb } from "./setup.js";
beforeAll(connectTestDb);
afterAll(closeTestDb);
beforeEach(clearTestDb);
describe("authentication", () => {
  test("registers a user and returns a token without the password", async () => {
    const res = await request(app).post("/api/auth/register").send({ name: "Ramesh", email: "r@test.dev", password: "Password123!" }).expect(201);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.password).toBeUndefined();
  });
  test("rejects duplicate email addresses", async () => {
    const payload = { name: "Ramesh", email: "r@test.dev", password: "Password123!" };
    await request(app).post("/api/auth/register").send(payload).expect(201);
    await request(app).post("/api/auth/register").send(payload).expect(409);
    expect(await User.countDocuments()).toBe(1);
  });
  test("rejects invalid credentials", async () => {
    await request(app).post("/api/auth/register").send({ name: "Ramesh", email: "r@test.dev", password: "Password123!" });
    await request(app).post("/api/auth/login").send({ email: "r@test.dev", password: "wrong-password" }).expect(401);
  });
});