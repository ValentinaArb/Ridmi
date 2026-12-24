import { useEffect, useMemo, useRef, useState } from 'react'
import { librosApi, librosUsuarioApi } from './api.js'
import BookCover from './BookCover.jsx'
import {
  getBookAuthorLabel,
  getBookTitle,
  getGenres,
  hasBookTitle,
} from './bookUtils.js'

const estadosLectura = [
  { value: 'pendiente', label: 'quiero leer' },
  { value: 'leyendo', label: 'leyendo' },
  { value: 'terminado', label: 'leído' },
]
const TAMANIO_PAGINA_LIBROS = 50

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
  const paginas = getPositiveNumber(libro.cantidadPaginas)
  const estrellasPromedio = getPositiveNumber(libro.estrellasPromedio)
  if (filtros.generos.length > 0
    && !filtros.generos.some((genero) => generosLibro.includes(genero))) return false
  if (filtros.autora && libro.autora !== filtros.autora) return false
  if (filtros.paginasDesde && (paginas === null || paginas < Number(filtros.paginasDesde))) {
    return false
  }
  if (filtros.paginasHasta && (paginas === null || paginas > Number(filtros.paginasHasta))) {
    return false
  }
  if (filtros.estrellasMinimas
    && (estrellasPromedio === null || estrellasPromedio < Number(filtros.estrellasMinimas))) {
    return false
  }
  if (filtros.estado && estado !== undefined && estado !== filtros.estado) return false
  return true
}

function matchesSearch(libro, query) {
  const normalizedQuery = query.trim().toLocaleLowerCase()
  if (!normalizedQuery) return true

  return [getBookTitle(libro), libro.autora, ...getGenres(libro.genero)]
    .filter(Boolean)
    .some((value) => value.toLocaleLowerCase().includes(normalizedQuery))
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10)
}

function getPositiveNumber(value) {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : null
}

