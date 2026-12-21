import { LibroModel } from "../models/libroModel.js";
import { Repository } from "./repository.js";

export class LibroRepository extends Repository {
    constructor() {
        super(LibroModel);
    }

    async findPaginated(pagina, limitePorPagina, busqueda = "") {
        const termino = busqueda.trim();
        const filtroNombreValido = {
            nombre: {
                $type: "string",
                $regex: /\S/,
                $not: /^\s*nan\s*$/i
            }
        };
        const filtro = termino
            ? {
                $and: [
                    filtroNombreValido,
                    {
                        $or: ["nombre", "autora", "genero"].map((campo) => ({
                    [campo]: new RegExp(
                        termino.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
                        "i"
                    )
                        }))
                    }
                ]
            }
            : filtroNombreValido;
        const [totalObjetos, documentos] = await Promise.all([
            this.mongooseModel.countDocuments(filtro),
            this.mongooseModel.find(filtro)
                .sort({ nombre: 1, _id: 1 })
                .skip((pagina - 1) * limitePorPagina)
                .limit(limitePorPagina)
        ]);
        return { objetos: documentos, totalObjetos };
    }
}