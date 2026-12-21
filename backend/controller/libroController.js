import { LibroService } from "../service/libroService.js";
import { BaseController } from "./baseController.js";

export class LibroController extends BaseController {
    constructor(service = new LibroService()) {
        super(service);
    }

    findPaginated = (req, res, next) => {
        const pagina = Number(req.query.pagina ?? 1);
        const limitePorPagina = Number(req.query.limitePorPagina ?? 10);
        const busqueda = typeof req.query.q === "string" ? req.query.q : "";
        return this.respond(
            req,
            res,
            next,
            () => this.service.findPaginated(pagina, limitePorPagina, busqueda)
        );
    };
}
