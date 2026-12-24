import { useEffect, useState } from 'react'
import { authApi } from './api.js'
import Community from './Community.jsx'
import AuthForm from './AuthForm.jsx'
import Home from './Home.jsx'
import Library from './Library.jsx'
import Profile from './Profile.jsx'
import './App.css'

function ThemeIcon({ theme }) {
  if (theme === 'dark') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.1 15.5A8.5 8.5 0 0 1 8.5 3.9 8.5 8.5 0 1 0 20.1 15.5Z" />
    </svg>
  )
}

function NavIcon({ view }) {
  if (view === 'home') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 11.5 12 4l9 7.5" />
        <path d="M5.5 10.5V20h13v-9.5M9 20v-6h6v6" />
      </svg>
    )
  }
  if (view === 'profile') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M5 21c.5-4.2 3-6.5 7-6.5s6.5 2.3 7 6.5" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 5.5h16v13H4zM9 5.5v13M15 5.5v13" />
    </svg>
  )
}

function App() {
  const [activeView, setActiveView] = useState('home')
  const [theme, setTheme] = useState(() => {
    const savedTheme = window.localStorage.getItem('ridmi-theme')
    if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })
  const [usuario, setUsuario] = useState(null)
  const [estadoSesion, setEstadoSesion] = useState('comprobando')
  const [errorConexion, setErrorConexion] = useState('')
  const [reintentoSesion, setReintentoSesion] = useState(0)
  const [visitaHome, setVisitaHome] = useState(0)
  const [perfilComunidadInicial, setPerfilComunidadInicial] = useState('')
  const [visitaComunidad, setVisitaComunidad] = useState(0)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem('ridmi-theme', theme)
  }, [theme])

  useEffect(() => {
    const controller = new AbortController()

    authApi.me({ signal: controller.signal })
      .then(({ usuario: usuarioActual }) => {
        setUsuario(usuarioActual)
        setEstadoSesion('autenticada')
        setErrorConexion('')
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        if (error.response?.status === 401) {
          setUsuario(null)
          setEstadoSesion('anonima')
          return
        }
        setErrorConexion(error.response?.data?.error || 'No se pudo conectar con el servidor.')
        setEstadoSesion('error')
      })

    return () => controller.abort()
  }, [reintentoSesion])

  const autenticar = async (modo, datos) => {
    const respuesta = modo === 'registro'
      ? await authApi.register(datos)
      : await authApi.login(datos)
    setUsuario(respuesta.usuario)
    setEstadoSesion('autenticada')
    setActiveView('home')
  }

  const cerrarSesion = async () => {
    try {
      await authApi.logout()
      setUsuario(null)
      setEstadoSesion('anonima')
      setActiveView('home')
    } catch (error) {
      setErrorConexion(error.response?.data?.error || 'No se pudo cerrar la sesión.')
    }
  }

  const showHome = () => {
    setActiveView('home')
    setVisitaHome((actual) => actual + 1)
  }
  const showLibrary = () => setActiveView('library')
  const showProfile = () => setActiveView('profile')
  const showCommunity = () => {
    setPerfilComunidadInicial('')
    setVisitaComunidad((actual) => actual + 1)
    setActiveView('community')
  }
  const showCommunityProfile = (userId) => {
    setPerfilComunidadInicial(userId)
    setVisitaComunidad((actual) => actual + 1)
    setActiveView('community')
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <button className="brand" type="button" onClick={showHome} aria-label="Ridmi, inicio">
            <span className="brand-mark" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span className="brand-name">Ridmi</span>
            <span className="brand-home">| Inicio</span>
          </button>

          {usuario && (
            <nav className="main-nav" aria-label="Navegación principal">
              <button
                className={activeView === 'home' ? 'nav-link active' : 'nav-link'}
                type="button"
                onClick={showHome}
                aria-current={activeView === 'home' ? 'page' : undefined}
                title="Inicio"
              >
                <NavIcon view="home" />
              </button>
              <button
                className={activeView === 'library' ? 'nav-link active' : 'nav-link'}
                type="button"
                title="Biblioteca"
                onClick={showLibrary}
                aria-current={activeView === 'library' ? 'page' : undefined}
              >
                <NavIcon view="library" />
              </button>
              <button
                className={activeView === 'profile' ? 'nav-link active' : 'nav-link'}
                type="button"
                onClick={showCommunity}
                aria-current={activeView === 'community' ? 'page' : undefined}
                title="Comunidad"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="9" cy="8" r="3" />
                  <circle cx="17" cy="9" r="2.5" />
                  <path d="M3.5 19c.5-3.8 2.6-6 5.5-6s5 2.2 5.5 6M14 14c1.2-1.2 2.5-1.8 4-1.8 2.2 0 3.7 1.7 4 4.8" />
                </svg>
              </button>
              <button
                className={activeView === 'profile' ? 'nav-link active' : 'nav-link'}
                type="button"
                onClick={showProfile}
                aria-current={activeView === 'profile' ? 'page' : undefined}
                title="Perfil"
              >
                <NavIcon view="profile" />
              </button>
              <button className="logout-button" type="button" onClick={cerrarSesion}>
                Salir
              </button>
            </nav>
          )}

          <button
            className="theme-toggle"
            type="button"
            onClick={() => setTheme((currentTheme) => currentTheme === 'light' ? 'dark' : 'light')}
            aria-label={theme === 'light' ? 'Activar modo oscuro' : 'Activar modo claro'}
            title={theme === 'light' ? 'Modo oscuro' : 'Modo claro'}
          >
            <ThemeIcon theme={theme} />
          </button>
        </div>
      </header>

      <main className="main-content">
        {estadoSesion === 'comprobando' && (
          <p className="session-message" role="status">Comprobando tu sesión...</p>
        )}
        {estadoSesion === 'error' && (
          <div className="session-message session-error" role="alert">
            <p>{errorConexion}</p>
            <button
              className="primary-button"
              type="button"
              onClick={() => setReintentoSesion((intento) => intento + 1)}
            >
              Reintentar
            </button>
          </div>
        )}
        {estadoSesion === 'anonima' && <AuthForm onAuthenticate={autenticar} />}
        {estadoSesion === 'autenticada' && (
          activeView === 'home'
            ? <Home key={visitaHome} />
            : activeView === 'library'
              ? <Library />
            : activeView === 'profile'
              ? (
                <Profile
                  onOpenProfile={showCommunityProfile}
                  onUsuarioUpdate={setUsuario}
                  usuario={usuario}
                />
              )
              : (
                <Community
                  initialProfileId={perfilComunidadInicial}
                  key={visitaComunidad}
                  usuarioActual={usuario}
                />
              )
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <button className="footer-brand" type="button" onClick={showHome}>ridmi</button>
          <p>Un lugar para volver a tus historias.</p>
          <span className="footer-credit">Hecho para leer a tu manera</span>
        </div>
      </footer>
    </div>
  )
}

export default App
