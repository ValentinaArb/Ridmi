import { useEffect, useMemo, useState } from 'react'
import { librosApi, librosUsuarioApi } from './api.js'
import BookCover from './BookCover.jsx'
import { useTranslatedTexts } from './useTranslatedTexts.js'
import { getGenres } from './bookUtils.js'

const estadosLectura = [
  { value: 'pendiente', label: 'Quiero leer' },
  { value: 'leyendo', label: 'Estoy leyendo' },
  { value: 'terminado', label: 'Ya lo leí' },
]
const TAMANIO_PAGINA_LIBROS = 24

const filtrosIniciales = {
  generos: [],
  autora: '',
  paginasDesde: '',
  paginasHasta: '',
  estrellasMinimas: '',
  estado: '',
}

function getLibroId(registro) {
  const libro = registro.libro
  return String(typeof libro === 'object' ? libro?._id || libro?.id : libro)
}

function matchesFilters(libro, filtros, estado) {
  const generosLibro = getGenres(libro.genero)
  if (filtros.generos.length > 0
    && !filtros.generos.some((genero) => generosLibro.includes(genero))) return false
  if (filtros.autora && libro.autora !== filtros.autora) return false
  if (filtros.paginasDesde && libro.cantidadPaginas < Number(filtros.paginasDesde)) return false
  if (filtros.paginasHasta && libro.cantidadPaginas > Number(filtros.paginasHasta)) return false
  if (filtros.estrellasMinimas
    && (typeof libro.estrellasPromedio !== 'number'
      || libro.estrellasPromedio < Number(filtros.estrellasMinimas))) {
    return false
  }
  if (filtros.estado && estado !== undefined && estado !== filtros.estado) return false
  return true
}

