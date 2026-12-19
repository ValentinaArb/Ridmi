import express from "express";
import { LibroController } from "../controller/libroController.js";

const libroRoute = express.Router();
const controller = new LibroController();

libroRoute.post("/", controller.create);
libroRoute.get("/", controller.findAll);
libroRoute.get("/paginados", controller.findPaginated);
libroRoute.get("/:id", controller.findById);
libroRoute.put("/:id", controller.update);
libroRoute.delete("/:id", controller.delete);

export default libroRoute;
