import { LibroUsuarioModel } from "../models/libroUsuarioModel.js";
import { Repository } from "./repository.js";

export class LibroUsuarioRepository extends Repository {
    constructor() {
        super(LibroUsuarioModel);
    }

    findByUsuarioId(usuarioId) {
        return this.mongooseModel
            .find({ usuario: usuarioId })
            .populate("libro")
            .sort({ _id: -1 });
    }

    async findPaginatedByUsuarioId(usuarioId, pagina, limitePorPagina) {
        const filtro = { usuario: usuarioId };
        const [totalObjetos, documentos] = await Promise.all([
            this.mongooseModel.countDocuments(filtro),
            this.mongooseModel.find(filtro)
                .populate("libro")
                .sort({ _id: -1 })
                .skip((pagina - 1) * limitePorPagina)
                .limit(limitePorPagina)
        ]);

        return { objetos: documentos, totalObjetos };
    }

    async findByIdForUsuario(id, usuarioId) {
        const documento = await this.mongooseModel
            .findOne({ _id: id, usuario: usuarioId })
            .populate("libro");
        if (!documento) this.errorNoEncontrado();
        return documento;
    }

    async updateForUsuario(nuevoObjeto, id, usuarioId) {
        const documento = await this.mongooseModel.findOneAndUpdate(
            { _id: id, usuario: usuarioId },
            nuevoObjeto,
            { returnDocument: "after", runValidators: true }
        ).populate("libro");
        if (!documento) this.errorNoEncontrado();
        return documento;
    }

    async deleteForUsuario(id, usuarioId) {
        const documento = await this.mongooseModel.findOneAndDelete({
            _id: id,
            usuario: usuarioId
        });
        if (!documento) this.errorNoEncontrado();
    }
}