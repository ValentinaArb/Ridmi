export function normalizeBookText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase()
}

export function getBookIdentity(libro) {
  const nombre = normalizeBookText(libro?.nombre)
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
