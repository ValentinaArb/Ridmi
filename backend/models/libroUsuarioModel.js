import mongoose from "mongoose";
import { libroUsuario } from "../dominio/libroUsuario.js";
import { reseniaSchema } from "./reseniaModel.js";

const libroUsuarioSchema = new mongoose.Schema({
    usuario: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Usuario",
        required: true
    },
    libro: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Libro",
        required: true
    },
    resenia: {
        type: reseniaSchema,
        default: null
    },
    diaInicio: {
        type: Date,
        default: null
    },
    diasDeLectura: {
        type: mongoose.Schema.Types.Mixed,
        default: () => []
    },
    diaFin: {
        type: Date,
        default: null
    },
    estado: {
        type: String,
        enum: [null, "pendiente", "leyendo", "terminado"],
        default: null
    },
    esFavorito: {
        type: Boolean,
        default: false
    },
    loTengo: {
        type: Boolean,
        default: false
    }
});

libroUsuarioSchema.index(
    { usuario: 1, libro: 1 },
    {
        unique: true,
        partialFilterExpression: { usuario: { $exists: true } }
    }
);

libroUsuarioSchema.loadClass(libroUsuario);

export const LibroUsuarioModel = mongoose.model(
    "LibroUsuario",
    libroUsuarioSchema,
    "librosusuarios"
);
