import mongoose from "mongoose";
import { Libro } from "../dominio/libro.js";

const libroSchema = new mongoose.Schema({
    nombre: {
        type: String,
        required: true
    },
    autora: {
        type: String,
        required: true
    },
    genero: {
        type: String,
        required: true
    },
    imagen: {
        type: String,
        default: ""
    },
    cantidadPaginas: {
        type: Number,
        required: true
    },
    sinopsis: {
        type: String,
        required: true
    },
    estrellasPromedio: {
        type: Number,
        required: true
    }
});

libroSchema.loadClass(Libro);

export const LibroModel = mongoose.model("Libro", libroSchema, "libros");
