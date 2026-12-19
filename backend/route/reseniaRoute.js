import express from "express";
import { ReseniaController } from "../controller/reseniaController.js";

const reseniaRoute = express.Router();
const controller = new ReseniaController();

reseniaRoute.post("/", controller.create);
reseniaRoute.get("/", controller.findAll);
reseniaRoute.get("/paginados", controller.findPaginated);
reseniaRoute.patch("/:id/texto", controller.cambiarTexto);
reseniaRoute.patch("/:id/estrellas", controller.cambiarCantidadEstrellas);
reseniaRoute.get("/:id", controller.findById);
reseniaRoute.put("/:id", controller.update);
reseniaRoute.delete("/:id", controller.delete);

export default reseniaRoute;
