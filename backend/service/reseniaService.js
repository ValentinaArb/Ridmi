import { ReseniaRepository } from "../repository/reseniaRepository.js";

export class ReseniaService {
    constructor(repository = new ReseniaRepository()) {
        this.repository = repository;
    }

    create(resenia) {
        return this.repository.create(resenia);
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

    async cambiarTexto(id, nuevoTexto) {
        const resenia = await this.repository.findById(id);
        resenia.cambiarTexto(nuevoTexto);
        return resenia.save();
    }

    async cambiarCantidadEstrellas(id, nuevaCantidadEstrellas) {
        const resenia = await this.repository.findById(id);
        resenia.cambiarCantidadEstrellas(nuevaCantidadEstrellas);
        return resenia.save();
    }

    update(resenia, id) {
        return this.repository.update(resenia, id);
    }

    delete(id) {
        return this.repository.delete(id);
    }
}