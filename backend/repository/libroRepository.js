import { LibroModel } from "../models/libroModel.js";
import { Repository } from "./repository.js";

function normalizarCampo(campo) {
    return {
        $toLower: {
            $trim: {
                input: {
                    $convert: {
                        input: { $ifNull: [campo, ""] },
                        to: "string",
                        onError: "",
                        onNull: ""
                    }
                }
            }
        }
    };
}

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
        const nombreNormalizado = normalizarCampo("$nombre");
        const autoraNormalizada = normalizarCampo("$autora");
        const [resultado] = await this.mongooseModel.aggregate([
            { $match: filtro },
            {
                $addFields: {
                    _identidadCatalogo: {
                        $cond: [
                            {
                                $and: [
                                    { $gt: [{ $strLenCP: nombreNormalizado }, 0] },
                                    { $gt: [{ $strLenCP: autoraNormalizada }, 0] }
                                ]
                            },
                            {
                                nombre: nombreNormalizado,
                                autora: autoraNormalizada
                            },
                            { id: "$_id" }
                        ]
                    }
                }
            },
            { $sort: { nombre: 1, _id: 1 } },
            {
                $group: {
                    _id: "$_identidadCatalogo",
                    documento: { $first: "$$ROOT" }
                }
            },
            { $sort: { "documento.nombre": 1, "documento._id": 1 } },
            {
                $facet: {
                    objetos: [
                        { $skip: (pagina - 1) * limitePorPagina },
                        { $limit: limitePorPagina },
                        { $replaceRoot: { newRoot: "$documento" } },
                        { $project: { _identidadCatalogo: 0 } }
                    ],
                    total: [{ $count: "cantidad" }]
                }
            }
        ]);
        return {
            objetos: resultado?.objetos ?? [],
            totalObjetos: resultado?.total[0]?.cantidad ?? 0
        };
    }
}