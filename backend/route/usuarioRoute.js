import express from "express";
import { UsuarioController } from "../controller/usuarioController.js";
import { requireAuth, requireSelf } from "../middleware/authMiddleware.js";

const usuarioRoute = express.Router();
const controller = new UsuarioController();

usuarioRoute.use(requireAuth);
usuarioRoute.get("/buscar", controller.buscarPublicos);
usuarioRoute.get("/:id/conexiones", requireSelf, controller.obtenerConexiones);
usuarioRoute.get("/:id/perfil", controller.obtenerPerfilPublico);
usuarioRoute.post("/:id/generos-favoritos", requireSelf, controller.agregarGeneroFavorito);
usuarioRoute.delete("/:id/generos-favoritos", requireSelf, controller.sacarGeneroFavorito);
usuarioRoute.post("/:idUsuario/siguiendo/:idSeguido", requireSelf, controller.seguir);
usuarioRoute.delete("/:idUsuario/siguiendo/:idSeguido", requireSelf, controller.dejarDeSeguir);

export default usuarioRoute;
