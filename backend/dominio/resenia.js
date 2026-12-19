export class Resenia {
    texto;
    cantidadEstrellas;

    constructor(texto, cantidadEstrellas) {
        this.texto = texto;
        this.cantidadEstrellas = cantidadEstrellas;
    }
    
    cambiarTexto(nuevoTexto) {
        this.texto = nuevoTexto;
    }

    cambiarCantidadEstrellas(nuevaCantidadEstrellas) {
        this.cantidadEstrellas = nuevaCantidadEstrellas;
    }
}
