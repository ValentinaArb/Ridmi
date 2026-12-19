import mongoose from "mongoose";
import { Usuario } from "../dominio/usuario.js";

const usuarioSchema = new mongoose.Schema({
    nombre: {
        type: String,
        required: true
    },
    apellido: {
        type: String,
        required: true
    },
    mail: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    fechaNacimiento: {
        type: Date,
        required: true
    },
    seguidores: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Usuario"
    }],
    seguidos: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Usuario"
    }],
    generosFavoritos: [{
        type: String
    }],
    contraseña: {
        type: String,
        required: true,
        select: false
    }
});

usuarioSchema.loadClass(Usuario);

export const UsuarioModel = mongoose.model("Usuario", usuarioSchema, "usuarios");
