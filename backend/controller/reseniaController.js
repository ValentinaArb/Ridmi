import { ReseniaService } from "../service/reseniaService.js";
import { BaseController } from "./baseController.js";

export class ReseniaController extends BaseController {
    constructor(service = new ReseniaService()) {
        super(service);
    }

    cambiarTexto = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.cambiarTexto(req.params.id, req.body.texto)
        );

    cambiarCantidadEstrellas = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.cambiarCantidadEstrellas(
                req.params.id,
                req.body.cantidadEstrellas
            )
        );
}
