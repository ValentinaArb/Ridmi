export class libroUsuario {
    libro;
    resenia;
    diaInicio;
    diasDeLectura;
    diaFin;
    estado; // pendiente, leyendo, terminado
    esFavorito;
    loTengo;

    constructor(libro, reseña, cantidadEstrellas) {
        this.libro = libro;
        this.reseña = reseña;
        this.cantidadEstrellas = cantidadEstrellas;
        this.diaInicio = new Date();
        this.diasDeLectura = [];
        this.diaFin = null;
        this.estado = null;
        this.esFavorito = false;
        this.loTengo = false;
    }

    agregarReseña(texto,cantidadEstrellas) {
        this.resenia = new Resenia(texto, cantidadEstrellas);
    }

    eliminarReseña() {
        this.resenia = null;
    }

    modificarReseña(texto,cantidadEstrellas) {
        this.resenia.cambiarTexto(texto);
        this.resenia.cambiarCantidadEstrellas(cantidadEstrellas);
    }

    empezarLibro(){
        this.estado = "leyendo";
        this.diaInicio = new Date();
    }

    terminarLibro(){
        this.estado = "terminado";
        this.diaFin = new Date();
        this.diasDeLectura = this.diaInicio
            ? Math.ceil((this.diaFin - this.diaInicio) / (1000 * 60 * 60 * 24))
            : null;
    }

    abandonarLibro(){
        this.estado = "pendiente";
        this.diaInicio = null;
        this.diaFin = null;
        this.diasDeLectura = [];
    }

    marcarComoFavorito() {
        this.esFavorito = true;
    }
}