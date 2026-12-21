import { useEffect, useRef, useState } from 'react'
import { librosApi, librosUsuarioApi, usuariosApi } from './api.js'
import BookCover from './BookCover.jsx'
import {
  deduplicateBooks,
  deduplicateReadingEntries,
  getBookAuthorLabel,
  getBookTitle,
  getGenres,
} from './bookUtils.js'
import { GENEROS_DISPONIBLES } from './genres.js'

const TAMANIO_PAGINA_CATALOGO = 24

const estadosLectura = {
  pendiente: 'Quiero leer',
  leyendo: 'Estoy leyendo',
  terminado: 'Ya lo leí',
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10)
}

function Profile({ usuario, onOpenProfile, onUsuarioUpdate }) {
  const favoriteGenres = usuario.generosFavoritos || []
  const [misLibros, setMisLibros] = useState([])
  const [estadoCarga, setEstadoCarga] = useState('cargando')
  const [errorCarga, setErrorCarga] = useState('')
  const [reintento, setReintento] = useState(0)
  const [conexiones, setConexiones] = useState({ seguidores: [], seguidos: [] })
  const [estadoConexiones, setEstadoConexiones] = useState('cargando')
  const [errorConexiones, setErrorConexiones] = useState('')
  const [reintentoConexiones, setReintentoConexiones] = useState(0)
  const [tipoConexiones, setTipoConexiones] = useState('')
  const [generoEnProceso, setGeneroEnProceso] = useState('')
  const [errorGeneros, setErrorGeneros] = useState('')
  const [nuevoGenero, setNuevoGenero] = useState('')
  const [registroEnProceso, setRegistroEnProceso] = useState('')
  const [errorQuitarLibro, setErrorQuitarLibro] = useState('')
  const [catalogo, setCatalogo] = useState([])
  const [paginaCatalogo, setPaginaCatalogo] = useState(1)
  const [totalCatalogo, setTotalCatalogo] = useState(0)
  const [cambiandoPaginaCatalogo, setCambiandoPaginaCatalogo] = useState(false)
  const [errorPaginacionCatalogo, setErrorPaginacionCatalogo] = useState('')
  const ultimaBusquedaCatalogo = useRef('')
  const [busquedaCatalogo, setBusquedaCatalogo] = useState('')
  const [agregandoPropiedad, setAgregandoPropiedad] = useState('')
  const [errorPropiedad, setErrorPropiedad] = useState('')
  useEffect(() => {
    const controller = new AbortController()

    async function cargarMisLibros() {
      setEstadoCarga('cargando')
      setErrorCarga('')
      ultimaBusquedaCatalogo.current = ''
      try {
        const [registros, paginaLibros] = await Promise.all([
          librosUsuarioApi.list({ signal: controller.signal }),
          librosApi.listPaginated({
            pagina: 1,
            limitePorPagina: TAMANIO_PAGINA_CATALOGO,
          }, { signal: controller.signal }),
        ])
        if (!Array.isArray(registros)) {
          throw new Error('El servidor devolvió una respuesta inesperada.')
        }
        if (!Array.isArray(paginaLibros.objetos)
          || typeof paginaLibros.totalObjetos !== 'number') {
          throw new Error('El servidor devolvió una lista de libros inesperada.')
        }
        setMisLibros(deduplicateReadingEntries(registros))
        setCatalogo(deduplicateBooks(paginaLibros.objetos))
        setPaginaCatalogo(1)
        setTotalCatalogo(paginaLibros.totalObjetos)
        setErrorPaginacionCatalogo('')
        setEstadoCarga('listo')
      } catch (error) {
        if (controller.signal.aborted) return
        setErrorCarga(error.response?.data?.error || error.message)
        setEstadoCarga('error')
      }
    }

    cargarMisLibros()
    return () => controller.abort()
  }, [reintento])

  useEffect(() => {
    if (estadoCarga !== 'listo') return undefined
    const termino = busquedaCatalogo.trim()
    if (ultimaBusquedaCatalogo.current === termino) return undefined
    ultimaBusquedaCatalogo.current = termino

    const controller = new AbortController()
    const timeout = setTimeout(async () => {
      setCambiandoPaginaCatalogo(true)
      setErrorPaginacionCatalogo('')
      try {
        const resultado = await librosApi.listPaginated({
          pagina: 1,
          limitePorPagina: TAMANIO_PAGINA_CATALOGO,
          q: termino,
        }, { signal: controller.signal })
        if (!Array.isArray(resultado.objetos) || typeof resultado.totalObjetos !== 'number') {
          throw new Error('El servidor devolvió una página de libros inesperada.')
        }
        setCatalogo(deduplicateBooks(resultado.objetos))
        setPaginaCatalogo(1)
        setTotalCatalogo(resultado.totalObjetos)
      } catch (error) {
        if (controller.signal.aborted) return
        setErrorPaginacionCatalogo(error.response?.data?.error || error.message)
      } finally {
        if (!controller.signal.aborted) setCambiandoPaginaCatalogo(false)
      }
    }, 250)

    return () => {
      clearTimeout(timeout)
      controller.abort()
    }
  }, [busquedaCatalogo, estadoCarga])

  const cambiarPaginaCatalogo = async (nuevaPagina) => {
    const totalPaginas = Math.ceil(totalCatalogo / TAMANIO_PAGINA_CATALOGO)
    if (cambiandoPaginaCatalogo || nuevaPagina < 1 || nuevaPagina > totalPaginas) return
    setCambiandoPaginaCatalogo(true)
    setErrorPaginacionCatalogo('')
    try {
      const resultado = await librosApi.listPaginated({
        pagina: nuevaPagina,
        limitePorPagina: TAMANIO_PAGINA_CATALOGO,
        q: busquedaCatalogo.trim(),
      })
      if (!Array.isArray(resultado.objetos) || typeof resultado.totalObjetos !== 'number') {
        throw new Error('El servidor devolvió una página de libros inesperada.')
      }
      setCatalogo(deduplicateBooks(resultado.objetos))
      setPaginaCatalogo(nuevaPagina)
      setTotalCatalogo(resultado.totalObjetos)
    } catch (error) {
      setErrorPaginacionCatalogo(error.response?.data?.error || error.message)
    } finally {
      setCambiandoPaginaCatalogo(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()

    async function cargarConexiones() {
      setEstadoConexiones('cargando')
      setErrorConexiones('')
      try {
        const resultado = await usuariosApi.connections(usuario.id, {
          signal: controller.signal,
        })
        if (!Array.isArray(resultado.seguidores) || !Array.isArray(resultado.seguidos)) {
          throw new Error('El servidor devolvió una respuesta inesperada.')
        }
        setConexiones(resultado)
        setEstadoConexiones('listo')
      } catch (error) {
        if (controller.signal.aborted) return
        setErrorConexiones(error.response?.data?.error || error.message)
        setEstadoConexiones('error')
      }
    }

    cargarConexiones()
    return () => controller.abort()
  }, [usuario.id, reintentoConexiones])

  const leidos = misLibros.filter((registro) => registro.estado === 'terminado').length
  const enLectura = misLibros.filter((registro) => registro.estado === 'leyendo').length
  const favoritos = misLibros.filter((registro) => registro.esFavorito).length
  const registrosConLectura = misLibros.filter((registro) => (
    Boolean(registro.estado)
    && !(registro.loTengo === true && registro.estado === 'pendiente')
  ))
  const librosQueTengo = misLibros.filter((registro) => (
    registro.loTengo === true || registro.loTengo === 'true'
  ))
  const librosDisponibles = [...new Map(
    catalogo.map((libro) => [String(libro._id || libro.id), libro]),
  ).values()]
    .filter((libro) => {
      const texto = busquedaCatalogo.trim().toLocaleLowerCase()
      if (!texto) return true
      return [libro.nombre, libro.autora, ...getGenres(libro.genero)]
        .filter(Boolean)
        .some((value) => value.toLocaleLowerCase().includes(texto))
    })
  const totalPaginasCatalogo = Math.max(
    1,
    Math.ceil(totalCatalogo / TAMANIO_PAGINA_CATALOGO),
  )

  const cambiarGeneroFavorito = async (genero, agregar) => {
    if (generoEnProceso) return
    setGeneroEnProceso(genero)
    setErrorGeneros('')
    try {
      if (agregar) {
        await usuariosApi.addFavoriteGenre(usuario.id, genero)
      } else {
        await usuariosApi.removeFavoriteGenre(usuario.id, genero)
      }
      const generosFavoritos = agregar
        ? [...new Set([...favoriteGenres, genero])]
        : favoriteGenres.filter((actual) => actual !== genero)
      onUsuarioUpdate({ ...usuario, generosFavoritos })
      return true
    } catch (error) {
      setErrorGeneros(error.response?.data?.error || 'No se pudieron actualizar tus géneros.')
      return false
    } finally {
      setGeneroEnProceso('')
    }
  }

  const agregarGeneroPersonalizado = async (event) => {
    event.preventDefault()
    const genero = nuevoGenero.trim()
    if (!genero) {
      setErrorGeneros('Escribí el nombre del género que querés agregar.')
      return
    }
    if (favoriteGenres.some((actual) => actual.toLocaleLowerCase() === genero.toLocaleLowerCase())) {
      setErrorGeneros('Ese género ya está en tus favoritos.')
      return
    }
    if (await cambiarGeneroFavorito(genero, true)) setNuevoGenero('')
  }

  const agregarLibroQueTengo = async (libro) => {
    if (agregandoPropiedad) return
    const libroId = String(libro._id || libro.id)
    setAgregandoPropiedad(libroId)
    setErrorPropiedad('')
    try {
      const registroExistente = misLibros.find((registro) => (
        String(registro.libro?._id || registro.libro?.id || '') === libroId
      ))
      if (registroExistente) {
        const actualizado = await librosUsuarioApi.setOwned(registroExistente._id, true)
        setMisLibros((actuales) => actuales.map((registro) => (
          registro._id === registroExistente._id
            ? { ...actualizado, ...registro, loTengo: true, estado: actualizado.estado || null, libro: actualizado.libro || registro.libro }
            : registro
        )))
      } else {
        try {
          const creado = await librosUsuarioApi.create({
            libro: libroId,
            estado: null,
            loTengo: true,
          })
          setMisLibros((actuales) => [{
            ...creado,
            loTengo: true,
            libro: creado.libro || libro,
            estado: creado.estado || null,
          }, ...actuales])
        } catch (createError) {
          if (createError.response?.status !== 409) throw createError
          const registros = await librosUsuarioApi.list()
          const duplicado = registros.find((registro) => (
            String(registro.libro?._id || registro.libro?.id || '') === libroId
          ))
          if (!duplicado) throw createError
          const actualizado = await librosUsuarioApi.setOwned(duplicado._id, true)
          setMisLibros(registros.map((registro) => (
            registro._id === duplicado._id
              ? { ...actualizado, ...registro, loTengo: true, estado: actualizado.estado || null, libro: actualizado.libro || registro.libro }
              : registro
          )))
        }
      }
      const registrosActualizados = await librosUsuarioApi.list()
      setMisLibros(deduplicateReadingEntries(registrosActualizados))

    } catch (error) {
      setErrorPropiedad(error.response?.data?.error || 'No se pudo agregar el libro a los que tenés.')
    } finally {
      setAgregandoPropiedad('')
    }
  }

  const quitarLibroQueTengo = async (registro) => {
    if (agregandoPropiedad) return
    setAgregandoPropiedad(registro._id)
    setErrorPropiedad('')
    try {
      const actualizado = await librosUsuarioApi.setOwned(registro._id, false)
      setMisLibros((actuales) => actuales.map((actual) => (
        actual._id === registro._id
          ? { ...actualizado, ...actual, loTengo: false, libro: actualizado.libro || actual.libro }
          : actual
      )))
      const registrosActualizados = await librosUsuarioApi.list()
      setMisLibros(deduplicateReadingEntries(registrosActualizados))
    } catch (error) {
      setErrorPropiedad(error.response?.data?.error || 'No se pudo quitar el libro de los que tenés.')
    } finally {
      setAgregandoPropiedad('')
    }
  }

  const quitarLibro = async (registro) => {
    if (registroEnProceso) return
    setRegistroEnProceso(registro._id)
    setErrorQuitarLibro('')
    try {
      await librosUsuarioApi.delete(registro._id)
      setMisLibros((actuales) => actuales.filter((actual) => actual._id !== registro._id))
    } catch (error) {
      setErrorQuitarLibro(error.response?.data?.error || 'No se pudo quitar el libro de tu perfil.')
    } finally {
      setRegistroEnProceso('')
    }
  }

  return (
    <div className="profile-page">
      <section className="profile-intro">
        <span className="eyebrow"><span className="eyebrow-dot" /> TU ESPACIO PERSONAL</span>
        <h1>Perfil <span>lector</span></h1>
        <p>Un pequeño resumen de lo que te gusta leer.</p>
      </section>

      <section className="profile-card" aria-label="Información del perfil">
        <div className="profile-identity">
          <div className="profile-avatar" aria-hidden="true">L</div>
          <div>
            <span className="card-kicker">LECTOR/A</span>
            <h2>{usuario.nombre} {usuario.apellido}</h2>
            <p>{usuario.mail}</p>
          </div>
        </div>
        <div className="profile-divider" />
        <div className="profile-stats">
          <div className="profile-stat">
            <span className="stat-number">{estadoCarga === 'listo' ? leidos : '—'}</span>
            <span>libros leídos</span>
          </div>
          <div className="profile-stat">
            <span className="stat-number">{estadoCarga === 'listo' ? enLectura : '—'}</span>
            <span>en lectura</span>
          </div>
          <div className="profile-stat">
            <span className="stat-number">{estadoCarga === 'listo' ? favoritos : '—'}</span>
            <span>favoritos</span>
          </div>
          <div className="profile-stat">
            <span className="stat-number">{estadoCarga === 'listo' ? librosQueTengo.length : '—'}</span>
            <span>libros físicos</span>
          </div>
          <button
            aria-label={`Ver ${conexiones.seguidores.length} seguidores`}
            className="profile-stat profile-stat-button"
            disabled={estadoConexiones !== 'listo'}
            onClick={() => setTipoConexiones('seguidores')}
            type="button"
          >
            <span className="stat-number">
              {estadoConexiones === 'listo' ? conexiones.seguidores.length : '—'}
            </span>
            <span>seguidores</span>
          </button>
          <button
            aria-label={`Ver ${conexiones.seguidos.length} seguidos`}
            className="profile-stat profile-stat-button"
            disabled={estadoConexiones !== 'listo'}
            onClick={() => setTipoConexiones('seguidos')}
            type="button"
          >
            <span className="stat-number">
              {estadoConexiones === 'listo' ? conexiones.seguidos.length : '—'}
            </span>
            <span>seguidos</span>
          </button>
        </div>
      </section>

      {estadoConexiones === 'error' && (
        <div className="api-message api-error profile-connections-error" role="alert">
          <p>No pudimos cargar tus seguidores y seguidos. {errorConexiones}</p>
          <button
            className="text-button"
            onClick={() => setReintentoConexiones((actual) => actual + 1)}
            type="button"
          >
            Reintentar
          </button>
        </div>
      )}

      <section className="profile-details">
        <article className="detail-card">
          <span className="eyebrow">TUS GÉNEROS</span>
          <h2>Historias que te gustan</h2>
          {errorGeneros && <p className="auth-error" role="alert">{errorGeneros}</p>}
          {favoriteGenres.length > 0
            ? (
              <div className="genre-list">
                {favoriteGenres.map((genre) => (
                  <button
                    aria-label={`Quitar ${genre} de tus géneros favoritos`}
                    className="genre-chip genre-chip-button"
                    disabled={Boolean(generoEnProceso)}
                    key={genre}
                    onClick={() => cambiarGeneroFavorito(genre, false)}
                    type="button"
                  >
                    {genre} <span aria-hidden="true">×</span>
                  </button>
                ))}
              </div>
            )
            : <p className="detail-note">Todavía no agregaste géneros favoritos.</p>}
          <details className="genre-add-options">
            <summary>Agregar un género favorito</summary>
            <div className="genre-choice-list">
              {GENEROS_DISPONIBLES.filter((genre) => !favoriteGenres.includes(genre)).map((genre) => (
                <button
                  className="genre-choice"
                  disabled={Boolean(generoEnProceso)}
                  key={genre}
                  onClick={() => cambiarGeneroFavorito(genre, true)}
                  type="button"
                >
                  {genre}
                </button>
              ))}
            </div>
            <form className="genre-custom-form" onSubmit={agregarGeneroPersonalizado}>
              <label htmlFor="custom-favorite-genre">Otro género</label>
              <div>
                <input
                  id="custom-favorite-genre"
                  maxLength={50}
                  onChange={(event) => setNuevoGenero(event.target.value)}
                  placeholder="Escribí un género"
                  value={nuevoGenero}
                />
                <button
                  className="secondary-button"
                  disabled={Boolean(generoEnProceso)}
                  type="submit"
                >
                  Agregar
                </button>
              </div>
            </form>
          </details>
        </article>

        <article className="detail-card activity-card">
          <span className="eyebrow">TU ACTIVIDAD</span>
          <h2>Lecturas recientes</h2>
          {estadoCarga === 'listo' && registrosConLectura.length > 0
            ? (
              <ul className="profile-activity-list">
                {registrosConLectura.slice(0, 3).map((registro) => (
                  <li key={registro._id}>
                    <span>{getBookTitle(registro.libro) || 'Título no disponible'}</span>
                    <span>{estadosLectura[registro.estado] || 'En mi biblioteca'}</span>
                  </li>
                ))}
              </ul>
            )
            : (
              <div className="activity-empty">
                <span className="activity-icon" aria-hidden="true">✳</span>
                <p>
                  {estadoCarga === 'cargando'
                    ? 'Cargando tu actividad...'
                    : 'Cuando guardes libros, vas a ver tu actividad acá.'}
                </p>
              </div>
            )}
        </article>
      </section>

      <section className="owned-books-section" aria-labelledby="owned-books-title">
        <div className="profile-library-heading">
          <div>
            <span className="eyebrow">LIBROS EN TU CASA</span>
            <h2 id="owned-books-title">Los tengo</h2>
          </div>
          {estadoCarga === 'listo' && (
            <span className="profile-library-count">{librosQueTengo.length} libros</span>
          )}
        </div>

        {errorPropiedad && <p className="api-message api-error" role="alert">{errorPropiedad}</p>}

        <div className="owned-books-add">
          <label htmlFor="owned-book-search">Agregar un libro que tengas</label>
          <input
            id="owned-book-search"
            onChange={(event) => setBusquedaCatalogo(event.target.value)}
            placeholder="Buscar por título, autora o género"
            type="search"
            value={busquedaCatalogo}
          />
          {busquedaCatalogo.trim() && (
            <div className="owned-books-results">
              {librosDisponibles.map((libro) => (
                (() => {
                  const libroId = String(libro._id || libro.id)
                  const registroPropio = misLibros.find((registro) => (
                    String(registro.libro?._id || registro.libro?.id || '') === libroId
                    && (registro.loTengo === true || registro.loTengo === 'true')
                  ))
                  const esPropio = Boolean(registroPropio)
                  return (
                    <div className="owned-book-result" key={libro._id || libro.id}>
                    <BookCover compact index={0} libro={libro} />
                      <div>
                        <strong>{getBookTitle(libro) || 'Título no disponible'}</strong>
                        {getBookAuthorLabel(libro) && <span>{getBookAuthorLabel(libro)}</span>}
                      </div>
                      <button
                        className="text-button"
                        disabled={Boolean(agregandoPropiedad)}
                        onClick={() => (
                          esPropio
                            ? quitarLibroQueTengo(registroPropio)
                            : agregarLibroQueTengo(libro)
                        )}
                        type="button"
                      >
                        {agregandoPropiedad === libroId
                          || (registroPropio && agregandoPropiedad === registroPropio._id)
                          ? esPropio ? 'Quitando...' : 'Agregando...'
                          : esPropio ? 'Quitar' : 'Agregar'}
                      </button>
                    </div>
                  )
                })()
              ))}
              {librosDisponibles.length === 0 && (
                <p className="detail-note">
                  {totalPaginasCatalogo > 1
                    ? 'No encontramos coincidencias en esta página.'
                    : 'No encontramos libros disponibles con esa búsqueda.'}
                </p>
              )}
              {errorPaginacionCatalogo && (
                <p className="api-message api-error" role="alert">{errorPaginacionCatalogo}</p>
              )}
              {totalPaginasCatalogo > 1 && (
                <div className="pagination-controls" aria-label="Paginación del catálogo de libros físicos">
                  <button
                    className="secondary-button"
                    disabled={cambiandoPaginaCatalogo || paginaCatalogo <= 1}
                    onClick={() => cambiarPaginaCatalogo(paginaCatalogo - 1)}
                    type="button"
                  >
                    Anterior
                  </button>
                  <span>Página {paginaCatalogo} de {totalPaginasCatalogo}</span>
                  <button
                    className="secondary-button"
                    disabled={cambiandoPaginaCatalogo || paginaCatalogo >= totalPaginasCatalogo}
                    onClick={() => cambiarPaginaCatalogo(paginaCatalogo + 1)}
                    type="button"
                  >
                    Siguiente
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {estadoCarga === 'listo' && librosQueTengo.length === 0 && !busquedaCatalogo.trim() && (
          <p className="api-message empty-library">Todavía no agregaste libros físicos.</p>
        )}
        {estadoCarga === 'listo' && librosQueTengo.length > 0 && !busquedaCatalogo.trim() && (
          <div className="owned-books-list">
            {librosQueTengo.map((registro) => (
              <article className="owned-book-chip" key={registro._id}>
                <BookCover compact index={0} libro={registro.libro} />
                <div>
                  <strong>{getBookTitle(registro.libro) || 'Título no disponible'}</strong>
                  {getBookAuthorLabel(registro.libro)
                    && <span>{getBookAuthorLabel(registro.libro)}</span>}
                </div>
                <button
                  aria-label={`Quitar ${getBookTitle(registro.libro) || 'Título no disponible'} de los libros que tenés`}
                  disabled={Boolean(agregandoPropiedad)}
                  onClick={() => quitarLibroQueTengo(registro)}
                  type="button"
                >
                  {agregandoPropiedad === registro._id ? 'Quitando...' : 'Quitar'}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="profile-library" aria-labelledby="profile-library-title">
        <div className="profile-library-heading">
          <div>
            <span className="eyebrow">TU COLECCIÓN PERSONAL</span>
            <h2 id="profile-library-title">Mis libros</h2>
          </div>
          {estadoCarga === 'listo' && (
            <span className="profile-library-count">{registrosConLectura.length} libros</span>
          )}
        </div>

        {errorQuitarLibro && <p className="api-message api-error" role="alert">{errorQuitarLibro}</p>}
        {estadoCarga === 'cargando' && (
          <p className="api-message" role="status">Cargando tus libros...</p>
        )}
        {estadoCarga === 'error' && (
          <div className="api-message api-error" role="alert">
            <p>No pudimos cargar tus libros. {errorCarga}</p>
            <button
              className="text-button"
              type="button"
              onClick={() => setReintento((actual) => actual + 1)}
            >
              Reintentar <span aria-hidden="true">↻</span>
            </button>
          </div>
        )}
        {estadoCarga === 'listo' && registrosConLectura.length === 0 && (
          <p className="api-message empty-library">
            Todavía no agregaste libros a tu biblioteca. Los que guardes aparecerán acá.
          </p>
        )}
        {estadoCarga === 'listo' && registrosConLectura.length > 0 && (
          <div className="reading-grid">
            {registrosConLectura.map((registro, index) => {
              const libro = registro.libro
              return (
                <article className="reading-card" key={registro._id}>
                    <BookCover index={index} libro={libro} />
                  <div className="reading-info">
                    <span className="card-kicker">
                      {estadosLectura[registro.estado] || 'En mi biblioteca'}
                    </span>
                    <h3>{getBookTitle(libro) || 'Título no disponible'}</h3>
                    {getBookAuthorLabel(libro) && <p>{getBookAuthorLabel(libro)}</p>}
                    {getGenres(libro.genero).length > 0 && (
                      <div className="genre-tags">
                        {getGenres(libro.genero).map((genero) => (
                          <span className="card-kicker" key={genero}>{genero}</span>
                        ))}
                      </div>
                    )}
                    {(registro.diaInicio || registro.diaFin) && (
                      <div className="book-meta">
                        {registro.diaInicio && <span>Empezado: {formatDate(registro.diaInicio)}</span>}
                        {registro.diaFin && <span>Terminado: {formatDate(registro.diaFin)}</span>}
                      </div>
                    )}
                    {registro.resenia && (
                      <p className="book-review">
                        {registro.resenia.cantidadEstrellas != null
                          && `★ ${registro.resenia.cantidadEstrellas} `}
                        {registro.resenia.texto}
                      </p>
                    )}
                    <button
                      className="remove-book-button"
                      disabled={Boolean(registroEnProceso)}
                      onClick={() => quitarLibro(registro)}
                      type="button"
                    >
                      {registroEnProceso === registro._id ? 'Quitando...' : 'Quitar de mi perfil'}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {tipoConexiones && (
        <div
          className="modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setTipoConexiones('')
          }}
        >
          <section
            aria-labelledby="connections-title"
            aria-modal="true"
            className="book-modal connections-modal"
            role="dialog"
          >
            <button
              aria-label="Cerrar"
              className="modal-close"
              onClick={() => setTipoConexiones('')}
              type="button"
            >
              ×
            </button>
            <span className="eyebrow">TU COMUNIDAD</span>
            <h2 id="connections-title">
              {tipoConexiones === 'seguidores' ? 'Tus seguidores' : 'Personas que seguís'}
            </h2>
            {conexiones[tipoConexiones].length === 0
              ? (
                <p className="connections-empty">
                  {tipoConexiones === 'seguidores'
                    ? 'Todavía no tenés seguidores.'
                    : 'Todavía no seguís a nadie.'}
                </p>
              )
              : (
                <ul className="connections-list">
                  {conexiones[tipoConexiones].map((persona) => (
                    <li key={persona.id}>
                      <button
                        className="connection-person"
                        onClick={() => onOpenProfile(persona.id)}
                        type="button"
                      >
                        <span className="community-avatar" aria-hidden="true">
                          {persona.nombre.charAt(0).toLocaleUpperCase()}
                        </span>
                        <span>{persona.nombre} {persona.apellido}</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
          </section>
        </div>
      )}
    </div>
  )
}

export default Profile
