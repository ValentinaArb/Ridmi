import { UsuarioModel } from "../models/usuarioModel.js";
import { Repository } from "./repository.js";

export class UsuarioRepository extends Repository {
    constructor() {
        super(UsuarioModel);
    }

    searchPublicByName(query, excludeId) {
        const terms = query.trim().split(/\s+/).map((term) => (
            new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")
        ));
        return this.mongooseModel.find({
            _id: { $ne: excludeId },
            $and: terms.map((term) => ({
                $or: [{ nombre: term }, { apellido: term }]
            }))
        })
            .select("nombre apellido seguidores seguidos")
            .sort({ nombre: 1, apellido: 1 })
            .limit(20);
    }

    findConnectionsById(id) {
        return this.mongooseModel.findById(id)
            .select("seguidores seguidos")
            .populate("seguidores", "nombre apellido")
            .populate("seguidos", "nombre apellido");
    }
}