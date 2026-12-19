import express from "express";
import { AuthController } from "../controller/authController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const authRoute = express.Router();
const controller = new AuthController();

authRoute.post("/register", controller.register);
authRoute.post("/login", controller.login);
authRoute.post("/logout", controller.logout);
authRoute.get("/me", requireAuth, controller.me);

export default authRoute;
