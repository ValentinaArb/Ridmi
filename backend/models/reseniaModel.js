import mongoose from "mongoose";
import { Resenia } from "../dominio/resenia.js";

export const reseniaSchema = new mongoose.Schema({
    texto: {
        type: String
    },
    cantidadEstrellas: {
        type: Number,
        min: 1,
        max: 5
    }
});

reseniaSchema.loadClass(Resenia);

export const ReseniaModel = mongoose.model("Resenia", reseniaSchema, "resenias");
