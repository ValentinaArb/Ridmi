import { useEffect, useState } from 'react'
import { traduccionesApi } from './api.js'

const traduccionesCache = new Map()
const TAMANIO_LOTE = 100

export function useTranslatedTexts(texts) {
  const claveTextos = JSON.stringify([...new Set(
    texts.filter((text) => typeof text === 'string' && text.trim()).map((text) => text.trim()),
  )])
  const [resultado, setResultado] = useState({ clave: '', traducciones: {}, error: '' })

  useEffect(() => {
    const pendientes = JSON.parse(claveTextos)
      .filter((text) => !traduccionesCache.has(text))
    if (pendientes.length === 0) return undefined

    const controller = new AbortController()
    let activo = true

    async function traducirPendientes() {
      try {
        for (let inicio = 0; inicio < pendientes.length; inicio += TAMANIO_LOTE) {
          const lote = pendientes.slice(inicio, inicio + TAMANIO_LOTE)
          const resultado = await traduccionesApi.toSpanish(lote, {
            signal: controller.signal,
          })
          if (!Array.isArray(resultado.traducciones)
            || resultado.traducciones.length !== lote.length
            || resultado.traducciones.some((text) => typeof text !== 'string')) {
            throw new Error('El servidor devolvió traducciones en un formato inesperado.')
          }

          const nuevasTraducciones = Object.fromEntries(
            lote.map((text, index) => {
              const translation = resultado.traducciones[index]
              traduccionesCache.set(text, translation)
              return [text, translation]
            }),
          )
          if (activo) {
            setResultado((actual) => ({
              clave: claveTextos,
              traducciones: {
                ...(actual.clave === claveTextos ? actual.traducciones : {}),
                ...nuevasTraducciones,
              },
              error: '',
            }))
          }
        }
      } catch (requestError) {
        if (!activo || controller.signal.aborted) return
        setResultado((actual) => ({
          clave: claveTextos,
          traducciones: actual.clave === claveTextos ? actual.traducciones : {},
          error: requestError.response?.data?.error || requestError.message,
        }))
      }
    }

    traducirPendientes()
    return () => {
      activo = false
      controller.abort()
    }
  }, [claveTextos])

  const textosActuales = JSON.parse(claveTextos)
  const traduccionesDisponibles = Object.fromEntries(
    textosActuales
      .filter((text) => traduccionesCache.has(text))
      .map((text) => [text, traduccionesCache.get(text)]),
  )
  const translations = resultado.clave === claveTextos
    ? { ...traduccionesDisponibles, ...resultado.traducciones }
    : traduccionesDisponibles
  const error = resultado.clave === claveTextos ? resultado.error : ''
  const traducir = (text) => (
    typeof text === 'string' ? translations[text.trim()] || text : text
  )

  return { traducir, error }
}
