import { Router } from "express";
import User from "../models/User.js";
import { signToken } from "../utils/token.js";
const router = Router();
router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || typeof password !== "string" || password.length < 8)
      return res.status(400).json({ message: "Name, valid email and password (at least 8 characters) are required" });
    const normalizedEmail = email.trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) return res.status(409).json({ message: "Email is already registered" });
    const user = await User.create({ name, email: normalizedEmail, password, role: "user" });
    return res.status(201).json({ data: { user: { id: user.id, name: user.name, email: user.email, role: user.role }, token: signToken(user) } });
  } catch (e) { next(e); }
});
router.post("/login", async (req, res, next) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await user.comparePassword(String(req.body.password || "")))) return res.status(401).json({ message: "Invalid email or password" });
    return res.json({ data: { user: { id: user.id, name: user.name, email: user.email, role: user.role }, token: signToken(user) } });
  } catch (e) { next(e); }
});
export default router;