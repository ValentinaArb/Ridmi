import { useEffect, useState } from 'react'
import { librosUsuarioApi } from './api.js'
import BookCover from './BookCover.jsx'
import { getBookAuthorLabel, getBookTitle, getGenres } from './bookUtils.js'

const currentYear = new Date().getFullYear()

const estantes = [
  { estado: 'terminado', titulo: 'Ya lo leí' },
  { estado: 'leyendo', titulo: 'Leyendo' },
  { estado: 'pendiente', titulo: 'Quiero leer' },
]

function getShelfYear(registro, estado, fallbackYear) {
  const date = estado === 'terminado'
    ? registro.diaFin || registro.diaInicio
    : estado === 'leyendo'
      ? registro.diaInicio
      : registro.createdAt || registro.updatedAt
  const year = String(date || '').match(/^\d{4}/)?.[0]
  return year ? Number(year) : fallbackYear
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('es')
}

function BookShelf({ estado, titulo, registros }) {
  const [anio, setAnio] = useState(currentYear)
  const [registroExpandido, setRegistroExpandido] = useState('')
  const librosDelAnio = registros.filter(
    (registro) => getShelfYear(registro, estado, currentYear) === anio,
  )
  const libroDetalle = librosDelAnio.find((registro) => registro._id === registroExpandido)

  return (
    <section
      className={`book-shelf${libroDetalle ? ' has-expanded-book' : ''}`}
      aria-labelledby={`shelf-${estado}`}
    >
      <header className="book-shelf-heading">
        <div>
          <h2 id={`shelf-${estado}`}>{titulo}</h2>
          <span>{librosDelAnio.length} {librosDelAnio.length === 1 ? 'libro' : 'libros'}</span>
        </div>
        <div className="shelf-year-controls" aria-label={`Año de ${titulo}`}>
          <button
            aria-label={`Ver ${anio - 1}`}
            onClick={() => setAnio((actual) => actual - 1)}
            type="button"
          >
            ‹
          </button>
          <span aria-live="polite">{anio}</span>
          <button
            aria-label={`Ver ${anio + 1}`}
            onClick={() => setAnio((actual) => actual + 1)}
            type="button"
          >
            ›
          </button>
        </div>
      </header>

      {librosDelAnio.length > 0 ? (
        <div className="book-shelf-row">
          {librosDelAnio.map((registro, index) => {
            const title = getBookTitle(registro.libro) || 'Título no disponible'
            const expanded = registroExpandido === registro._id
            return (
              <div
                aria-expanded={expanded}
                aria-label={`Ver detalles de ${title}`}
                className={`shelf-book-spine${expanded ? ' expanded' : ''}`}
                key={registro._id}
                onClick={() => setRegistroExpandido((actual) => (
                  actual === registro._id ? '' : registro._id
                ))}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    setRegistroExpandido((actual) => (
                      actual === registro._id ? '' : registro._id
                    ))
                  }
                }}
                role="button"
                tabIndex={0}
              >
                <BookCover index={index} libro={registro.libro} />
                <span className="shelf-spine-title">{title}</span>
              </div>
            )
          })}
        </div>
      ) : (
        <p className="shelf-empty">No hay libros en este estante para {anio}.</p>
      )}

      {libroDetalle && (
        <article className="shelf-book-details">
          <BookCover index={librosDelAnio.indexOf(libroDetalle)} libro={libroDetalle.libro} />
          <div>
            <span className="eyebrow">{titulo} · {anio}</span>
            <h3>{getBookTitle(libroDetalle.libro) || 'Título no disponible'}</h3>
            {getBookAuthorLabel(libroDetalle.libro) && (
              <p className="shelf-book-author">{getBookAuthorLabel(libroDetalle.libro)}</p>
            )}
            {getGenres(libroDetalle.libro.genero).length > 0 && (
              <p className="shelf-book-genres">{getGenres(libroDetalle.libro.genero).join(' · ')}</p>
            )}
            {libroDetalle.libro.sinopsis && (
              <p className="shelf-book-synopsis">{libroDetalle.libro.sinopsis}</p>
            )}
            <div className="shelf-book-dates">
              {libroDetalle.diaInicio && <span>Empezado: {formatDate(libroDetalle.diaInicio)}</span>}
              {libroDetalle.diaFin && <span>Terminado: {formatDate(libroDetalle.diaFin)}</span>}
            </div>
            {libroDetalle.resenia && (
              <p className="shelf-book-review">
                {Number(libroDetalle.resenia.cantidadEstrellas) > 0
                  && `★ ${libroDetalle.resenia.cantidadEstrellas} `}
                {libroDetalle.resenia.texto}
              </p>
            )}
          </div>
        </article>
      )}
    </section>
  )
}

function Library() {
  const [registros, setRegistros] = useState([])
  const [estadoCarga, setEstadoCarga] = useState('cargando')
  const [errorCarga, setErrorCarga] = useState('')
  const [reintento, setReintento] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function cargarEstantes() {
      setEstadoCarga('cargando')
      setErrorCarga('')
      try {
        const resultado = await librosUsuarioApi.list({ signal: controller.signal })
        if (!Array.isArray(resultado)) {
          throw new Error('El servidor devolvió una lista de libros inesperada.')
        }
        setRegistros(resultado.filter((registro) => registro.libro && registro.estado))
        setEstadoCarga('listo')
      } catch (error) {
        if (controller.signal.aborted) return
        setErrorCarga(error.response?.data?.error || error.message)
        setEstadoCarga('error')
      }
    }

    cargarEstantes()
    return () => controller.abort()
  }, [reintento])

  return (
    <div className="library-shelves-page">
      <header className="library-shelves-title">
        <span className="eyebrow">MI BIBLIOTECA</span>
        <h1>Estantes por año</h1>
      </header>
      {estadoCarga === 'cargando' && (
        <p className="api-message" role="status">Cargando tus estantes...</p>
      )}
      {estadoCarga === 'error' && (
        <div className="api-message api-error" role="alert">
          <p>No pudimos cargar tus libros. {errorCarga}</p>
          <button
            className="text-button"
            onClick={() => setReintento((actual) => actual + 1)}
            type="button"
          >
            Reintentar
          </button>
        </div>
      )}
      {estadoCarga === 'listo' && estantes.map((estante) => (
        <BookShelf
          estado={estante.estado}
          key={estante.estado}
          registros={registros.filter((registro) => registro.estado === estante.estado)}
          titulo={estante.titulo}
        />
      ))}
    </div>
  )
}

export default Library
