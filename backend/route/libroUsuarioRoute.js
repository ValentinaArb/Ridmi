import express from "express";
import { LibroUsuarioController } from "../controller/libroUsuarioController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const libroUsuarioRoute = express.Router();
const controller = new LibroUsuarioController();

libroUsuarioRoute.use(requireAuth);
libroUsuarioRoute.post("/", controller.create);
libroUsuarioRoute.get("/", controller.findAll);
libroUsuarioRoute.get("/paginados", controller.findPaginated);
libroUsuarioRoute.post("/:id/resenia", controller.agregarResenia);
libroUsuarioRoute.patch("/:id/resenia", controller.modificarResenia);
libroUsuarioRoute.delete("/:id/resenia", controller.eliminarResenia);
libroUsuarioRoute.patch("/:id/empezar", controller.empezarLibro);
libroUsuarioRoute.patch("/:id/terminar", controller.terminarLibro);
libroUsuarioRoute.patch("/:id/abandonar", controller.abandonarLibro);
libroUsuarioRoute.patch("/:id/favorito", controller.marcarComoFavorito);
libroUsuarioRoute.patch("/:id/tengo", controller.cambiarSiLoTengo);
libroUsuarioRoute.get("/:id", controller.findById);
libroUsuarioRoute.put("/:id", controller.update);
libroUsuarioRoute.delete("/:id", controller.delete);

export default libroUsuarioRoute;
