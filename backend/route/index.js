import express from "express";
import swaggerUi from "swagger-ui-express";
import openApiDocument from "../docs/openapi.js";
import authRoute from "./authRoute.js";
import libroRoute from "./libroRoute.js";
import libroUsuarioRoute from "./libroUsuarioRoute.js";
import reseniaRoute from "./reseniaRoute.js";
import traduccionRoute from "./traduccionRoute.js";
import usuarioRoute from "./usuarioRoute.js";

const route = express.Router();

route.use("/docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));
route.get("/openapi.json", (_req, res) => res.json(openApiDocument));
route.use("/auth", authRoute);
route.use("/libros", libroRoute);
route.use("/libros-usuario", libroUsuarioRoute);
route.use("/resenias", reseniaRoute);
route.use("/traducciones", traduccionRoute);
route.use("/usuarios", usuarioRoute);

export default route;
