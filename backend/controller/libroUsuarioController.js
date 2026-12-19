import { LibroUsuarioService } from "../service/libroUsuarioService.js";
import { BaseController } from "./baseController.js";

export class LibroUsuarioController extends BaseController {
    constructor(service = new LibroUsuarioService()) {
        super(service);
    }

    create = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.createForUsuario(req.user.id, req.body),
            201
        );

    findAll = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.findAllForUsuario(req.user.id)
        );

    findPaginated = (req, res, next) => {
        const pagina = Number(req.query.pagina ?? 1);
        const limitePorPagina = Number(req.query.limitePorPagina ?? 10);
        return this.respond(
            req,
            res,
            next,
            () => this.service.findPaginatedForUsuario(
                req.user.id,
                pagina,
                limitePorPagina
            )
        );
    };

    findById = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.findByIdForUsuario(req.params.id, req.user.id)
        );

    update = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.updateForUsuario(req.body, req.params.id, req.user.id)
        );

    delete = async (req, res, next) => {
        try {
            await this.service.deleteForUsuario(req.params.id, req.user.id);
            return res.status(204).end();
        } catch (error) {
            return next(error);
        }
    };

    agregarResenia = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.agregarResenia(
                req.params.id,
                req.user.id,
                req.body.texto,
                req.body.cantidadEstrellas
            )
        );

    eliminarResenia = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.eliminarResenia(req.params.id, req.user.id)
        );

    modificarResenia = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.modificarResenia(
                req.params.id,
                req.user.id,
                req.body.texto,
                req.body.cantidadEstrellas
            )
        );

    empezarLibro = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.empezarLibro(req.params.id, req.user.id)
        );

    terminarLibro = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.terminarLibro(req.params.id, req.user.id)
        );

    abandonarLibro = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.abandonarLibro(req.params.id, req.user.id)
        );

    marcarComoFavorito = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.marcarComoFavorito(req.params.id, req.user.id)
        );

    cambiarSiLoTengo = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.cambiarSiLoTengo(
                req.params.id,
                req.user.id,
                req.body.loTengo
            )
        );
}
