const jsonResponse = (description, schema) => ({
    description,
    content: {
        "application/json": {
            schema
        }
    }
});

const requestBody = (schemaName) => ({
    required: true,
    content: {
        "application/json": {
            schema: { $ref: `#/components/schemas/${schemaName}` }
        }
    }
});

const idParameter = {
    name: "id",
    in: "path",
    required: true,
    schema: { type: "string" }
};

const paginationParameters = [
    {
        name: "pagina",
        in: "query",
        required: false,
        schema: { type: "integer", minimum: 1, default: 1 }
    },
    {
        name: "limitePorPagina",
        in: "query",
        required: false,
        schema: { type: "integer", minimum: 1, default: 10 }
    }
];

const authRequirement = (tag) => tag === "Libros de usuario"
    ? { security: [{ cookieAuth: [] }] }
    : {};

const createCrudPaths = ({ path, tag, operationPrefix, schemaName, inputSchemaName }) => ({
    [path]: {
        get: {
            ...authRequirement(tag),
            tags: [tag],
            summary: `Listar ${tag.toLowerCase()}`,
            operationId: `listar${operationPrefix}`,
            responses: {
                200: jsonResponse("Listado obtenido correctamente", {
                    type: "array",
                    items: { $ref: `#/components/schemas/${schemaName}` }
                })
            }
        },
        post: {
            ...authRequirement(tag),
            tags: [tag],
            summary: `Crear ${tag.toLowerCase()}`,
            operationId: `crear${operationPrefix}`,
            requestBody: requestBody(inputSchemaName),
            responses: {
                201: jsonResponse("Recurso creado", {
                    $ref: `#/components/schemas/${schemaName}`
                })
            }
        }
    },
    [`${path}/paginados`]: {
        get: {
            ...authRequirement(tag),
            tags: [tag],
            summary: `Listar ${tag.toLowerCase()} paginados`,
            operationId: `listar${operationPrefix}Paginados`,
            parameters: paginationParameters,
            responses: {
                200: jsonResponse("Página obtenida correctamente", {
                    type: "object",
                    properties: {
                        objetos: {
                            type: "array",
                            items: { $ref: `#/components/schemas/${schemaName}` }
                        },
                        totalObjetos: { type: "integer" }
                    },
                    required: ["objetos", "totalObjetos"]
                })
            }
        }
    },
    [`${path}/{id}`]: {
        parameters: [idParameter],
        get: {
            ...authRequirement(tag),
            tags: [tag],
            summary: `Obtener ${tag.toLowerCase()} por ID`,
            operationId: `obtener${operationPrefix}PorId`,
            responses: {
                200: jsonResponse("Recurso encontrado", {
                    $ref: `#/components/schemas/${schemaName}`
                })
            }
        },
        put: {
            ...authRequirement(tag),
            tags: [tag],
            summary: `Actualizar ${tag.toLowerCase()}`,
            operationId: `actualizar${operationPrefix}`,
            requestBody: requestBody(inputSchemaName),
            responses: {
                200: jsonResponse("Recurso actualizado", {
                    $ref: `#/components/schemas/${schemaName}`
                })
            }
        },
        delete: {
            ...authRequirement(tag),
            tags: [tag],
            summary: `Eliminar ${tag.toLowerCase()}`,
            operationId: `eliminar${operationPrefix}`,
            responses: {
                204: { description: "Recurso eliminado" }
            }
        }
    }
});

const libroPaths = createCrudPaths({
    path: "/libros",
    tag: "Libros",
    operationPrefix: "Libros",
    schemaName: "Libro",
    inputSchemaName: "LibroInput"
});

const libroUsuarioPaths = createCrudPaths({
    path: "/libros-usuario",
    tag: "Libros de usuario",
    operationPrefix: "LibrosUsuario",
    schemaName: "LibroUsuario",
    inputSchemaName: "LibroUsuarioInput"
});

const reseniaPaths = createCrudPaths({
    path: "/resenias",
    tag: "Reseñas",
    operationPrefix: "Resenias",
    schemaName: "Resenia",
    inputSchemaName: "ReseniaInput"
});

const actionResponse = {
    200: jsonResponse("Acción realizada correctamente", {
        $ref: "#/components/schemas/LibroUsuario"
    })
};

