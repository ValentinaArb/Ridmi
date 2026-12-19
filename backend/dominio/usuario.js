export class Usuario {
    nombre;
    apellido;
    mail;
    fechaNacimiento;
    seguidores;
    seguidos;
    generosFavoritos;
    contraseña;

    constructor(id, nombre, apellido, mail, fechaNacimiento) {
        this.id = id;
        this.nombre = nombre;
        this.apellido = apellido;
        this.mail = mail;
        this.fechaNacimiento = fechaNacimiento;
        this.seguidores = 0;
        this.seguidos = 0;
        this.generosFavoritos = [];
    }

    seguir(Usuario) {
        if (!this.seguidos.includes(Usuario)) {
            this.seguidos.push(Usuario);
            Usuario.seguidores.push(this);
        }
    }

    dejarDeSeguir(Usuario) {
        this.seguidos = this.seguidos.filter(seg => seg !== Usuario);
        Usuario.seguidores = Usuario.seguidores.filter(seg => seg !== this);
    }

    loSigue(Usuario) {
        return this.seguidores.includes(Usuario);
    }

    sigueA(Usuario) {
        return this.seguidos.includes(Usuario);
    }

    agregarGeneroFavorito(genero) {
        if (!this.generosFavoritos.includes(genero)) {
            this.generosFavoritos.push(genero);
        }
    }
    
    sacarGeneroFavorito(genero) {
        const index = this.generosFavoritos.indexOf(genero);
        if (index > -1) {
            this.generosFavoritos.splice(index, 1);
        }
    }
}


