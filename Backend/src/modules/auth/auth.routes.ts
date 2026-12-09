import { Router } from "express";

import {
  getCurrentUser,
  login,
  register,
  forgotPassword,
  verifyOtp,
  resetUserPassword,
} from "./auth.controller";

import { authenticate } from "../../middleware/authenticate";
import { updateProfile } from "./auth.controller";

const router = Router();

router.post("/register", register);
router.post("/login", login);

router.post("/forgot-password", forgotPassword);
router.post("/verify-otp", verifyOtp);
router.post("/reset-password", resetUserPassword);

router.get("/me", authenticate, getCurrentUser);
router.patch("/profile", authenticate, updateProfile);

export default router;