const openApiDocument = {
    openapi: "3.0.3",
    info: {
        title: "RIDMI API",
        version: "1.0.0",
        description: "Documentación de la API de RIDMI."
    },
    servers: [{ url: "/api", description: "API local" }],
    tags: [
        { name: "Autenticación" },
        { name: "Libros" },
        { name: "Libros de usuario" },
        { name: "Reseñas" },
        { name: "Traducciones" },
        { name: "Usuarios" }
    ],
    paths: {
        "/auth/register": {
            post: {
                tags: ["Autenticación"],
                summary: "Crear una cuenta",
                operationId: "registrarUsuario",
                requestBody: requestBody("RegistroInput"),
                responses: {
                    201: jsonResponse("Cuenta creada", {
                        $ref: "#/components/schemas/AuthResponse"
                    }),
                    400: { description: "Datos de registro inválidos" },
                    409: { description: "El email ya está registrado" }
                }
            }
        },
        "/auth/login": {
            post: {
                tags: ["Autenticación"],
                summary: "Iniciar sesión",
                operationId: "iniciarSesion",
                requestBody: requestBody("LoginInput"),
                responses: {
                    200: jsonResponse("Sesión iniciada", {
                        $ref: "#/components/schemas/AuthResponse"
                    }),
                    401: { description: "Credenciales incorrectas" }
                }
            }
        },
        "/auth/logout": {
            post: {
                tags: ["Autenticación"],
                summary: "Cerrar sesión",
                operationId: "cerrarSesion",
                responses: {
                    204: { description: "Sesión cerrada" }
                }
            }
        },
        "/auth/me": {
            get: {
                security: [{ cookieAuth: [] }],
                tags: ["Autenticación"],
                summary: "Obtener el usuario autenticado",
                operationId: "obtenerSesionActual",
                responses: {
                    200: jsonResponse("Sesión actual", {
                        $ref: "#/components/schemas/AuthResponse"
                    }),
                    401: { description: "No hay una sesión válida" }
                }
            }
        },
        ...libroPaths,
        ...libroUsuarioPaths,
        ...reseniaPaths,
        "/libros-usuario/{id}/resenia": {
            parameters: [idParameter],
            post: {
                ...authRequirement("Libros de usuario"),
                tags: ["Libros de usuario"],
                summary: "Agregar reseña a un libro de usuario",
                operationId: "agregarResenia",
                requestBody: requestBody("ReseniaInput"),
                responses: actionResponse
            },
            patch: {
                ...authRequirement("Libros de usuario"),
                tags: ["Libros de usuario"],
                summary: "Modificar reseña de un libro de usuario",
                operationId: "modificarResenia",
                requestBody: requestBody("ReseniaInput"),
                responses: actionResponse
            },
            delete: {
                ...authRequirement("Libros de usuario"),
                tags: ["Libros de usuario"],
                summary: "Eliminar reseña de un libro de usuario",
                operationId: "eliminarResenia",
                responses: actionResponse
            }
        },
        "/libros-usuario/{id}/empezar": {
            parameters: [idParameter],
            patch: {
                ...authRequirement("Libros de usuario"),
                tags: ["Libros de usuario"],
                summary: "Empezar a leer un libro",
                operationId: "empezarLibro",
                responses: actionResponse
            }
        },
        "/libros-usuario/{id}/terminar": {
            parameters: [idParameter],
            patch: {
                ...authRequirement("Libros de usuario"),
                tags: ["Libros de usuario"],
                summary: "Marcar un libro como terminado",
                operationId: "terminarLibro",
                responses: actionResponse
            }
        },
        "/libros-usuario/{id}/abandonar": {
            parameters: [idParameter],
            patch: {
                ...authRequirement("Libros de usuario"),
                tags: ["Libros de usuario"],
                summary: "Abandonar la lectura de un libro",
                operationId: "abandonarLibro",
                responses: actionResponse
            }
        },
        "/libros-usuario/{id}/favorito": {
            parameters: [idParameter],
            patch: {
                ...authRequirement("Libros de usuario"),
                tags: ["Libros de usuario"],
                summary: "Marcar un libro como favorito",
                operationId: "marcarComoFavorito",
                responses: actionResponse
            }
        },
        "/libros-usuario/{id}/tengo": {
            parameters: [idParameter],
            patch: {
                ...authRequirement("Libros de usuario"),
                tags: ["Libros de usuario"],
                summary: "Indicar si el usuario tiene el libro físicamente",
                operationId: "cambiarSiLoTengo",
                requestBody: requestBody("PropiedadLibroInput"),
                responses: actionResponse
            }
        },
        "/resenias/{id}/texto": {
            parameters: [idParameter],
            patch: {
                tags: ["Reseñas"],
                summary: "Cambiar el texto de una reseña",
                operationId: "cambiarTextoResenia",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: { texto: { type: "string" } },
                                required: ["texto"]
                            }
                        }
                    }
                },
                responses: {
                    200: jsonResponse("Reseña actualizada", {
                        $ref: "#/components/schemas/Resenia"
                    })
                }
            }
        },
        "/resenias/{id}/estrellas": {
            parameters: [idParameter],
            patch: {
                tags: ["Reseñas"],
                summary: "Cambiar la cantidad de estrellas de una reseña",
                operationId: "cambiarCantidadEstrellas",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    cantidadEstrellas: { type: "number" }
                                },
                                required: ["cantidadEstrellas"]
                            }
                        }
                    }
                },
                responses: {
                    200: jsonResponse("Reseña actualizada", {
                        $ref: "#/components/schemas/Resenia"
                    })
                }
            }
        },
        "/usuarios/buscar": {
            get: {
                security: [{ cookieAuth: [] }],
                tags: ["Usuarios"],
                summary: "Buscar lectores por nombre o apellido",
                operationId: "buscarLectores",
                parameters: [{
                    name: "q",
                    in: "query",
                    required: true,
                    schema: { type: "string", minLength: 2, maxLength: 60 }
                }],
                responses: {
                    200: jsonResponse("Lectores encontrados", {
                        type: "array",
                        items: { $ref: "#/components/schemas/UsuarioPublico" }
                    })
                }
            }
        },
        "/usuarios/{id}/perfil": {
            get: {
                security: [{ cookieAuth: [] }],
                tags: ["Usuarios"],
                summary: "Ver biblioteca y perfil público de un lector",
                operationId: "obtenerPerfilPublico",
                parameters: [idParameter],
                responses: {
                    200: jsonResponse("Perfil público y libros del lector", {
                        $ref: "#/components/schemas/PerfilPublico"
                    })
                }
            }
        },
        "/usuarios/{id}/conexiones": {
            get: {
                security: [{ cookieAuth: [] }],
                tags: ["Usuarios"],
                summary: "Listar seguidores y seguidos del usuario autenticado",
                operationId: "obtenerConexiones",
                parameters: [idParameter],
                responses: {
                    200: jsonResponse("Seguidores y seguidos", {
                        type: "object",
                        properties: {
                            seguidores: {
                                type: "array",
                                items: { $ref: "#/components/schemas/UsuarioConexion" }
                            },
                            seguidos: {
                                type: "array",
                                items: { $ref: "#/components/schemas/UsuarioConexion" }
                            }
                        },
                        required: ["seguidores", "seguidos"]
                    }),
                    403: { description: "Solo se pueden ver las conexiones propias" }
                }
            }
        },
        "/usuarios/{id}/generos-favoritos": {
            parameters: [idParameter],
            post: {
                security: [{ cookieAuth: [] }],
                tags: ["Usuarios"],
                summary: "Agregar género favorito",
                operationId: "agregarGeneroFavorito",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: { genero: { type: "string" } },
                                required: ["genero"]
                            }
                        }
                    }
                },
                responses: {
                    200: jsonResponse("Género agregado", {
                        $ref: "#/components/schemas/Usuario"
                    })
                }
            },
            delete: {
                security: [{ cookieAuth: [] }],
                tags: ["Usuarios"],
                summary: "Quitar género favorito",
                operationId: "sacarGeneroFavorito",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: { genero: { type: "string" } },
                                required: ["genero"]
                            }
                        }
                    }
                },
                responses: {
                    200: jsonResponse("Género quitado", {
                        $ref: "#/components/schemas/Usuario"
                    })
                }
            }
        },
        "/traducciones/es": {
            post: {
                security: [{ cookieAuth: [] }],
                tags: ["Traducciones"],
                summary: "Traducir textos al español",
                operationId: "traducirAlEspanol",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    texts: {
                                        type: "array",
                                        minItems: 1,
                                        maxItems: 100,
                                        items: { type: "string", maxLength: 500 }
                                    }
                                },
                                required: ["texts"]
                            }
                        }
                    }
                },
                responses: {
                    200: jsonResponse("Textos traducidos", {
                        type: "object",
                        properties: {
                            traducciones: {
                                type: "array",
                                items: { type: "string" }
                            }
                        },
                        required: ["traducciones"]
                    }),
                    503: { description: "Google Translate no está configurado" }
                }
            }
        },
        "/usuarios/{idUsuario}/siguiendo/{idSeguido}": {
            parameters: [
                {
                    name: "idUsuario",
                    in: "path",
                    required: true,
                    schema: { type: "string" }
                },
                {
                    name: "idSeguido",
                    in: "path",
                    required: true,
                    schema: { type: "string" }
                }
            ],
            post: {
                security: [{ cookieAuth: [] }],
                tags: ["Usuarios"],
                summary: "Seguir a otro usuario",
                operationId: "seguirUsuario",
                responses: {
                    200: jsonResponse("Usuario seguido", {
                        type: "object",
                        properties: {
                            id: { type: "string" },
                            siguiendo: { type: "boolean" }
                        }
                    })
                }
            },
            delete: {
                security: [{ cookieAuth: [] }],
                tags: ["Usuarios"],
                summary: "Dejar de seguir a otro usuario",
                operationId: "dejarDeSeguirUsuario",
                responses: {
                    200: jsonResponse("Se dejó de seguir al usuario", {
                        type: "object",
                        properties: {
                            id: { type: "string" },
                            siguiendo: { type: "boolean" }
                        }
                    })
                }
            }
        }
    },
    components: {
        schemas: {
            Libro: {
                allOf: [
                    { $ref: "#/components/schemas/LibroInput" },
                    {
                        type: "object",
                        properties: {
                            _id: { type: "string" },
                            __v: { type: "integer" }
                        }
                    }
                ]
            },
            LibroInput: {
                type: "object",
                required: [
                    "nombre",
                    "autora",
                    "genero",
                    "cantidadPaginas",
                    "sinopsis",
                    "estrellasPromedio"
                ],
                properties: {
                    nombre: { type: "string" },
                    autora: { type: "string" },
                    genero: { type: "string" },
                    imagen: { type: "string" },
                    cantidadPaginas: { type: "integer" },
                    sinopsis: { type: "string" },
                    estrellasPromedio: { type: "number" }
                }
            },
            Resenia: {
                allOf: [
                    { $ref: "#/components/schemas/ReseniaInput" },
                    {
                        type: "object",
                        properties: {
                            _id: { type: "string" },
                            __v: { type: "integer" }
                        }
                    }
                ]
            },
            ReseniaInput: {
                type: "object",
                properties: {
                    texto: { type: "string" },
                    cantidadEstrellas: { type: "integer", minimum: 1, maximum: 5 }
                }
            },
            LibroUsuario: {
                type: "object",
                required: ["_id", "usuario", "libro", "estado"],
                properties: {
                    _id: { type: "string" },
                    usuario: { type: "string" },
                    libro: { $ref: "#/components/schemas/Libro" },
                    resenia: {
                        type: "object",
                        allOf: [{ $ref: "#/components/schemas/ReseniaInput" }],
                        nullable: true
                    },
                    diaInicio: { type: "string", format: "date-time", nullable: true },
                    diasDeLectura: {
                        oneOf: [
                            { type: "integer" },
                            { type: "array", items: {} }
                        ]
                    },
                    diaFin: { type: "string", format: "date-time", nullable: true },
                    estado: {
                        type: "string",
                        enum: ["pendiente", "leyendo", "terminado"],
                        nullable: true
                    },
                    esFavorito: { type: "boolean" },
                    loTengo: { type: "boolean" }
                }
            },
            LibroUsuarioInput: {
                type: "object",
                required: ["libro"],
                properties: {
                    libro: {
                        type: "string",
                        description: "ID del libro asociado"
                    },
                    resenia: {
                        type: "object",
                        allOf: [{ $ref: "#/components/schemas/ReseniaInput" }],
                        nullable: true
                    },
                    diaInicio: { type: "string", format: "date-time", nullable: true },
                    diasDeLectura: {
                        oneOf: [
                            { type: "integer" },
                            { type: "array", items: {} }
                        ]
                    },
                    diaFin: { type: "string", format: "date-time", nullable: true },
                    estado: {
                        type: "string",
                        enum: ["pendiente", "leyendo", "terminado"],
                        nullable: true
                    },
                    esFavorito: { type: "boolean" },
                    loTengo: { type: "boolean" }
                }
            },
            PropiedadLibroInput: {
                type: "object",
                required: ["loTengo"],
                properties: {
                    loTengo: { type: "boolean" }
                }
            },
            Usuario: {
                type: "object",
                properties: {
                    id: { type: "string" },
                    nombre: { type: "string" },
                    apellido: { type: "string" },
                    mail: { type: "string" },
                    fechaNacimiento: { type: "string", format: "date-time" },
                    generosFavoritos: { type: "array", items: { type: "string" } }
                },
                required: ["id", "nombre", "apellido", "mail"]
            },
            UsuarioPublico: {
                type: "object",
                properties: {
                    id: { type: "string" },
                    nombre: { type: "string" },
                    apellido: { type: "string" },
                    cantidadSeguidores: { type: "integer" },
                    cantidadSeguidos: { type: "integer" },
                    siguiendo: { type: "boolean" }
                },
                required: ["id", "nombre", "apellido", "cantidadSeguidores", "siguiendo"]
            },
            UsuarioConexion: {
                type: "object",
                properties: {
                    id: { type: "string" },
                    nombre: { type: "string" },
                    apellido: { type: "string" }
                },
                required: ["id", "nombre", "apellido"]
            },
            LibroPublico: {
                type: "object",
                properties: {
                    id: { type: "string" },
                    nombre: { type: "string" },
                    autora: { type: "string" },
                    genero: { type: "string" },
                    imagen: { type: "string" }
                },
                required: ["id", "nombre", "autora"]
            },
            PerfilPublico: {
                type: "object",
                properties: {
                    usuario: { $ref: "#/components/schemas/UsuarioPublico" },
                    libros: {
                        type: "array",
                        items: {
                            type: "object",
                            properties: {
                                id: { type: "string" },
                                libro: { $ref: "#/components/schemas/LibroPublico" },
                                estado: {
                                    type: "string",
                                    enum: ["pendiente", "leyendo", "terminado"],
                                    nullable: true
                                },
                                loTengo: { type: "boolean" },
                                diaInicio: { type: "string", format: "date-time", nullable: true },
                                diaFin: { type: "string", format: "date-time", nullable: true },
                                resenia: {
                                    allOf: [{ $ref: "#/components/schemas/ReseniaInput" }],
                                    nullable: true
                                }
                            },
                            required: ["id", "libro", "estado"]
                        }
                    }
                },
                required: ["usuario", "libros"]
            },
            RegistroInput: {
                type: "object",
                required: ["nombre", "apellido", "mail", "fechaNacimiento", "password"],
                properties: {
                    nombre: { type: "string" },
                    apellido: { type: "string" },
                    mail: { type: "string", format: "email" },
                    fechaNacimiento: { type: "string", format: "date" },
                    password: { type: "string", minLength: 8, writeOnly: true }
                }
            },
            LoginInput: {
                type: "object",
                required: ["mail", "password"],
                properties: {
                    mail: { type: "string", format: "email" },
                    password: { type: "string", writeOnly: true }
                }
            },
            AuthResponse: {
                type: "object",
                properties: {
                    usuario: { $ref: "#/components/schemas/Usuario" }
                },
                required: ["usuario"]
            }
        },
        securitySchemes: {
            cookieAuth: {
                type: "apiKey",
                in: "cookie",
                name: "ridmi_token"
            }
        }
    }
};

export default openApiDocument;
