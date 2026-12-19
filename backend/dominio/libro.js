export class Libro {
    nombre;
    autora;
    genero;
    cantidadPaginas;
    sinopsis;
    estrellasPromedio;

    constructor(id, nombre, autora, genero, cantidadPaginas, sinopsis, estrellasPromedio) {
        this.id = id;
        this.nombre = nombre;
        this.autora = autora;
        this.genero = genero;
        this.cantidadPaginas = cantidadPaginas;
        this.sinopsis = sinopsis;
        this.estrellasPromedio = estrellasPromedio;
    }
}