function matchesSearch(libro, query) {
  const normalizedQuery = query.trim().toLocaleLowerCase()
  if (!normalizedQuery) return true

  return [libro.nombre, libro.autora, ...getGenres(libro.genero)]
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
  const [paginaLibros, setPaginaLibros] = useState(1)
  const [totalLibros, setTotalLibros] = useState(0)
  const [cambiandoPaginaLibros, setCambiandoPaginaLibros] = useState(false)
  const [errorPaginacionLibros, setErrorPaginacionLibros] = useState('')
  const [reintento, setReintento] = useState(0)
  const [seccion, setSeccion] = useState('descubrir')
  const [busqueda, setBusqueda] = useState('')
  const [filtros, setFiltros] = useState(filtrosIniciales)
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
        const [paginaCatalogo, registros] = await Promise.all([
          librosApi.listPaginated({
            pagina: 1,
            limitePorPagina: TAMANIO_PAGINA_LIBROS,
          }, { signal: controller.signal }),
          librosUsuarioApi.list({ signal: controller.signal }),
        ])
        if (!Array.isArray(paginaCatalogo.objetos)
          || typeof paginaCatalogo.totalObjetos !== 'number'
          || !Array.isArray(registros)) {
          throw new Error('El servidor devolvió una respuesta inesperada.')
        }
        setLibros(paginaCatalogo.objetos)
        setPaginaLibros(1)
        setTotalLibros(paginaCatalogo.totalObjetos)
        setErrorPaginacionLibros('')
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

  const cambiarPaginaLibros = async (nuevaPagina) => {
    const totalPaginas = Math.ceil(totalLibros / TAMANIO_PAGINA_LIBROS)
    if (cambiandoPaginaLibros || nuevaPagina < 1 || nuevaPagina > totalPaginas) return
    setCambiandoPaginaLibros(true)
    setErrorPaginacionLibros('')
    try {
      const resultado = await librosApi.listPaginated({
        pagina: nuevaPagina,
        limitePorPagina: TAMANIO_PAGINA_LIBROS,
      })
      if (!Array.isArray(resultado.objetos) || typeof resultado.totalObjetos !== 'number') {
        throw new Error('El servidor devolvió una página de libros inesperada.')
      }
      setLibros(resultado.objetos)
      setPaginaLibros(nuevaPagina)
      setTotalLibros(resultado.totalObjetos)
    } catch (error) {
      setErrorPaginacionLibros(error.response?.data?.error || error.message)
    } finally {
      setCambiandoPaginaLibros(false)
    }
  }

  const librosEnMiLista = useMemo(
    () => new Set(misLibros.map(getLibroId)),
    [misLibros],
  )

  const librosParaOpciones = useMemo(
    () => [
      ...libros,
      ...misLibros.map((registro) => registro.libro).filter(Boolean),
    ],
    [libros, misLibros],
  )

  const generosDisponibles = useMemo(
    () => [...new Set(librosParaOpciones.flatMap((libro) => getGenres(libro.genero)))]
      .sort((primero, segundo) => primero.localeCompare(segundo, 'es')),
    [librosParaOpciones],
  )

  const autoresDisponibles = useMemo(
    () => [...new Set(librosParaOpciones.map((libro) => libro.autora).filter(Boolean))]
      .sort((primero, segundo) => primero.localeCompare(segundo, 'es')),
    [librosParaOpciones],
  )

  const librosParaDescubrir = useMemo(
    () => libros
      .filter((libro) => !librosEnMiLista.has(String(libro._id || libro.id)))
      .filter((libro) => matchesSearch(libro, busqueda))
      .filter((libro) => matchesFilters(libro, filtros)),
    [libros, librosEnMiLista, busqueda, filtros],
  )

  const misLibrosFiltrados = useMemo(
    () => misLibros
      .filter((registro) => (
        Boolean(registro.estado)
        && !(registro.loTengo === true && registro.estado === 'pendiente')
      ))
      .filter((registro) => matchesSearch(registro.libro, busqueda))
      .filter((registro) => matchesFilters(registro.libro, filtros, registro.estado)),
    [misLibros, busqueda, filtros],
  )
  const textosParaTraducir = [
    ...libros.flatMap((libro) => [libro.nombre, ...getGenres(libro.genero)]),
    ...misLibros.flatMap((registro) => (
      registro.libro ? [registro.libro.nombre, ...getGenres(registro.libro.genero)] : []
    )),
  ]
  const { traducir, error: errorTraduccion } = useTranslatedTexts(textosParaTraducir)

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

  const actualizarFiltro = (event) => {
    setFiltros((actuales) => ({ ...actuales, [event.target.name]: event.target.value }))
  }

  const alternarGenero = (genero) => {
    setFiltros((actuales) => ({
      ...actuales,
      generos: actuales.generos.includes(genero)
        ? actuales.generos.filter((actual) => actual !== genero)
        : [...actuales.generos, genero],
    }))
  }

  const limpiarFiltros = () => {
    setBusqueda('')
    setFiltros(filtrosIniciales)
  }

  const hayFiltrosActivos = Boolean(
    busqueda.trim() || Object.entries(filtros).some(([nombre, valor]) => (
      (Array.isArray(valor) ? valor.length > 0 : Boolean(valor))
        && (nombre !== 'estado' || seccion === 'mis-libros')
    )),
  )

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

        <section className="library-filter-panel" aria-label="Filtros de libros">
          <div className="library-filter-heading">
            <div>
              <span className="eyebrow">AJUSTÁ TU BÚSQUEDA</span>
              <h3>Filtros</h3>
            </div>
            <button
              className="text-button"
              disabled={!hayFiltrosActivos}
              onClick={limpiarFiltros}
              type="button"
            >
              Limpiar filtros
            </button>
          </div>
          <div className="library-filter-grid">
            <details className="library-genre-selector">
              <summary>
                <span>Géneros</span>
                <span>{filtros.generos.length > 0
                  ? `${filtros.generos.length} seleccionados`
                  : 'Todos los géneros'}
                </span>
              </summary>
              <div aria-label="Géneros disponibles" className="library-genre-options">
                {generosDisponibles.map((genero) => (
                  <label className="library-genre-option" key={genero}>
                    <input
                      checked={filtros.generos.includes(genero)}
                      onChange={() => alternarGenero(genero)}
                      type="checkbox"
                    />
                    <span>{traducir(genero)}</span>
                  </label>
                ))}
              </div>
            </details>
            <label>
              Autora o autor
              <select name="autora" onChange={actualizarFiltro} value={filtros.autora}>
                <option value="">Todas las personas</option>
                {autoresDisponibles.map((autora) => (
                  <option key={autora} value={autora}>{autora}</option>
                ))}
              </select>
            </label>
            <label>
              Páginas desde
              <input
                min="1"
                name="paginasDesde"
                onChange={actualizarFiltro}
                placeholder="Sin mínimo"
                type="number"
                value={filtros.paginasDesde}
              />
            </label>
            <label>
              Páginas hasta
              <input
                min="1"
                name="paginasHasta"
                onChange={actualizarFiltro}
                placeholder="Sin máximo"
                type="number"
                value={filtros.paginasHasta}
              />
            </label>
            <label>
              Puntuación mínima
              <select
                name="estrellasMinimas"
                onChange={actualizarFiltro}
                value={filtros.estrellasMinimas}
              >
                <option value="">Cualquier puntuación</option>
                {[4, 3, 2, 1].map((estrellas) => (
                  <option key={estrellas} value={estrellas}>{estrellas} estrellas o más</option>
                ))}
              </select>
            </label>
            {seccion === 'mis-libros' && (
              <label>
                Estado de lectura
                <select name="estado" onChange={actualizarFiltro} value={filtros.estado}>
                  <option value="">Todos los estados</option>
                  {estadosLectura.map((estado) => (
                    <option key={estado.value} value={estado.value}>{estado.label}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </section>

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
            Mis libros <span>{misLibrosFiltrados.length}</span>
          </button>
        </div>

        {errorTraduccion && (
          <p className="api-message api-error translation-error" role="alert">
            No se pudieron traducir algunos títulos o géneros. {errorTraduccion}
          </p>
        )}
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
            {seccion === 'descubrir' && (
              <p className="profile-library-count" role="status">
                Página {paginaLibros} de {Math.max(1, Math.ceil(totalLibros / TAMANIO_PAGINA_LIBROS))}
                {' · '}{totalLibros} libros
              </p>
            )}
            {librosVisibles.length > 0 && (
              <div className="reading-grid">
                {seccion === 'descubrir'
                  ? librosVisibles.map((libro, index) => (
                      <article className="reading-card" key={libro._id || libro.id}>
                        <BookCover index={index} libro={libro} />
                        <div className="reading-info">
                          {getGenres(libro.genero).length > 0 ? (
                            <div className="genre-tags">
                              {getGenres(libro.genero).map((genero) => (
                                <span className="card-kicker" key={genero}>{traducir(genero)}</span>
                              ))}
                            </div>
                          ) : <span className="card-kicker">LECTURA</span>}
                          <h3>{traducir(libro.nombre)}</h3>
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
                          <BookCover index={index} libro={libro} />
                          <div className="reading-info">
                            <span className="card-kicker">
                              {estadosLectura.find((estado) => estado.value === registro.estado)?.label}
                            </span>
                            <h3>{traducir(libro.nombre)}</h3>
                            {getGenres(libro.genero).length > 0 && (
                              <div className="genre-tags">
                                {getGenres(libro.genero).map((genero) => (
                                  <span className="card-kicker" key={genero}>{traducir(genero)}</span>
                                ))}
                              </div>
                            )}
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
                  {hayFiltrosActivos
                    ? libros.length < totalLibros
                      ? 'No encontramos coincidencias en los libros cargados.'
                      : 'No encontramos libros que coincidan con estos filtros.'
                    : seccion === 'descubrir'
                      ? libros.length < totalLibros
                        ? 'No quedan libros para mostrar en esta página.'
                        : 'Ya agregaste todos los libros disponibles a tu biblioteca.'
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
            {seccion === 'descubrir' && totalLibros > TAMANIO_PAGINA_LIBROS && (
              <div className="pagination-actions">
                {errorPaginacionLibros && (
                  <p className="api-message api-error" role="alert">{errorPaginacionLibros}</p>
                )}
                <div className="pagination-controls" aria-label="Paginación del catálogo">
                  <button
                    className="secondary-button"
                    disabled={cambiandoPaginaLibros || paginaLibros <= 1}
                    onClick={() => cambiarPaginaLibros(paginaLibros - 1)}
                    type="button"
                  >
                    Anterior
                  </button>
                  <span>Página {paginaLibros} de {Math.ceil(totalLibros / TAMANIO_PAGINA_LIBROS)}</span>
                  <button
                    className="secondary-button"
                    disabled={cambiandoPaginaLibros
                      || paginaLibros >= Math.ceil(totalLibros / TAMANIO_PAGINA_LIBROS)}
                    onClick={() => cambiarPaginaLibros(paginaLibros + 1)}
                    type="button"
                  >
                    Siguiente
                  </button>
                </div>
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
            <p className="modal-book-title">
              {traducir(libroSeleccionado.nombre)} · {libroSeleccionado.autora}
            </p>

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
