import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";
import User from "./models/User.js";
const port = process.env.PORT || 5000;
async function start() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required");
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error("JWT_SECRET must be at least 32 characters");
  await mongoose.connect(process.env.MONGODB_URI);
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
    const existing = await User.findOne({ email }).select("+password");
    if (existing) { existing.role = "admin"; existing.password = process.env.ADMIN_PASSWORD; await existing.save(); }
    else await User.create({ name: "Administrator", email, password: process.env.ADMIN_PASSWORD, role: "admin" });
  }
  app.listen(port, () => console.log(`API listening on port ${port}`));
}
start().catch(error => { console.error("Startup failed:", error.message); process.exit(1); });