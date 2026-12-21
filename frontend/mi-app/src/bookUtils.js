export function normalizeBookText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase()
}

export function hasBookTitle(libro) {
  const nombre = getBookTitle(libro)
  return Boolean(nombre) && !/^nan$/i.test(nombre)
}

export function getBookTitle(libro) {
  return typeof libro?.nombre === 'string' ? libro.nombre.trim() : ''
}

export function getBookAuthorLabel(libro) {
  const autora = typeof libro?.autora === 'string' ? libro.autora.trim() : ''
  return autora && !/^nan$/i.test(autora) ? autora : ''
}

export function getGenres(value) {
  if (Array.isArray(value)) {
    return [...new Set(value.flatMap((genre) => getGenres(genre)).filter(Boolean))]
  }
  if (typeof value !== 'string') return []

  const text = value.trim()
  if (!text) return []

  const sinCorchetes = text.replace(/^\s*\[|\]\s*$/g, '').trim()
  if (!sinCorchetes) return []

  try {
    if (text.startsWith('[')) {
      const parsed = JSON.parse(text)
      if (Array.isArray(parsed)) return getGenres(parsed)
    }
  } catch {
    // El formato guardado puede usar comillas simples, por eso se parsea abajo.
  }

  return [...new Set(sinCorchetes
    .split(',')
    .map((genre) => genre.trim().replace(/^(['"])(.*)\1$/, '$2').trim())
    .filter(Boolean))]
}

export function getBookIdentity(libro) {
  let nombre = normalizeBookText(libro?.nombre)
  nombre = nombre.replace(/^(?:the|he)\s+/, '')
  const autora = normalizeBookText(libro?.autora)
  if (nombre && autora) return `book:${JSON.stringify([nombre, autora])}`

  return `id:${libro?._id || libro?.id || ''}`
}

export function deduplicateBooks(libros) {
  const seen = new Set()
  return libros.filter((libro) => {
    const identity = getBookIdentity(libro)
    if (seen.has(identity)) return false
    seen.add(identity)
    return true
  })
}

export function deduplicateReadingEntries(registros) {
  const seen = new Set()
  return registros.filter((registro) => {
    if (!registro.libro) return false
    const identity = getBookIdentity(registro.libro)
    if (seen.has(identity)) return false
    seen.add(identity)
    return true
  })
}
