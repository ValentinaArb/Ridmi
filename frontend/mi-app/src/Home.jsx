import { useEffect, useMemo, useState } from 'react'
import { librosApi, librosUsuarioApi } from './api.js'

const estadosLectura = [
  { value: 'pendiente', label: 'Quiero leer' },
  { value: 'leyendo', label: 'Estoy leyendo' },
  { value: 'terminado', label: 'Ya lo leí' },
]

function getLibroId(registro) {
  const libro = registro.libro
  return String(typeof libro === 'object' ? libro?._id || libro?.id : libro)
}

function matchesSearch(libro, query) {
  const normalizedQuery = query.trim().toLocaleLowerCase()
  if (!normalizedQuery) return true

  return [libro.nombre, libro.autora, libro.genero]
    .filter(Boolean)
    .some((value) => value.toLocaleLowerCase().includes(normalizedQuery))
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10)
}

function Home({ onShowProfile }) {
  const [libros, setLibros] = useState([])
  const [misLibros, setMisLibros] = useState([])
  const [estadoCarga, setEstadoCarga] = useState('cargando')
  const [errorCarga, setErrorCarga] = useState('')
  const [reintento, setReintento] = useState(0)
  const [seccion, setSeccion] = useState('descubrir')
  const [busqueda, setBusqueda] = useState('')
  const [libroSeleccionado, setLibroSeleccionado] = useState(null)
  const [registroSeleccionado, setRegistroSeleccionado] = useState(null)
  const [estadoFormulario, setEstadoFormulario] = useState('pendiente')
  const [diaInicio, setDiaInicio] = useState('')
  const [diaFin, setDiaFin] = useState('')
  const [textoResenia, setTextoResenia] = useState('')
  const [cantidadEstrellas, setCantidadEstrellas] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [errorAccion, setErrorAccion] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function cargarBiblioteca() {
      setEstadoCarga('cargando')
      setErrorCarga('')

      try {
        const [catalogo, registros] = await Promise.all([
          librosApi.list({ signal: controller.signal }),
          librosUsuarioApi.list({ signal: controller.signal }),
        ])
        if (!Array.isArray(catalogo) || !Array.isArray(registros)) {
          throw new Error('El servidor devolvió una respuesta inesperada.')
        }
        setLibros(catalogo)
        setMisLibros(registros.filter((registro) => registro.libro))
        setEstadoCarga('listo')
      } catch (error) {
        if (controller.signal.aborted) return
        setErrorCarga(error.response?.data?.error || error.message)
        setEstadoCarga('error')
      }
    }

    cargarBiblioteca()
    return () => controller.abort()
  }, [reintento])

  const librosEnMiLista = useMemo(
    () => new Set(misLibros.map(getLibroId)),
    [misLibros],
  )

  const librosParaDescubrir = useMemo(
    () => libros
      .filter((libro) => !librosEnMiLista.has(String(libro._id || libro.id)))
      .filter((libro) => matchesSearch(libro, busqueda)),
    [libros, librosEnMiLista, busqueda],
  )

  const misLibrosFiltrados = useMemo(
    () => misLibros.filter((registro) => matchesSearch(registro.libro, busqueda)),
    [misLibros, busqueda],
  )

  const abrirFormulario = (libro, registro = null) => {
    setLibroSeleccionado(libro)
    setRegistroSeleccionado(registro)
    setEstadoFormulario(registro?.estado || 'pendiente')
    setDiaInicio(formatDate(registro?.diaInicio))
    setDiaFin(formatDate(registro?.diaFin))
    setTextoResenia(registro?.resenia?.texto || '')
    setCantidadEstrellas(registro?.resenia?.cantidadEstrellas ?? '')
    setErrorAccion('')
  }

  const cerrarFormulario = () => {
    if (guardando) return
    setLibroSeleccionado(null)
    setRegistroSeleccionado(null)
    setErrorAccion('')
  }

  const guardarLibro = async (event) => {
    event.preventDefault()
    if (!libroSeleccionado) return

    setGuardando(true)
    setErrorAccion('')
    const esLeido = estadoFormulario === 'terminado'
    const resenia = esLeido && (textoResenia.trim() || cantidadEstrellas !== '')
      ? {
          ...(textoResenia.trim() ? { texto: textoResenia.trim() } : {}),
          ...(cantidadEstrellas !== '' ? { cantidadEstrellas: Number(cantidadEstrellas) } : {}),
        }
      : null
    const datos = {
      libro: libroSeleccionado._id || libroSeleccionado.id,
      estado: estadoFormulario,
      diaInicio: esLeido && diaInicio ? diaInicio : null,
      diaFin: esLeido && diaFin ? diaFin : null,
      resenia,
    }

    try {
      const resultado = registroSeleccionado
        ? await librosUsuarioApi.update(registroSeleccionado._id, datos)
        : await librosUsuarioApi.create(datos)
      const registroGuardado = { ...resultado, libro: libroSeleccionado }
      setMisLibros((registros) => (
        registroSeleccionado
          ? registros.map((registro) => (
              registro._id === registroGuardado._id ? registroGuardado : registro
            ))
          : [...registros, registroGuardado]
      ))
      setLibroSeleccionado(null)
      setRegistroSeleccionado(null)
      setSeccion('mis-libros')
    } catch (error) {
      setErrorAccion(error.response?.data?.error || 'No se pudo guardar el libro. Intentá de nuevo.')
    } finally {
      setGuardando(false)
    }
  }

  const quitarLibro = async (registro) => {
    try {
      await librosUsuarioApi.delete(registro._id)
      setMisLibros((actuales) => actuales.filter((item) => item._id !== registro._id))
    } catch (error) {
      setErrorCarga(error.response?.data?.error || 'No se pudo quitar el libro de tu lista.')
      setEstadoCarga('error')
    }
  }

  const librosVisibles = seccion === 'descubrir' ? librosParaDescubrir : misLibrosFiltrados

  return (
    <div className="home-page">
      <section className="welcome-section">
        <div className="welcome-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> TU RINCÓN DE LECTURA</span>
          <h1>Un buen libro<br />cambia el <span>ritmo.</span></h1>
          <p>
            Encontrá un momento para vos, retomá esa historia pendiente
            y guardá cada lectura en un solo lugar.
          </p>
          <button className="primary-button" type="button" onClick={onShowProfile}>
            Ir a mi perfil
            <span aria-hidden="true">↗</span>
          </button>
        </div>

        <div className="welcome-art" aria-label="Ilustración de libros y una taza">
          <div className="art-sun" />
          <div className="art-sparkle sparkle-one">✳</div>
          <div className="art-sparkle sparkle-two">✦</div>
          <div className="art-book book-back"><span>una pausa<br />entre páginas</span></div>
          <div className="art-book book-front"><span>HISTORIAS<br />PARA VOS</span><i /></div>
          <div className="art-cup"><span /></div>
          <div className="art-caption">leer también es<br />hacer una pausa</div>
        </div>
      </section>

      <section className="reading-section" aria-labelledby="reading-title">
        <div className="section-heading library-heading">
          <div>
            <span className="eyebrow">BUSCÁ Y ORGANIZÁ TUS LECTURAS</span>
            <h2 id="reading-title">Tu biblioteca</h2>
          </div>
          <label className="book-search">
            <span aria-hidden="true">⌕</span>
            <input
              aria-label="Buscar libros por título, autora o género"
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Buscar libros"
              type="search"
              value={busqueda}
            />
          </label>
        </div>

        <div className="library-tabs" role="tablist" aria-label="Secciones de tu biblioteca">
          <button
            aria-selected={seccion === 'descubrir'}
            className={seccion === 'descubrir' ? 'library-tab active' : 'library-tab'}
            onClick={() => setSeccion('descubrir')}
            role="tab"
            type="button"
          >
            Para descubrir <span>{librosParaDescubrir.length}</span>
          </button>
          <button
            aria-selected={seccion === 'mis-libros'}
            className={seccion === 'mis-libros' ? 'library-tab active' : 'library-tab'}
            onClick={() => setSeccion('mis-libros')}
            role="tab"
            type="button"
          >
            Mis libros <span>{misLibros.length}</span>
          </button>
        </div>

        {estadoCarga === 'cargando' && (
          <p className="api-message" role="status">Cargando tu biblioteca...</p>
        )}
        {estadoCarga === 'error' && (
          <div className="api-message api-error" role="alert">
            <p>No pudimos cargar tu biblioteca. {errorCarga}</p>
            <button
              className="text-button"
              type="button"
              onClick={() => setReintento((actual) => actual + 1)}
            >
              Reintentar <span aria-hidden="true">↻</span>
            </button>
          </div>
        )}
        {estadoCarga === 'listo' && (
          <>
            {librosVisibles.length > 0 && (
              <div className="reading-grid">
                {seccion === 'descubrir'
                  ? librosVisibles.map((libro, index) => (
                      <article className="reading-card" key={libro._id || libro.id}>
                        <div
                          className={`mini-cover ${index % 2 === 0 ? 'cover-terracotta' : 'cover-sage'}`}
                          aria-hidden="true"
                        >
                          <span className={index % 2 === 0 ? 'cover-sun' : 'cover-moon'} />
                          <span className="cover-title">{libro.nombre}</span>
                          <span className="cover-author">{libro.autora}</span>
                        </div>
                        <div className="reading-info">
                          <span className="card-kicker">{libro.genero || 'LECTURA'}</span>
                          <h3>{libro.nombre}</h3>
                          <p>{libro.autora}</p>
                          <div className="book-meta">
                            {libro.cantidadPaginas && <span>{libro.cantidadPaginas} páginas</span>}
                            {typeof libro.estrellasPromedio === 'number' && (
                              <span aria-label={`${libro.estrellasPromedio} estrellas`}>
                                ★ {libro.estrellasPromedio}
                              </span>
                            )}
                          </div>
                          <button
                            className="text-button"
                            type="button"
                            onClick={() => abrirFormulario(libro)}
                          >
                            Agregar a mis libros <span aria-hidden="true">→</span>
                          </button>
                        </div>
                      </article>
                    ))
                  : librosVisibles.map((registro, index) => {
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
                              {estadosLectura.find((estado) => estado.value === registro.estado)?.label}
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
                            <div className="book-actions">
                              <button
                                className="text-button"
                                type="button"
                                onClick={() => abrirFormulario(libro, registro)}
                              >
                                Cambiar estado
                              </button>
                              <button
                                className="remove-book-button"
                                type="button"
                                onClick={() => quitarLibro(registro)}
                              >
                                Quitar
                              </button>
                            </div>
                          </div>
                        </article>
                      )
                    })}
              </div>
            )}
            {librosVisibles.length === 0 && (
              <div className="api-message empty-library">
                <p>
                  {busqueda
                    ? 'No encontramos libros con esa búsqueda.'
                    : seccion === 'descubrir'
                      ? 'Ya agregaste todos los libros disponibles a tu biblioteca.'
                      : 'Todavía no agregaste libros a tu biblioteca.'}
                </p>
                {!busqueda && seccion === 'mis-libros' && (
                  <button
                    className="text-button"
                    type="button"
                    onClick={() => setSeccion('descubrir')}
                  >
                    Descubrir libros <span aria-hidden="true">→</span>
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </section>

      <section className="quote-strip" aria-label="Una nota para lectores">
        <span className="quote-mark" aria-hidden="true">“</span>
        <p>Leer no es llegar al final. Es disfrutar el camino, página a página.</p>
        <span className="quote-flower" aria-hidden="true">✳</span>
      </section>

      {libroSeleccionado && (
        <div className="modal-backdrop">
          <section
            aria-labelledby="book-form-title"
            aria-modal="true"
            className="book-modal"
            role="dialog"
          >
            <button
              aria-label="Cerrar"
              className="modal-close"
              disabled={guardando}
              onClick={cerrarFormulario}
              type="button"
            >
              ×
            </button>
            <span className="eyebrow">MI BIBLIOTECA</span>
            <h2 id="book-form-title">{registroSeleccionado ? 'Actualizar lectura' : 'Agregar libro'}</h2>
            <p className="modal-book-title">{libroSeleccionado.nombre} · {libroSeleccionado.autora}</p>

            <form className="book-form" onSubmit={guardarLibro}>
              <label>
                Estado de lectura
                <select
                  onChange={(event) => setEstadoFormulario(event.target.value)}
                  value={estadoFormulario}
                >
                  {estadosLectura.map((estado) => (
                    <option key={estado.value} value={estado.value}>{estado.label}</option>
                  ))}
                </select>
              </label>

              {estadoFormulario === 'terminado' && (
                <>
                  <div className="date-fields">
                    <label>
                      Empecé a leer <span>(opcional)</span>
                      <input
                        onChange={(event) => setDiaInicio(event.target.value)}
                        type="date"
                        value={diaInicio}
                      />
                    </label>
                    <label>
                      Terminé de leer <span>(opcional)</span>
                      <input
                        onChange={(event) => setDiaFin(event.target.value)}
                        type="date"
                        value={diaFin}
                      />
                    </label>
                  </div>
                  <label>
                    Estrellas <span>(opcional)</span>
                    <select
                      onChange={(event) => setCantidadEstrellas(event.target.value)}
                      value={cantidadEstrellas}
                    >
                      <option value="">Sin puntuación</option>
                      {[5, 4, 3, 2, 1].map((stars) => (
                        <option key={stars} value={stars}>{stars} {stars === 1 ? 'estrella' : 'estrellas'}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Reseña <span>(opcional)</span>
                    <textarea
                      onChange={(event) => setTextoResenia(event.target.value)}
                      placeholder="¿Qué te pareció?"
                      rows="3"
                      value={textoResenia}
                    />
                  </label>
                </>
              )}

              {errorAccion && <p className="auth-error" role="alert">{errorAccion}</p>}
              <div className="modal-actions">
                <button
                  className="secondary-button"
                  disabled={guardando}
                  onClick={cerrarFormulario}
                  type="button"
                >
                  Cancelar
                </button>
                <button className="primary-button" disabled={guardando} type="submit">
                  {guardando ? 'Guardando...' : 'Guardar en mis libros'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

export default Home
