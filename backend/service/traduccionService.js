import { LibroModel } from "../models/libroModel.js";
import { UsuarioModel } from "../models/usuarioModel.js";

const traduccionesCache = new Map();

function createError(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

export class TraduccionService {
    async traducirAlEspanol(texts, usuarioId) {
        if (!Array.isArray(texts) || texts.length === 0 || texts.length > 100
            || texts.some((text) => (
                typeof text !== "string" || !text.trim() || text.trim().length > 500
            ))) {
            throw createError(
                "Enviá entre 1 y 100 textos válidos de hasta 500 caracteres.",
                400
            );
        }

        const textosUnicos = [...new Set(texts.map((text) => text.trim()))];
        const [libros, usuario] = await Promise.all([
            LibroModel.find({
                $or: [
                    { nombre: { $in: textosUnicos } },
                    { genero: { $in: textosUnicos } }
                ]
            }).select("nombre genero").lean(),
            UsuarioModel.findById(usuarioId).select("generosFavoritos").lean()
        ]);
        if (!usuario) {
            throw createError("La cuenta ya no existe.", 401);
        }
        const textosPermitidos = new Set([
            ...libros.flatMap((libro) => [libro.nombre, libro.genero]),
            ...(usuario.generosFavoritos || [])
        ]);
        if (textosUnicos.some((text) => !textosPermitidos.has(text))) {
            throw createError("Solo se pueden traducir títulos y géneros de Ridmi.", 400);
        }

        const textosPendientes = textosUnicos.filter((text) => !traduccionesCache.has(text));
        if (textosPendientes.length === 0) {
            return { traducciones: texts.map((text) => traduccionesCache.get(text.trim())) };
        }

        const apiKey = process.env.GOOGLE_TRANSLATE_API_KEY;
        if (!apiKey) {
            throw createError(
                "La traducción no está configurada. Definí GOOGLE_TRANSLATE_API_KEY en el backend.",
                503
            );
        }

        let response;
        try {
            response = await fetch(
                "https://translation.googleapis.com/language/translate/v2",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "X-Goog-Api-Key": apiKey
                    },
                    body: JSON.stringify({
                        q: textosPendientes,
                        target: "es",
                        format: "text"
                    })
                }
            );
        } catch (error) {
            throw createError(`No se pudo conectar con Google Translate: ${error.message}`, 502);
        }

        let payload;
        try {
            payload = await response.json();
        } catch {
            throw createError("Google Translate devolvió una respuesta inválida.", 502);
        }
        if (!response.ok) {
            const message = payload.error?.message || "Error al traducir los textos.";
            throw createError(`Google Translate: ${message}`, 502);
        }

        const translations = payload.data?.translations;
        if (!Array.isArray(translations) || translations.length !== textosPendientes.length
            || translations.some((item) => typeof item.translatedText !== "string")) {
            throw createError("Google Translate devolvió traducciones incompletas.", 502);
        }

        textosPendientes.forEach((text, index) => {
            traduccionesCache.set(text, translations[index].translatedText);
        });
        return {
            traducciones: texts.map((text) => traduccionesCache.get(text.trim()))
        };
    }
}
