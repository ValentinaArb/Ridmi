import { TraduccionService } from "../service/traduccionService.js";

export class TraduccionController {
    constructor(service = new TraduccionService()) {
        this.service = service;
    }

    traducirAlEspanol = async (req, res, next) => {
        try {
            const resultado = await this.service.traducirAlEspanol(
                req.body?.texts,
                req.user.id
            );
            return res.status(200).json(resultado);
        } catch (error) {
            return next(error);
        }
    };
}
