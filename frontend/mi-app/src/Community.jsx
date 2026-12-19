import { useEffect, useState } from 'react'
import { usuariosApi } from './api.js'
import { deduplicateReadingEntries, getGenres } from './bookUtils.js'
import { useTranslatedTexts } from './useTranslatedTexts.js'

const estadosLectura = {
  pendiente: 'Quiere leer',
  leyendo: 'Está leyendo',
  terminado: 'Ya lo leyó',
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10)
}

function FollowButton({ usuario, actualizando, onToggle }) {
  return (
    <button
      className={usuario.siguiendo ? 'community-follow-button following' : 'community-follow-button'}
      disabled={actualizando}
      onClick={() => onToggle(usuario)}
      type="button"
    >
      {actualizando ? 'Guardando...' : usuario.siguiendo ? 'Dejar de seguir' : 'Seguir'}
    </button>
  )
}

function Community({ usuarioActual, initialProfileId = '' }) {
  const [busqueda, setBusqueda] = useState('')
  const [resultados, setResultados] = useState([])
  const [sugerencias, setSugerencias] = useState([])
  const [estadoSugerencias, setEstadoSugerencias] = useState('inicial')
  const [errorSugerencias, setErrorSugerencias] = useState('')
  const [mostrarSugerencias, setMostrarSugerencias] = useState(false)
  const [reintentoBusqueda, setReintentoBusqueda] = useState(0)
  const [estadoBusqueda, setEstadoBusqueda] = useState('inicial')
  const [error, setError] = useState('')
  const [perfilId, setPerfilId] = useState(initialProfileId)
  const [perfil, setPerfil] = useState(null)
  const [estadoPerfil, setEstadoPerfil] = useState('inicial')
  const [usuarioActualizando, setUsuarioActualizando] = useState('')
  const [reintentoPerfil, setReintentoPerfil] = useState(0)
  const textosParaTraducir = (perfil?.libros || []).flatMap((registro) => (
    registro.libro ? [registro.libro.nombre, ...getGenres(registro.libro.genero)] : []
  ))
  const { traducir, error: errorTraduccion } = useTranslatedTexts(textosParaTraducir)

  useEffect(() => {
    if (!perfilId) return undefined

    const controller = new AbortController()
    async function cargarPerfil() {
      setEstadoPerfil('cargando')
      setError('')
      try {
        const resultado = await usuariosApi.publicProfile(perfilId, {
          signal: controller.signal,
        })
        setPerfil({
          usuario: resultado.usuario,
          libros: deduplicateReadingEntries(resultado.libros),
        })
        setEstadoPerfil('listo')
      } catch (requestError) {
        if (controller.signal.aborted) return
        setError(requestError.response?.data?.error || 'No se pudo cargar el perfil.')
        setEstadoPerfil('error')
      }
    }

    cargarPerfil()
    return () => controller.abort()
  }, [perfilId, reintentoPerfil])

  useEffect(() => {
    const texto = busqueda.trim()
    if (texto.length < 2 || perfilId) return undefined

    const controller = new AbortController()
    const timeout = setTimeout(async () => {
      setEstadoSugerencias('cargando')
      setErrorSugerencias('')
      try {
        const encontrados = await usuariosApi.searchPublic(texto, {
          signal: controller.signal,
        })
        setSugerencias(encontrados)
        setEstadoSugerencias('listo')
      } catch (requestError) {
        if (controller.signal.aborted) return
        setErrorSugerencias(
          requestError.response?.data?.error || 'No se pudieron cargar las sugerencias.',
        )
        setEstadoSugerencias('error')
      }
    }, 300)

    return () => {
      clearTimeout(timeout)
      controller.abort()
    }
  }, [busqueda, perfilId, reintentoBusqueda])

  const buscarUsuarios = async (event) => {
    event.preventDefault()
    const texto = busqueda.trim()
    if (texto.length < 2) {
      setError('Escribí al menos 2 caracteres para buscar.')
      setEstadoBusqueda('inicial')
      return
    }

    setError('')
    setMostrarSugerencias(false)
    setPerfilId('')
    setPerfil(null)
    setEstadoPerfil('inicial')
    setEstadoBusqueda('cargando')
    try {
      const encontrados = await usuariosApi.searchPublic(texto)
      setResultados(encontrados)
      setEstadoBusqueda('listo')
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'No se pudo buscar usuarios.')
      setEstadoBusqueda('error')
    }
  }

  const abrirPerfilPublico = (usuario, usuarios = resultados) => {
    setResultados(usuarios)
    setEstadoBusqueda('listo')
    setBusqueda(`${usuario.nombre} ${usuario.apellido}`)
    setMostrarSugerencias(false)
    setPerfilId(usuario.id)
  }

  const cambiarTextoBusqueda = (value) => {
    setBusqueda(value)
    setMostrarSugerencias(true)
    setSugerencias([])
    setEstadoSugerencias(value.trim().length >= 2 ? 'cargando' : 'inicial')
    setErrorSugerencias('')
    setEstadoBusqueda('inicial')
    setResultados([])
    setError('')
  }

  const cambiarSeguimiento = async (usuario) => {
    if (usuarioActualizando) return
    setUsuarioActualizando(usuario.id)
    setError('')
    try {
      if (usuario.siguiendo) {
        await usuariosApi.unfollow(usuarioActual.id, usuario.id)
      } else {
        await usuariosApi.follow(usuarioActual.id, usuario.id)
      }
      const siguiendo = !usuario.siguiendo
      const cantidadSeguidores = Math.max(
        0,
        usuario.cantidadSeguidores + (siguiendo ? 1 : -1),
      )
      const actualizar = (actual) => actual.id === usuario.id
        ? { ...actual, siguiendo, cantidadSeguidores }
        : actual
      setResultados((actuales) => actuales.map(actualizar))
      setPerfil((actual) => actual?.usuario.id === usuario.id
        ? { ...actual, usuario: actualizar(actual.usuario) }
        : actual)
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'No se pudo actualizar el seguimiento.')
    } finally {
      setUsuarioActualizando('')
    }
  }

  const librosFisicos = (perfil?.libros || []).filter((registro) => registro.loTengo)
  const gruposBiblioteca = [
    { titulo: 'Los tiene', libros: librosFisicos },
    {
      titulo: 'Quiere leer',
      libros: (perfil?.libros || []).filter((registro) => registro.estado === 'pendiente'),
    },
    {
      titulo: 'Está leyendo',
      libros: (perfil?.libros || []).filter((registro) => registro.estado === 'leyendo'),
    },
    {
      titulo: 'Leyó',
      libros: (perfil?.libros || []).filter((registro) => registro.estado === 'terminado'),
    },
  ]

  const renderBookCards = (libros, mostrarDetallesLectura = false) => (
    libros.length === 0
      ? <p className="api-message empty-library">Todavía no hay libros en esta sección.</p>
      : (
        <div className="reading-grid">
          {libros.map((registro, index) => (
            <article className="reading-card" key={`${registro.id}-${mostrarDetallesLectura ? 'lectura' : 'tenencia'}`}>
              <div
                className={`mini-cover ${index % 2 === 0 ? 'cover-terracotta' : 'cover-sage'}`}
                aria-hidden="true"
              >
                <span className={index % 2 === 0 ? 'cover-sun' : 'cover-moon'} />
                <span className="cover-title">{traducir(registro.libro.nombre)}</span>
                <span className="cover-author">{registro.libro.autora}</span>
              </div>
              <div className="reading-info">
                <span className="card-kicker">
                  {mostrarDetallesLectura ? estadosLectura[registro.estado] : 'Lo tiene'}
                </span>
                <h3>{traducir(registro.libro.nombre)}</h3>
                <p>{registro.libro.autora}</p>
                {getGenres(registro.libro.genero).length > 0 && (
                  <div className="genre-tags">
                    {getGenres(registro.libro.genero).map((genero) => (
                      <span className="card-kicker" key={genero}>{traducir(genero)}</span>
                    ))}
                  </div>
                )}
                {mostrarDetallesLectura && registro.estado === 'terminado'
                  && (registro.diaInicio || registro.diaFin) && (
                    <div className="book-meta">
                      {registro.diaInicio && <span>Empezado: {formatDate(registro.diaInicio)}</span>}
                      {registro.diaFin && <span>Terminado: {formatDate(registro.diaFin)}</span>}
                    </div>
                  )}
                {mostrarDetallesLectura && registro.estado === 'terminado' && registro.resenia && (
                  <p className="book-review">
                    {registro.resenia.cantidadEstrellas != null
                      && `★ ${registro.resenia.cantidadEstrellas} `}
                    {registro.resenia.texto}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )
  )

  return (
    <div className="community-page">
      <section className="community-intro">
        <span className="eyebrow"><span className="eyebrow-dot" /> COMUNIDAD RIDMI</span>
        <h1>Leemos <span>en compañía.</span></h1>
        <p>Encontrá lectores, descubrí sus lecturas y seguí sus historias.</p>
      </section>

      <form className="community-search" onSubmit={buscarUsuarios}>
        <label htmlFor="community-query">Buscar lectores</label>
        <div className="community-search-control">
          <input
            aria-autocomplete="list"
            aria-controls="community-suggestions"
            aria-expanded={mostrarSugerencias && busqueda.trim().length >= 2}
            autoComplete="off"
            id="community-query"
            maxLength={60}
            onChange={(event) => cambiarTextoBusqueda(event.target.value)}
            onFocus={() => {
              if (busqueda.trim().length >= 2) setMostrarSugerencias(true)
            }}
            placeholder="Nombre o apellido"
            type="search"
            value={busqueda}
          />
          <button className="primary-button" disabled={estadoBusqueda === 'cargando'} type="submit">
            {estadoBusqueda === 'cargando' ? 'Buscando...' : 'Buscar'}
          </button>
        </div>
        {mostrarSugerencias && busqueda.trim().length >= 2 && (
          <div className="community-suggestions" id="community-suggestions" role="listbox">
            {estadoSugerencias === 'cargando' && (
              <p role="status">Buscando lectores...</p>
            )}
            {estadoSugerencias === 'error' && (
              <div className="community-suggestions-error">
                <p role="alert">{errorSugerencias}</p>
                <button
                  className="text-button"
                  onClick={() => setReintentoBusqueda((actual) => actual + 1)}
                  type="button"
                >
                  Reintentar
                </button>
              </div>
            )}
            {estadoSugerencias === 'listo' && sugerencias.length === 0 && (
              <p>No encontramos lectores con ese nombre.</p>
            )}
            {estadoSugerencias === 'listo' && sugerencias.length > 0 && (
              <ul>
                {sugerencias.map((sugerencia) => (
                  <li key={sugerencia.id}>
                    <button
                      className="community-suggestion"
                      onClick={() => abrirPerfilPublico(sugerencia, sugerencias)}
                      role="option"
                      type="button"
                    >
                      <span className="community-avatar" aria-hidden="true">
                        {sugerencia.nombre.charAt(0).toLocaleUpperCase()}
                      </span>
                      <span>
                        <strong>{sugerencia.nombre} {sugerencia.apellido}</strong>
                        <small>{sugerencia.cantidadSeguidores} seguidores</small>
                      </span>
                      <span className="suggestion-arrow" aria-hidden="true">→</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </form>

      {error && !perfilId && (
        <p className="api-message api-error community-error" role="alert">{error}</p>
      )}

      {estadoBusqueda === 'inicial' && !perfilId && (
        <p className="api-message community-hint">
          Buscá por nombre o apellido para encontrar otros lectores.
        </p>
      )}
      {estadoBusqueda === 'error' && (
        <button className="text-button" onClick={buscarUsuarios} type="button">
          Intentar de nuevo
        </button>
      )}
      {estadoBusqueda === 'listo' && !perfilId && resultados.length === 0 && (
        <p className="api-message empty-library">No encontramos lectores con ese nombre.</p>
      )}
      {estadoBusqueda === 'listo' && !perfilId && resultados.length > 0 && (
        <section className="community-results" aria-label="Resultados de búsqueda">
          <h2>{resultados.length} {resultados.length === 1 ? 'lector encontrado' : 'lectores encontrados'}</h2>
          <div className="community-user-list">
            {resultados.map((resultado) => (
              <article className="community-user-card" key={resultado.id}>
                <div className="community-avatar" aria-hidden="true">
                  {resultado.nombre.charAt(0).toLocaleUpperCase()}
                </div>
                <div className="community-user-info">
                  <h3>{resultado.nombre} {resultado.apellido}</h3>
                  <p>{resultado.cantidadSeguidores} seguidores</p>
                  <button
                    className="text-button"
                    onClick={() => abrirPerfilPublico(resultado)}
                    type="button"
                  >
                    Ver lecturas <span aria-hidden="true">→</span>
                  </button>
                </div>
                <FollowButton
                  actualizando={usuarioActualizando === resultado.id}
                  onToggle={cambiarSeguimiento}
                  usuario={resultado}
                />
              </article>
            ))}
          </div>
        </section>
      )}

      {perfilId && (
        <section className="community-profile" aria-label="Perfil público">
          <button
            className="text-button community-back"
            onClick={() => {
              setPerfilId('')
              setPerfil(null)
              setEstadoPerfil('inicial')
              setError('')
            }}
            type="button"
          >
            ← Volver a los resultados
          </button>
          {estadoPerfil === 'cargando' && (
            <p className="api-message" role="status">Cargando perfil y lecturas...</p>
          )}
          {estadoPerfil === 'error' && (
            <div className="api-message api-error" role="alert">
              <p>{error}</p>
              <button
                className="text-button"
                onClick={() => setReintentoPerfil((actual) => actual + 1)}
                type="button"
              >
                Reintentar
              </button>
            </div>
          )}
          {estadoPerfil === 'listo' && perfil && (
            <>
              {error && <p className="api-message api-error" role="alert">{error}</p>}
              {errorTraduccion && (
                <p className="api-message api-error translation-error" role="alert">
                  No se pudieron traducir algunos títulos o géneros. {errorTraduccion}
                </p>
              )}
              <header className="community-profile-header">
                <div>
                  <span className="eyebrow">PERFIL LECTOR</span>
                  <h2>{perfil.usuario.nombre} {perfil.usuario.apellido}</h2>
                  <p>
                    {perfil.usuario.cantidadSeguidores} seguidores
                    <span aria-hidden="true"> · </span>
                    {perfil.usuario.cantidadSeguidos} seguidos
                  </p>
                </div>
                <FollowButton
                  actualizando={usuarioActualizando === perfil.usuario.id}
                  onToggle={cambiarSeguimiento}
                  usuario={perfil.usuario}
                />
              </header>
              <div className="community-book-heading">
                <div>
                  <span className="eyebrow">BIBLIOTECA PÚBLICA</span>
                  <h2>Su biblioteca</h2>
                </div>
                <span>{perfil.libros.length} libros</span>
              </div>
              {perfil.libros.length === 0 && (
                <p className="api-message empty-library">Todavía no agregó libros a su biblioteca.</p>
              )}
              {gruposBiblioteca.map((grupo) => (
                <section className="community-library-section" key={grupo.titulo}>
                  <div className="community-book-heading">
                    <h2>{grupo.titulo}</h2>
                    <span>{grupo.libros.length} libros</span>
                  </div>
                  {renderBookCards(grupo.libros, grupo.titulo !== 'Los tiene')}
                </section>
              ))}
            </>
          )}
        </section>
      )}
    </div>
  )
}

export default Community
