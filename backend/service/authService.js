import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { UsuarioModel } from "../models/usuarioModel.js";

function createError(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function publicUser(usuario) {
    return {
        id: usuario._id,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        mail: usuario.mail,
        fechaNacimiento: usuario.fechaNacimiento,
        generosFavoritos: usuario.generosFavoritos
    };
}

function parseBirthDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year
        || date.getUTCMonth() !== month - 1
        || date.getUTCDate() !== day) {
        return null;
    }
    return date;
}

export class AuthService {
    async register(input = {}) {
        const {
            nombre,
            apellido,
            mail,
            fechaNacimiento,
            password,
            generosFavoritos = []
        } = input;
        const camposRequeridos = [nombre, apellido, mail, fechaNacimiento, password];
        if (camposRequeridos.some((valor) => typeof valor !== "string" || !valor.trim())) {
            throw createError("Completá todos los campos para crear la cuenta.", 400);
        }
        if (password.length < 8) {
            throw createError("La contraseña debe tener al menos 8 caracteres.", 400);
        }
        if (!Array.isArray(generosFavoritos) || generosFavoritos.length > 3
            || generosFavoritos.some((genero) => (
                typeof genero !== "string" || !genero.trim() || genero.trim().length > 50
            ))) {
            throw createError("Podés elegir hasta 3 géneros favoritos válidos.", 400);
        }
        const generosUnicos = [...new Set(generosFavoritos.map((genero) => genero.trim()))];

        const email = mail.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw createError("Ingresá un email válido.", 400);
        }
        const birthDate = parseBirthDate(fechaNacimiento);
        if (!birthDate) {
            throw createError("Ingresá una fecha de nacimiento válida.", 400);
        }
        const now = new Date();
        const latestAllowedBirthDate = Date.UTC(
            now.getUTCFullYear() - 12,
            now.getUTCMonth(),
            now.getUTCDate()
        );
        if (birthDate.getTime() >= latestAllowedBirthDate) {
            throw createError("Debés tener más de 12 años para crear una cuenta.", 400);
        }
        if (await UsuarioModel.exists({ mail: email })) {
            throw createError("Ya existe una cuenta con ese email.", 409);
        }

        const hash = await bcrypt.hash(password, 12);
        const usuario = await UsuarioModel.create({
            nombre: nombre.trim(),
            apellido: apellido.trim(),
            mail: email,
            fechaNacimiento,
            generosFavoritos: generosUnicos,
            contraseña: hash
        });

        return { usuario: publicUser(usuario), token: this.createToken(usuario._id) };
    }

    async login(input = {}) {
        const { mail, password } = input;
        if (typeof mail !== "string" || typeof password !== "string") {
            throw createError("Ingresá tu email y contraseña.", 400);
        }

        const usuario = await UsuarioModel.findOne({ mail: mail.trim().toLowerCase() })
            .select("+contraseña");
        if (!usuario || !usuario.contraseña
            || !(await bcrypt.compare(password, usuario.contraseña))) {
            throw createError("El email o la contraseña no son correctos.", 401);
        }

        return { usuario: publicUser(usuario), token: this.createToken(usuario._id) };
    }

    async findUser(userId) {
        const usuario = await UsuarioModel.findById(userId);
        if (!usuario) {
            throw createError("La cuenta ya no existe.", 401);
        }
        return publicUser(usuario);
    }

    createToken(userId) {
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            throw new Error("Definí JWT_SECRET para habilitar la autenticación.");
        }
        return jwt.sign({}, secret, { subject: String(userId), expiresIn: "7d" });
    }
}
