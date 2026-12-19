export class BaseController {
    constructor(service) {
        this.service = service;
    }

    async respond(req, res, next, operation, status = 200) {
        try {
            const result = await operation();
            return res.status(status).json(result);
        } catch (error) {
            return next(error);
        }
    }

    create = (req, res, next) =>
        this.respond(req, res, next, () => this.service.create(req.body), 201);

    findAll = (req, res, next) =>
        this.respond(req, res, next, () => this.service.findAll());

    findPaginated = (req, res, next) => {
        const pagina = Number(req.query.pagina ?? 1);
        const limitePorPagina = Number(req.query.limitePorPagina ?? 10);
        return this.respond(
            req,
            res,
            next,
            () => this.service.findPaginated(pagina, limitePorPagina)
        );
    };

    findById = (req, res, next) =>
        this.respond(req, res, next, () => this.service.findById(req.params.id));

    update = (req, res, next) =>
        this.respond(
            req,
            res,
            next,
            () => this.service.update(req.body, req.params.id)
        );

    delete = async (req, res, next) => {
        try {
            await this.service.delete(req.params.id);
            return res.status(204).end();
        } catch (error) {
            return next(error);
        }
    };
}
