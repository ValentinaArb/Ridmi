import express from "express";
import { TraduccionController } from "../controller/traduccionController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const traduccionRoute = express.Router();
const controller = new TraduccionController();

traduccionRoute.use(requireAuth);
traduccionRoute.post("/es", controller.traducirAlEspanol);

export default traduccionRoute;
