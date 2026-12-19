import { LibroUsuarioRepository } from "../repository/libroUsuarioRepository.js";

function validateReadingEntry(libroUsuario) {
    if (!libroUsuario || typeof libroUsuario !== "object" || !libroUsuario.libro) {
        const error = new Error("Tenés que indicar el libro.");
        error.statusCode = 400;
        throw error;
    }

    const estado = libroUsuario.estado;
    if (libroUsuario.loTengo === true && !estado) {
        return;
    }
    const tieneDetalleDeLectura = libroUsuario.diaInicio
        || libroUsuario.diaFin
        || libroUsuario.resenia;
    if (estado !== "terminado" && tieneDetalleDeLectura) {
        const error = new Error("Las fechas y la reseña solo se guardan para libros leídos.");
        error.statusCode = 400;
        throw error;
    }

    if (libroUsuario.diaInicio && libroUsuario.diaFin
        && new Date(libroUsuario.diaInicio) > new Date(libroUsuario.diaFin)) {
        const error = new Error("La fecha de inicio no puede ser posterior a la fecha de finalización.");
        error.statusCode = 400;
        throw error;
    }
}

export class LibroUsuarioService {
    constructor(repository = new LibroUsuarioRepository()) {
        this.repository = repository;
    }

    create(libroUsuario) {
        return this.repository.create(libroUsuario);
    }

    findAll() {
        return this.repository.findAll();
    }

    findPaginated(pagina, limitePorPagina) {
        return this.repository.findPaginated(pagina, limitePorPagina);
    }

    findById(id) {
        return this.repository.findById(id);
    }

    update(libroUsuario, id) {
        return this.repository.update(libroUsuario, id);
    }

    delete(id) {
        return this.repository.delete(id);
    }

    async createForUsuario(usuarioId, libroUsuario) {
        validateReadingEntry(libroUsuario);
        const loTengo = typeof libroUsuario.loTengo === "boolean"
            ? libroUsuario.loTengo
            : false;
        const registro = await this.repository.create({
            ...libroUsuario,
            usuario: usuarioId,
            loTengo,
            estado: loTengo ? (libroUsuario.estado || null) : (libroUsuario.estado || "pendiente")
        });
        return this.repository.findByIdForUsuario(registro._id, usuarioId);
    }

    async findAllForUsuario(usuarioId) {
        const registros = await this.repository.findByUsuarioId(usuarioId);
        await Promise.all(registros
            .filter((registro) => registro.loTengo === true
                && registro.estado === "pendiente")
            .map((registro) => {
                registro.estado = null;
                return registro.save();
            }));
        return registros;
    }

    findPaginatedForUsuario(usuarioId, pagina, limitePorPagina) {
        return this.repository.findPaginatedByUsuarioId(usuarioId, pagina, limitePorPagina);
    }

    findByIdForUsuario(id, usuarioId) {
        return this.repository.findByIdForUsuario(id, usuarioId);
    }

    updateForUsuario(nuevoLibroUsuario, id, usuarioId) {
        const { usuario, _id, ...datosActualizables } = nuevoLibroUsuario;
        validateReadingEntry(datosActualizables);
        return this.repository.updateForUsuario(datosActualizables, id, usuarioId);
    }

    deleteForUsuario(id, usuarioId) {
        return this.repository.deleteForUsuario(id, usuarioId);
    }

    async agregarResenia(id, usuarioId, texto, cantidadEstrellas) {
        const libroUsuario = await this.repository.findByIdForUsuario(id, usuarioId);
        libroUsuario.resenia = { texto, cantidadEstrellas };
        return libroUsuario.save();
    }

    async eliminarResenia(id, usuarioId) {
        const libroUsuario = await this.repository.findByIdForUsuario(id, usuarioId);
        libroUsuario.resenia = null;
        return libroUsuario.save();
    }

    async modificarResenia(id, usuarioId, texto, cantidadEstrellas) {
        const libroUsuario = await this.repository.findByIdForUsuario(id, usuarioId);
        if (!libroUsuario.resenia) {
            throw new Error("No se puede modificar una reseña inexistente");
        }

        libroUsuario.resenia.cambiarTexto(texto);
        libroUsuario.resenia.cambiarCantidadEstrellas(cantidadEstrellas);
        return libroUsuario.save();
    }

    async empezarLibro(id, usuarioId) {
        const libroUsuario = await this.repository.findByIdForUsuario(id, usuarioId);
        libroUsuario.empezarLibro();
        return libroUsuario.save();
    }

    async terminarLibro(id, usuarioId) {
        const libroUsuario = await this.repository.findByIdForUsuario(id, usuarioId);
        libroUsuario.terminarLibro();
        return libroUsuario.save();
    }

    async abandonarLibro(id, usuarioId) {
        const libroUsuario = await this.repository.findByIdForUsuario(id, usuarioId);
        libroUsuario.abandonarLibro();
        return libroUsuario.save();
    }

    async marcarComoFavorito(id, usuarioId) {
        const libroUsuario = await this.repository.findByIdForUsuario(id, usuarioId);
        libroUsuario.marcarComoFavorito();
        return libroUsuario.save();
    }

    async cambiarSiLoTengo(id, usuarioId, loTengo) {
        if (typeof loTengo !== "boolean") {
            const error = new Error("Tenés que indicar si tenés el libro.");
            error.statusCode = 400;
            throw error;
        }
        const libroUsuario = await this.repository.findByIdForUsuario(id, usuarioId);
        libroUsuario.loTengo = loTengo;
        if (loTengo && (!libroUsuario.estado || libroUsuario.estado === "pendiente")) {
            libroUsuario.estado = null;
        }
        return libroUsuario.save();
    }
}