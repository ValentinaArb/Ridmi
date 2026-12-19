export class Libro {
    nombre;
    autora;
    genero;
    imagen;
    cantidadPaginas;
    sinopsis;
    estrellasPromedio;

    constructor(id, nombre, autora, genero, cantidadPaginas, sinopsis, estrellasPromedio, imagen) {
        this.id = id;
        this.nombre = nombre;
        this.autora = autora;
        this.genero = genero;
        this.imagen = imagen;
        this.cantidadPaginas = cantidadPaginas;
        this.sinopsis = sinopsis;
        this.estrellasPromedio = estrellasPromedio;
    }
}