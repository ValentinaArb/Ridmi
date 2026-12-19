import { useEffect, useState } from 'react'
import { librosUsuarioApi, usuariosApi } from './api.js'
import { deduplicateReadingEntries } from './bookUtils.js'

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

function Profile({ usuario, onOpenProfile }) {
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

  useEffect(() => {
    const controller = new AbortController()

    async function cargarMisLibros() {
      setEstadoCarga('cargando')
      setErrorCarga('')
      try {
        const registros = await librosUsuarioApi.list({ signal: controller.signal })
        if (!Array.isArray(registros)) {
          throw new Error('El servidor devolvió una respuesta inesperada.')
        }
        setMisLibros(deduplicateReadingEntries(registros))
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
          {favoriteGenres.length > 0
            ? (
              <div className="genre-list">
                {favoriteGenres.map((genre) => (
                  <span className="genre-chip" key={genre}>{genre}</span>
                ))}
              </div>
            )
            : <p className="detail-note">Todavía no agregaste géneros favoritos.</p>}
        </article>

        <article className="detail-card activity-card">
          <span className="eyebrow">TU ACTIVIDAD</span>
          <h2>Lecturas recientes</h2>
          {estadoCarga === 'listo' && misLibros.length > 0
            ? (
              <ul className="profile-activity-list">
                {misLibros.slice(0, 3).map((registro) => (
                  <li key={registro._id}>
                    <span>{registro.libro.nombre}</span>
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

      <section className="profile-library" aria-labelledby="profile-library-title">
        <div className="profile-library-heading">
          <div>
            <span className="eyebrow">TU COLECCIÓN PERSONAL</span>
            <h2 id="profile-library-title">Mis libros</h2>
          </div>
          {estadoCarga === 'listo' && (
            <span className="profile-library-count">{misLibros.length} libros</span>
          )}
        </div>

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
        {estadoCarga === 'listo' && misLibros.length === 0 && (
          <p className="api-message empty-library">
            Todavía no agregaste libros a tu biblioteca. Los que guardes aparecerán acá.
          </p>
        )}
        {estadoCarga === 'listo' && misLibros.length > 0 && (
          <div className="reading-grid">
            {misLibros.map((registro, index) => {
              const libro = registro.libro
              return (
                <article className="reading-card" key={registro._id}>
                  <div
                    className={`mini-cover ${index % 2 === 0 ? 'cover-terracotta' : 'cover-sage'}`}
                    aria-hidden="true"
                  >
                    <span className={index % 2 === 0 ? 'cover-sun' : 'cover-moon'} />
                    <span className="cover-title">{libro.nombre}</span>
                    <span className="cover-author">{libro.autora}</span>
                  </div>
                  <div className="reading-info">
                    <span className="card-kicker">
                      {estadosLectura[registro.estado] || 'En mi biblioteca'}
                    </span>
                    <h3>{libro.nombre}</h3>
                    <p>{libro.autora}</p>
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
