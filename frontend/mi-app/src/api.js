import axios from 'axios'

const configuredApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api')
  .replace(/\/+$/, '')
const apiBaseUrl = /\/api$/i.test(configuredApiUrl)
  ? configuredApiUrl
  : `${configuredApiUrl}/api`

export const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 10000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

const getData = (request) => request.then(({ data }) => data)

export const authApi = {
  register: (usuario) => getData(api.post('/auth/register', usuario)),
  login: (credentials) => getData(api.post('/auth/login', credentials)),
  logout: () => getData(api.post('/auth/logout')),
  me: (config) => getData(api.get('/auth/me', config)),
}

export const traduccionesApi = {
  toSpanish: (texts, config) => getData(api.post('/traducciones/es', { texts }, config)),
}

export const librosApi = {
  list: (config) => getData(api.get('/libros', config)),
  listPaginated: (params, config) => getData(api.get('/libros/paginados', { ...config, params })),
  findById: (id) => getData(api.get(`/libros/${id}`)),
  create: (libro) => getData(api.post('/libros', libro)),
  update: (id, libro) => getData(api.put(`/libros/${id}`, libro)),
  delete: (id) => getData(api.delete(`/libros/${id}`)),
}

export const librosUsuarioApi = {
  list: (config) => getData(api.get('/libros-usuario', config)),
  listPaginated: (params, config) => getData(
    api.get('/libros-usuario/paginados', { ...config, params }),
  ),
  findById: (id) => getData(api.get(`/libros-usuario/${id}`)),
  create: (libroUsuario) => getData(api.post('/libros-usuario', libroUsuario)),
  update: (id, libroUsuario) => getData(api.put(`/libros-usuario/${id}`, libroUsuario)),
  delete: (id) => getData(api.delete(`/libros-usuario/${id}`)),
  addReview: (id, review) => getData(api.post(`/libros-usuario/${id}/resenia`, review)),
  updateReview: (id, review) => getData(api.patch(`/libros-usuario/${id}/resenia`, review)),
  deleteReview: (id) => getData(api.delete(`/libros-usuario/${id}/resenia`)),
  startReading: (id) => getData(api.patch(`/libros-usuario/${id}/empezar`)),
  finishReading: (id) => getData(api.patch(`/libros-usuario/${id}/terminar`)),
  abandonReading: (id) => getData(api.patch(`/libros-usuario/${id}/abandonar`)),
  markAsFavorite: (id) => getData(api.patch(`/libros-usuario/${id}/favorito`)),
  setOwned: (id, loTengo) => getData(
    api.patch(`/libros-usuario/${id}/tengo`, { loTengo }),
  ),
}

export const reseniasApi = {
  list: (config) => getData(api.get('/resenias', config)),
  listPaginated: (params) => getData(api.get('/resenias/paginados', { params })),
  findById: (id) => getData(api.get(`/resenias/${id}`)),
  create: (resenia) => getData(api.post('/resenias', resenia)),
  update: (id, resenia) => getData(api.put(`/resenias/${id}`, resenia)),
  updateText: (id, texto) => getData(api.patch(`/resenias/${id}/texto`, { texto })),
  updateStars: (id, cantidadEstrellas) => getData(
    api.patch(`/resenias/${id}/estrellas`, { cantidadEstrellas }),
  ),
  delete: (id) => getData(api.delete(`/resenias/${id}`)),
}

export const usuariosApi = {
  searchPublic: (query, config) => getData(
    api.get('/usuarios/buscar', { ...config, params: { q: query } }),
  ),
  publicProfile: (id, config) => getData(api.get(`/usuarios/${id}/perfil`, config)),
  connections: (id, config) => getData(api.get(`/usuarios/${id}/conexiones`, config)),
  addFavoriteGenre: (id, genero) => getData(
    api.post(`/usuarios/${id}/generos-favoritos`, { genero }),
  ),
  removeFavoriteGenre: (id, genero) => getData(
    api.delete(`/usuarios/${id}/generos-favoritos`, { data: { genero } }),
  ),
  follow: (idUsuario, idSeguido) => getData(
    api.post(`/usuarios/${idUsuario}/siguiendo/${idSeguido}`),
  ),
  unfollow: (idUsuario, idSeguido) => getData(
    api.delete(`/usuarios/${idUsuario}/siguiendo/${idSeguido}`),
  ),
}
