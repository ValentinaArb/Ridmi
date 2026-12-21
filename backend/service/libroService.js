import { LibroRepository } from "../repository/libroRepository.js";

export class LibroService {
    constructor(repository = new LibroRepository()) {
        this.repository = repository;
    }

    create(libro) {
        return this.repository.create(libro);
    }

    findAll() {
        return this.repository.findAll();
    }

    findPaginated(pagina, limitePorPagina, busqueda) {
        return this.repository.findPaginated(pagina, limitePorPagina, busqueda);
    }

    findById(id) {
        return this.repository.findById(id);
    }

    update(libro, id) {
        return this.repository.update(libro, id);
    }

    delete(id) {
        return this.repository.delete(id);
    }
}