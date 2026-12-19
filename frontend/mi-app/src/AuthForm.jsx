import { useState } from 'react'
import { GENEROS_DISPONIBLES } from './genres.js'

function getLatestAllowedBirthDate() {
  const now = new Date()
  const latestDate = new Date(Date.UTC(
    now.getUTCFullYear() - 12,
    now.getUTCMonth(),
    now.getUTCDate() - 1,
  ))
  return latestDate.toISOString().slice(0, 10)
}

function AuthForm({ onAuthenticate }) {
  const [modo, setModo] = useState('login')
  const [datos, setDatos] = useState({
    nombre: '',
    apellido: '',
    mail: '',
    fechaNacimiento: '',
    password: '',
    generosFavoritos: [],
  })
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const esRegistro = modo === 'registro'

  const actualizarCampo = (event) => {
    setDatos((actuales) => ({ ...actuales, [event.target.name]: event.target.value }))
  }

  const alternarGenero = (genero) => {
    setDatos((actuales) => {
      const seleccionados = actuales.generosFavoritos
      return {
        ...actuales,
        generosFavoritos: seleccionados.includes(genero)
          ? seleccionados.filter((actual) => actual !== genero)
          : seleccionados.length < 3
            ? [...seleccionados, genero]
            : seleccionados,
      }
    })
  }

  const enviar = async (event) => {
    event.preventDefault()
    setError('')
    setEnviando(true)
    try {
      await onAuthenticate(modo, datos)
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'No se pudo iniciar sesión. Probá de nuevo.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <span className="eyebrow"><span className="eyebrow-dot" /> TU RINCÓN DE LECTURA</span>
        <h1>{esRegistro ? 'Creá tu cuenta' : 'Qué bueno verte'}</h1>
        <p className="auth-description">
          {esRegistro
            ? 'Guardá tus libros y seguí tus lecturas a tu manera.'
            : 'Iniciá sesión para entrar a tu biblioteca personal.'}
        </p>

        <form className="auth-form" onSubmit={enviar}>
          {esRegistro && (
            <div className="auth-name-fields">
              <label>
                Nombre
                <input
                  autoComplete="given-name"
                  name="nombre"
                  onChange={actualizarCampo}
                  required
                  value={datos.nombre}
                />
              </label>
              <label>
                Apellido
                <input
                  autoComplete="family-name"
                  name="apellido"
                  onChange={actualizarCampo}
                  required
                  value={datos.apellido}
                />
              </label>
            </div>
          )}
          <label>
            Email
            <input
              autoComplete="email"
              name="mail"
              onChange={actualizarCampo}
              required
              type="email"
              value={datos.mail}
            />
          </label>
          {esRegistro && (
            <label>
              Fecha de nacimiento
              <input
                autoComplete="bday"
                max={getLatestAllowedBirthDate()}
                name="fechaNacimiento"
                onChange={actualizarCampo}
                required
                type="date"
                value={datos.fechaNacimiento}
              />
              <span className="auth-hint">Debés tener más de 12 años.</span>
            </label>
          )}
          {esRegistro && (
            <fieldset className="auth-genre-selection">
              <legend>Géneros favoritos <span>(opcional, hasta 3)</span></legend>
              <div className="genre-choice-list">
                {GENEROS_DISPONIBLES.map((genero) => {
                  const seleccionado = datos.generosFavoritos.includes(genero)
                  return (
                    <button
                      aria-pressed={seleccionado}
                      className={seleccionado ? 'genre-choice selected' : 'genre-choice'}
                      disabled={!seleccionado && datos.generosFavoritos.length >= 3}
                      key={genero}
                      onClick={() => alternarGenero(genero)}
                      type="button"
                    >
                      {genero}
                    </button>
                  )
                })}
              </div>
            </fieldset>
          )}
          <label>
            Contraseña
            <input
              autoComplete={esRegistro ? 'new-password' : 'current-password'}
              minLength={esRegistro ? 8 : undefined}
              name="password"
              onChange={actualizarCampo}
              required
              type="password"
              value={datos.password}
            />
          </label>

          {error && <p className="auth-error" role="alert">{error}</p>}

          <button className="primary-button auth-submit" disabled={enviando} type="submit">
            {enviando ? 'Un momento...' : esRegistro ? 'Crear cuenta' : 'Iniciar sesión'}
            {!enviando && <span aria-hidden="true">→</span>}
          </button>
        </form>

        <p className="auth-switch">
          {esRegistro ? '¿Ya tenés cuenta?' : '¿Primera vez por acá?'}
          {' '}
          <button
            type="button"
            onClick={() => {
              setModo(esRegistro ? 'login' : 'registro')
              setError('')
            }}
          >
            {esRegistro ? 'Iniciá sesión' : 'Crear cuenta'}
          </button>
        </p>
      </div>
    </section>
  )
}

export default AuthForm
