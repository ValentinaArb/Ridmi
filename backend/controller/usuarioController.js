import { UsuarioService } from "../service/usuarioService.js";
import { BaseController } from "./baseController.js";

export class UsuarioController extends BaseController {
    constructor(service = new UsuarioService()) {
        super(service);
    }

    agregarGeneroFavorito = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.agregarGeneroFavorito(req.params.id, req.body.genero)
        );

    sacarGeneroFavorito = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.sacarGeneroFavorito(req.params.id, req.body.genero)
        );

    buscarPublicos = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.buscarPublicos(req.query.q, req.user.id)
        );

    obtenerPerfilPublico = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.obtenerPerfilPublico(req.params.id, req.user.id)
        );

    obtenerConexiones = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.obtenerConexiones(req.params.id)
        );

    seguir = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.seguir(req.params.idUsuario, req.params.idSeguido)
        );

    dejarDeSeguir = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.dejarDeSeguir(req.params.idUsuario, req.params.idSeguido)
        );
}