function Home() {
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
  const [diaInicio, setDiaInicio] = useState('')
  const [diaFin, setDiaFin] = useState('')
  const [textoResenia, setTextoResenia] = useState('')
  const [cantidadEstrellas, setCantidadEstrellas] = useState('')
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false)
  const [menuEstadoAbierto, setMenuEstadoAbierto] = useState('')
  const [estadosSeleccionados, setEstadosSeleccionados] = useState({})
  const [guardandoEstado, setGuardandoEstado] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [errorAccion, setErrorAccion] = useState('')
  const ultimaBusquedaCatalogo = useRef('')

  useEffect(() => {
    const controller = new AbortController()

    async function cargarBiblioteca() {
      setEstadoCarga('cargando')
      setErrorCarga('')
      ultimaBusquedaCatalogo.current = ''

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
        setLibros(paginaCatalogo.objetos.filter(hasBookTitle))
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

  useEffect(() => {
    if (estadoCarga !== 'listo') return undefined
    const termino = busqueda.trim()
    if (ultimaBusquedaCatalogo.current === termino) return undefined
    ultimaBusquedaCatalogo.current = termino

    const controller = new AbortController()
    const timeout = setTimeout(async () => {
      setCambiandoPaginaLibros(true)
      setErrorPaginacionLibros('')
      try {
        const resultado = await librosApi.listPaginated({
          pagina: 1,
          limitePorPagina: TAMANIO_PAGINA_LIBROS,
          q: termino,
        }, { signal: controller.signal })
        if (!Array.isArray(resultado.objetos) || typeof resultado.totalObjetos !== 'number') {
          throw new Error('El servidor devolvió una página de libros inesperada.')
        }
        setLibros(resultado.objetos.filter(hasBookTitle))
        setPaginaLibros(1)
        setTotalLibros(resultado.totalObjetos)
      } catch (error) {
        if (controller.signal.aborted) return
        setErrorPaginacionLibros(error.response?.data?.error || error.message)
      } finally {
        if (!controller.signal.aborted) setCambiandoPaginaLibros(false)
      }
    }, 250)

    return () => {
      clearTimeout(timeout)
      controller.abort()
    }
  }, [busqueda, estadoCarga])

  const cambiarPaginaLibros = async (nuevaPagina) => {
    const totalPaginas = Math.ceil(totalLibros / TAMANIO_PAGINA_LIBROS)
    if (cambiandoPaginaLibros || nuevaPagina < 1 || nuevaPagina > totalPaginas) return
    setCambiandoPaginaLibros(true)
    setErrorPaginacionLibros('')
    try {
      const resultado = await librosApi.listPaginated({
        pagina: nuevaPagina,
        limitePorPagina: TAMANIO_PAGINA_LIBROS,
        q: busqueda.trim(),
      })
      if (!Array.isArray(resultado.objetos) || typeof resultado.totalObjetos !== 'number') {
        throw new Error('El servidor devolvió una página de libros inesperada.')
      }
      setLibros(resultado.objetos.filter(hasBookTitle))
      setPaginaLibros(nuevaPagina)
      setTotalLibros(resultado.totalObjetos)
    } catch (error) {
      setErrorPaginacionLibros(error.response?.data?.error || error.message)
    } finally {
      setCambiandoPaginaLibros(false)
    }
  }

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
      .filter((libro) => matchesSearch(libro, busqueda))
      .filter((libro) => matchesFilters(libro, filtros)),
    [libros, busqueda, filtros],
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
  const abrirFormulario = (libro, registro = null) => {
    setLibroSeleccionado(libro)
    setRegistroSeleccionado(registro)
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

  const cambiarEstadoRapido = async (libro, nuevoEstado, registro = null) => {
    if (guardandoEstado) return
    const libroId = String(libro._id || libro.id)
    setGuardandoEstado(libroId)
    setErrorAccion('')

    try {
      if (registro) {
        const resultado = await librosUsuarioApi.update(registro._id, {
          libro: libroId,
          estado: nuevoEstado,
          diaInicio: registro.diaInicio || null,
          diaFin: registro.diaFin || null,
          resenia: registro.resenia || null,
        })
        setMisLibros((registros) => registros.map((actual) => (
          actual._id === registro._id ? { ...resultado, libro } : actual
        )))
      } else {
        const resultado = await librosUsuarioApi.create({
          libro: libroId,
          estado: nuevoEstado,
          diaInicio: null,
          diaFin: null,
          resenia: null,
        })
        setMisLibros((registros) => [...registros, { ...resultado, libro }])
      }
    } catch (error) {
      setErrorAccion(error.response?.data?.error || 'No se pudo cambiar el estado del libro.')
    } finally {
      setGuardandoEstado('')
      setMenuEstadoAbierto('')
    }
  }

  const seleccionarEstado = (libroId, nuevoEstado) => {
    setEstadosSeleccionados((actuales) => ({ ...actuales, [libroId]: nuevoEstado }))
    setMenuEstadoAbierto('')
  }

  const guardarEstadoSeleccionado = (libro, nuevoEstado, registro = null) => {
    if (nuevoEstado === 'terminado') {
      abrirFormulario(libro, registro)
      return
    }
    cambiarEstadoRapido(libro, nuevoEstado, registro)
  }

  const guardarLibro = async (event, omitirDetalles = false) => {
    event?.preventDefault()
    if (!libroSeleccionado) return

    setGuardando(true)
    setErrorAccion('')
    const resenia = omitirDetalles
      ? registroSeleccionado?.resenia || null
      : (textoResenia.trim() || cantidadEstrellas !== '')
        ? {
          ...(textoResenia.trim() ? { texto: textoResenia.trim() } : {}),
          ...(cantidadEstrellas !== '' ? { cantidadEstrellas: Number(cantidadEstrellas) } : {}),
        }
        : null
    const datos = {
      libro: libroSeleccionado._id || libroSeleccionado.id,
      estado: 'terminado',
      diaInicio: omitirDetalles ? registroSeleccionado?.diaInicio || null : diaInicio || null,
      diaFin: omitirDetalles ? registroSeleccionado?.diaFin || null : diaFin || null,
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
      setEstadosSeleccionados((actuales) => ({
        ...actuales,
        [String(libroSeleccionado._id || libroSeleccionado.id)]: 'terminado',
      }))
      setLibroSeleccionado(null)
      setRegistroSeleccionado(null)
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
      <section className="reading-section" aria-labelledby="reading-title">
        <div className="section-heading library-heading">
          <div>
            <span className="eyebrow">TU ESPACIO DE LECTURA</span>
            <h2 id="reading-title">Tu biblioteca</h2>
          </div>
          <label className="book-search">
            <span aria-hidden="true">⌕</span>
            <input
              aria-label="Buscar libros por título, autora o género"
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Buscar libro"
              type="search"
              value={busqueda}
            />
          </label>
          <button
            aria-label="Mostrar filtros"
            aria-expanded={filtrosAbiertos}
            className="home-filter-button"
            onClick={() => setFiltrosAbiertos((actual) => !actual)}
            type="button"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 6h16M7 12h10M10 18h4" />
            </svg>
          </button>
        </div>

        <div className={filtrosAbiertos ? 'library-layout filters-open' : 'library-layout'}>
          <div className="library-results">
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

            {errorAccion && !libroSeleccionado && (
              <p className="api-message api-error" role="alert">{errorAccion}</p>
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
                  ? librosVisibles.map((libro, index) => {
                    const paginas = getPositiveNumber(libro.cantidadPaginas)
                    const estrellas = getPositiveNumber(libro.estrellasPromedio)
                    const libroId = String(libro._id || libro.id)
                    const registroExistente = misLibros.find((registro) => getLibroId(registro) === libroId)
                    const estadoElegido = estadosSeleccionados[libroId]
                      || registroExistente?.estado
                      || 'pendiente'
                    const etiquetaEstado = estadosLectura.find(
                      (estado) => estado.value === estadoElegido,
                    )?.label || estadosLectura[0].label
                    return (
                      <article className="reading-card" key={libro._id || libro.id}>
                        <div className="cover-hover-wrap">
                          <BookCover index={index} libro={libro} />
                          {registroExistente && (
                            <span className="book-status-badge">
                              En: {estadosLectura.find(
                                (estado) => estado.value === registroExistente.estado,
                              )?.label || estadosLectura[0].label}
                            </span>
                          )}
                          <div className="cover-hover-actions">
                            <div className="cover-status-menu">
                              <button
                                aria-expanded={menuEstadoAbierto === libroId}
                                className="cover-status-button"
                                disabled={Boolean(guardandoEstado)}
                                onClick={() => setMenuEstadoAbierto((actual) => (
                                  actual === libroId ? '' : libroId
                                ))}
                                type="button"
                              >
                                {etiquetaEstado}
                                <span aria-hidden="true">{menuEstadoAbierto === libroId ? '⌃' : '⌄'}</span>
                              </button>
                              {menuEstadoAbierto === libroId && (
                                <div className="cover-status-options" role="menu">
                                  {estadosLectura.map((estado) => (
                                    <button
                                      className={estadoElegido === estado.value ? 'selected' : ''}
                                      disabled={Boolean(guardandoEstado)}
                                      key={estado.value}
                                      onClick={() => seleccionarEstado(libroId, estado.value)}
                                      role="menuitem"
                                      type="button"
                                    >
                                      {estado.label}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                            <button
                              aria-label={`Guardar como ${etiquetaEstado}`}
                              className="cover-detail-button"
                              disabled={Boolean(guardandoEstado)}
                              onClick={() => guardarEstadoSeleccionado(
                                libro,
                                estadoElegido,
                                registroExistente,
                              )}
                              title={`Guardar como ${etiquetaEstado}`}
                              type="button"
                            >
                              <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M5 3v18M5 4h10l-2.5 5L15 14H5" />
                              </svg>
                            </button>
                          </div>
                        </div>
                        <div className="reading-info">
                          {getGenres(libro.genero).length > 0 ? (
                            <div className="genre-tags">
                              {getGenres(libro.genero).map((genero) => (
                                <span className="card-kicker" key={genero}>{genero}</span>
                              ))}
                            </div>
                          ) : <span className="card-kicker">LECTURA</span>}
                          <h3>{getBookTitle(libro) || 'Título no disponible'}</h3>
                          {getBookAuthorLabel(libro) && <p>{getBookAuthorLabel(libro)}</p>}
                          {(paginas !== null || estrellas !== null) && (
                            <div className="book-meta">
                              {paginas !== null && <span>{paginas} páginas</span>}
                              {estrellas !== null && (
                                <span aria-label={`${estrellas} estrellas`}>
                                  ★ {estrellas}
                                </span>
                              )}
                            </div>
                          )}
                          <button
                            className="text-button"
                            type="button"
                            onClick={() => guardarEstadoSeleccionado(libro, 'pendiente')}
                          >
                            Agregar a mis libros <span aria-hidden="true">→</span>
                          </button>
                        </div>
                      </article>
                    )
                  })
                  : librosVisibles.map((registro, index) => {
                      const libro = registro.libro
                      const libroId = getLibroId(registro)
                      const estadoElegido = estadosSeleccionados[libroId] || registro.estado
                      const etiquetaEstado = estadosLectura.find(
                        (estado) => estado.value === estadoElegido,
                      )?.label || estadosLectura[0].label
                      return (
                        <article className="reading-card" key={registro._id}>
                          <div className="cover-hover-wrap">
                            <BookCover index={index} libro={libro} />
                            <span className="book-status-badge">
                              En: {estadosLectura.find(
                                (estado) => estado.value === registro.estado,
                              )?.label || estadosLectura[0].label}
                            </span>
                            <div className="cover-hover-actions">
                              <div className="cover-status-menu">
                                <button
                                  aria-expanded={menuEstadoAbierto === libroId}
                                  className="cover-status-button"
                                  disabled={Boolean(guardandoEstado)}
                                  onClick={() => setMenuEstadoAbierto((actual) => (
                                    actual === libroId ? '' : libroId
                                  ))}
                                  type="button"
                                >
                                  {etiquetaEstado}
                                  <span aria-hidden="true">{menuEstadoAbierto === libroId ? '⌃' : '⌄'}</span>
                                </button>
                                {menuEstadoAbierto === libroId && (
                                  <div className="cover-status-options" role="menu">
                                    {estadosLectura.map((estado) => (
                                      <button
                                        className={estadoElegido === estado.value ? 'selected' : ''}
                                        disabled={Boolean(guardandoEstado)}
                                        key={estado.value}
                                        onClick={() => seleccionarEstado(libroId, estado.value)}
                                        role="menuitem"
                                        type="button"
                                      >
                                        {estado.label}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                              <button
                                aria-label={`Guardar como ${etiquetaEstado}`}
                                className="cover-detail-button"
                                disabled={Boolean(guardandoEstado)}
                                onClick={() => guardarEstadoSeleccionado(libro, estadoElegido, registro)}
                                title={`Guardar como ${etiquetaEstado}`}
                                type="button"
                              >
                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                  <path d="M5 3v18M5 4h10l-2.5 5L15 14H5" />
                                </svg>
                              </button>
                            </div>
                          </div>
                          <div className="reading-info">
                            <span className="card-kicker">
                              {etiquetaEstado}
                            </span>
                            <h3>{getBookTitle(libro) || 'Título no disponible'}</h3>
                            {getGenres(libro.genero).length > 0 && (
                              <div className="genre-tags">
                                {getGenres(libro.genero).map((genero) => (
                                  <span className="card-kicker" key={genero}>{genero}</span>
                                ))}
                              </div>
                            )}
                            {getBookAuthorLabel(libro) && <p>{getBookAuthorLabel(libro)}</p>}
                            {(registro.diaInicio || registro.diaFin) && (
                              <div className="book-meta">
                                {registro.diaInicio && <span>Empezado: {formatDate(registro.diaInicio)}</span>}
                                {registro.diaFin && <span>Terminado: {formatDate(registro.diaFin)}</span>}
                              </div>
                            )}
                            {registro.resenia && (
                              <p className="book-review">
                                {Number(registro.resenia.cantidadEstrellas) > 0
                                  && `★ ${registro.resenia.cantidadEstrellas} `}
                                {registro.resenia.texto}
                              </p>
                            )}
                            <div className="book-actions">
                              <button
                                className="text-button"
                                type="button"
                                onClick={() => guardarEstadoSeleccionado(libro, estadoElegido, registro)}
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
          </div>

          <aside className="library-filter-panel" aria-label="Filtros de libros">
            <div className="library-filter-heading">
              <h3>Filtros</h3>
              <button
                aria-label="Limpiar filtros"
                className="text-button"
                disabled={!hayFiltrosActivos}
                onClick={limpiarFiltros}
                type="button"
              >
                Limpiar
              </button>
            </div>
            <div className="library-filter-grid">
              <details className="library-genre-selector" open>
                <summary>
                  <span>Géneros</span>
                  <span>{filtros.generos.length > 0
                    ? `${filtros.generos.length} seleccionados`
                    : 'Todos'}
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
                      <span>{genero}</span>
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
              <div className="page-range-fields">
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
              </div>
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
          </aside>
        </div>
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
              {getBookTitle(libroSeleccionado) || 'Título no disponible'}
              {getBookAuthorLabel(libroSeleccionado)
                && ` · ${getBookAuthorLabel(libroSeleccionado)}`}
            </p>

            <form className="book-form" onSubmit={guardarLibro}>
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
                Sinopsis o reseña <span>(opcional)</span>
                <textarea
                  onChange={(event) => setTextoResenia(event.target.value)}
                  placeholder="¿Qué te pareció?"
                  rows="3"
                  value={textoResenia}
                />
              </label>

              {errorAccion && <p className="auth-error" role="alert">{errorAccion}</p>}
              <div className="modal-actions">
                <button
                  className="secondary-button"
                  disabled={guardando}
                  onClick={() => guardarLibro(null, true)}
                  type="button"
                >
                  Omitir
                </button>
                <button className="primary-button" disabled={guardando} type="submit">
                  {guardando ? 'Guardando...' : 'Guardar'}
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
