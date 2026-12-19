import { UsuarioRepository } from "../repository/usuarioRepository.js";
import { LibroUsuarioRepository } from "../repository/libroUsuarioRepository.js";

export class UsuarioService {
    constructor(
        repository = new UsuarioRepository(),
        libroUsuarioRepository = new LibroUsuarioRepository()
    ) {
        this.repository = repository;
        this.libroUsuarioRepository = libroUsuarioRepository;
    }

    create(usuario) {
        return this.repository.create(usuario);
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

    update(usuario, id) {
        return this.repository.update(usuario, id);
    }

    delete(id) {
        return this.repository.delete(id);
    }

    async agregarGeneroFavorito(id, genero) {
        this.validarGenero(genero);
        const usuario = await this.repository.findById(id);
        usuario.agregarGeneroFavorito(genero.trim());
        return usuario.save();
    }

    async sacarGeneroFavorito(id, genero) {
        this.validarGenero(genero);
        const usuario = await this.repository.findById(id);
        usuario.sacarGeneroFavorito(genero.trim());
        return usuario.save();
    }

    validarGenero(genero) {
        if (typeof genero !== "string" || !genero.trim() || genero.trim().length > 50) {
            const error = new Error("Ingresá un género válido de hasta 50 caracteres.");
            error.statusCode = 400;
            throw error;
        }
    }

    async buscarPublicos(query, viewerId) {
        const busqueda = typeof query === "string" ? query.trim() : "";
        if (busqueda.length < 2) return [];
        if (busqueda.length > 60) {
            const error = new Error("La búsqueda no puede superar los 60 caracteres.");
            error.statusCode = 400;
            throw error;
        }

        const [usuarios, viewer] = await Promise.all([
            this.repository.searchPublicByName(busqueda, viewerId),
            this.repository.findById(viewerId)
        ]);
        return usuarios.map((usuario) => ({
            id: String(usuario._id),
            nombre: usuario.nombre,
            apellido: usuario.apellido,
            cantidadSeguidores: usuario.seguidores.length,
            siguiendo: viewer.seguidos.some((id) => String(id) === String(usuario._id))
        }));
    }

    async obtenerPerfilPublico(id, viewerId) {
        const [usuario, viewer, registros] = await Promise.all([
            this.repository.findById(id),
            this.repository.findById(viewerId),
            this.libroUsuarioRepository.findByUsuarioId(id)
        ]);
        const siguiendo = viewer.seguidos.some((seguido) => String(seguido) === String(usuario._id));

        return {
            usuario: {
                id: String(usuario._id),
                nombre: usuario.nombre,
                apellido: usuario.apellido,
                cantidadSeguidores: usuario.seguidores.length,
                cantidadSeguidos: usuario.seguidos.length,
                siguiendo
            },
            libros: registros
                .filter((registro) => registro.libro)
                .map((registro) => ({
                    id: String(registro._id),
                    libro: {
                        id: String(registro.libro._id),
                        nombre: registro.libro.nombre,
                        autora: registro.libro.autora,
                        genero: registro.libro.genero,
                        imagen: registro.libro.imagen
                    },
                    estado: registro.estado,
                    loTengo: registro.loTengo === true,
                    diaInicio: registro.diaInicio,
                    diaFin: registro.diaFin,
                    resenia: registro.resenia
                        ? {
                            texto: registro.resenia.texto,
                            cantidadEstrellas: registro.resenia.cantidadEstrellas
                        }
                        : null
                }))
        };
    }

    async obtenerConexiones(id) {
        const usuario = await this.repository.findConnectionsById(id);
        if (!usuario) {
            const error = new Error("El id buscado no existe");
            error.statusCode = 404;
            throw error;
        }

        const resumirUsuario = (persona) => ({
            id: String(persona._id),
            nombre: persona.nombre,
            apellido: persona.apellido
        });
        return {
            seguidores: usuario.seguidores.filter(Boolean).map(resumirUsuario),
            seguidos: usuario.seguidos.filter(Boolean).map(resumirUsuario)
        };
    }

    async seguir(idUsuario, idSeguido) {
        if (String(idUsuario) === String(idSeguido)) {
            const error = new Error("No podés seguirte a vos mismo.");
            error.statusCode = 400;
            throw error;
        }
        const [usuario, seguido] = await Promise.all([
            this.repository.findById(idUsuario),
            this.repository.findById(idSeguido)
        ]);

        usuario.seguidos.addToSet(seguido._id);
        seguido.seguidores.addToSet(usuario._id);

        await Promise.all([usuario.save(), seguido.save()]);
        return { id: String(usuario._id), siguiendo: true };
    }

    async dejarDeSeguir(idUsuario, idSeguido) {
        const [usuario, seguido] = await Promise.all([
            this.repository.findById(idUsuario),
            this.repository.findById(idSeguido)
        ]);

        usuario.seguidos.pull(seguido._id);
        seguido.seguidores.pull(usuario._id);

        await Promise.all([usuario.save(), seguido.save()]);
        return { id: String(usuario._id), siguiendo: false };
    }
}