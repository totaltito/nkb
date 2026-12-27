import { useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import Biblioteca from './Biblioteca'
import Estudio from './Estudio'
import Conocimientos from './Conocimientos'
import Inicio from './Inicio'
import Tutorial from './Tutorial'
import Respaldo from './Respaldo'
import Papelera from './Papelera'
import Patologias from './Patologias'
import MiProgreso from './MiProgreso'
import BuscadorGlobal from './BuscadorGlobal'
import { crearVerificadorPin, verificarPin } from './bloqueo'
import { db } from './db'
import { activarClaveCifrado, aHexadecimal, crearSalCifrado, derivarClaveCifrado, desdeHexadecimal } from './seguridadLocal'
import './app.css'

type Seccion = 'inicio' | 'tutorial' | 'patologias' | 'biblioteca' | 'estudio' | 'conocimientos' | 'progreso' | 'papelera' | 'respaldo' | 'configuracion'
type Tema = 'cientifico' | 'elegante'
type Modo = 'claro' | 'oscuro'

const seccionesPrincipales: { id: Seccion; nombre: string; icono: string }[] = [
  { id: 'inicio', nombre: 'Inicio', icono: '⌂' },
  { id: 'patologias', nombre: 'Patologías', icono: '＋' },
  { id: 'biblioteca', nombre: 'Biblioteca', icono: '▤' },
  { id: 'estudio', nombre: 'Estudio', icono: '◉' },
  { id: 'conocimientos', nombre: 'Conocimientos', icono: '✧' },
  { id: 'progreso', nombre: 'Mi progreso', icono: '↗' },
]

const titulos: Record<Seccion, string> = {
  inicio: 'Tu espacio de aprendizaje',
  tutorial: 'Ruta guiada de aprendizaje',
  patologias: 'Patologías',
  biblioteca: 'Biblioteca científica',
  estudio: 'Estudio y autoevaluación',
  conocimientos: 'Conocimientos y apuntes',
  progreso: 'Mi progreso',
  papelera: 'Papelera',
  respaldo: 'Copias de seguridad',
  configuracion: 'Configuración',
}

function leer(): Seccion {
  const s = location.hash.slice(1)
  return s in titulos ? (s as Seccion) : 'inicio'
}

function leerPreferencia<T extends string>(clave: string, valores: T[], defecto: T): T {
  try {
    const valor = localStorage.getItem(clave)
    return valores.includes(valor as T) ? valor as T : defecto
  } catch {
    return defecto
  }
}

function Configuracion({ tema, modo, cambiarTema, cambiarModo, pinActivo, guardarPin, quitarPin }: {
  tema: Tema
  modo: Modo
  cambiarTema: (v: Tema) => void
  cambiarModo: (v: Modo) => void
  pinActivo: boolean
  guardarPin: (pin: string, confirmar: string) => Promise<boolean>
  quitarPin: (pin: string) => Promise<boolean>
}) {
  const [nuevoPin,setNuevoPin]=useState('')
  const [confirmacionPin,setConfirmacionPin]=useState('')
  const [pinActual,setPinActual]=useState('')
  const [mensajePin,setMensajePin]=useState('')
  async function guardarNuevoPin(){const ok=await guardarPin(nuevoPin,confirmacionPin);setMensajePin(ok?'PIN guardado. Se solicitará al abrir NKB.':'No se pudo guardar: usa seis dígitos y confirma que coincidan.');if(ok){setNuevoPin('');setConfirmacionPin('')}}
  async function desactivarPin(){const ok=await quitarPin(pinActual);setMensajePin(ok?'Bloqueo por PIN desactivado.':'PIN incorrecto.');if(ok)setPinActual('')}


  return (
    <section className="settings-page">
      <div className="page-intro">
        <p className="eyebrow">PERSONALIZA TU ESPACIO</p>
        <h2>Configuración</h2>
        <p>Elige la apariencia que te resulte más cómoda. Puedes cambiarla cuando quieras.</p>
      </div>
      <div className="settings-card">
        <h3>Estilo visual</h3>
        <p>Los dos estilos estarán disponibles en modo claro y oscuro.</p>
        <div className="theme-options">
          <button className={tema === 'cientifico' ? 'theme-choice selected' : 'theme-choice'} onClick={() => cambiarTema('cientifico')} aria-pressed={tema === 'cientifico'}>
            <span className="theme-swatch scientific-swatch" aria-hidden="true"><i /><i /></span>
            <strong>Científico</strong><small>Azul y turquesa</small>
          </button>
          <button className={tema === 'elegante' ? 'theme-choice selected' : 'theme-choice'} onClick={() => cambiarTema('elegante')} aria-pressed={tema === 'elegante'}>
            <span className="theme-swatch elegant-swatch" aria-hidden="true"><i /><i /></span>
            <strong>Elegante</strong><small>Azul oscuro, blanco y turquesa</small>
          </button>
        </div>
      </div>
      <div className="settings-card">
        <h3>Apariencia</h3>
        <div className="mode-options" role="group" aria-label="Modo de apariencia">
          <button className={modo === 'claro' ? 'mode-choice selected' : 'mode-choice'} onClick={() => cambiarModo('claro')} aria-pressed={modo === 'claro'}>☀ Claro</button>
          <button className={modo === 'oscuro' ? 'mode-choice selected' : 'mode-choice'} onClick={() => cambiarModo('oscuro')} aria-pressed={modo === 'oscuro'}>☾ Oscuro</button>
        </div>
      </div>
      <div className="settings-card">
        <h3>Bloqueo de acceso por PIN</h3>
        <p>Opcional. El PIN bloquea la interfaz al abrir NKB y puedes bloquearla manualmente desde la cabecera.</p>
        <p className="muted">El contenido de tu biblioteca también está cifrado en el almacenamiento local. Este PIN es un bloqueo adicional de la interfaz. Mantén activo el bloqueo de pantalla del teléfono. Si olvidas el PIN no hay recuperación automática: conserva una copia de seguridad. El acceso biométrico no está disponible en esta versión web.</p>
        <label>Nuevo PIN de 6 dígitos<input type="password" inputMode="numeric" maxLength={6} value={nuevoPin} onChange={e=>setNuevoPin(e.target.value.replace(/\D/g,'').slice(0,6))} placeholder="6 dígitos" /></label>
        <label>Confirmar PIN<input type="password" inputMode="numeric" maxLength={6} value={confirmacionPin} onChange={e=>setConfirmacionPin(e.target.value.replace(/\D/g,'').slice(0,6))} placeholder="Repite el PIN" /></label>
        <button className="button button-primary" onClick={()=>void guardarNuevoPin()}>{pinActivo?'Cambiar PIN':'Activar PIN'}</button>
        {pinActivo && <><label>PIN actual para desactivar<input type="password" inputMode="numeric" maxLength={6} value={pinActual} onChange={e=>setPinActual(e.target.value.replace(/\D/g,'').slice(0,6))} /></label><button className="button button-secondary" onClick={()=>void desactivarPin()}>Desactivar PIN</button></>}
        <p role="status">{mensajePin}</p>
      </div>
      <div className="settings-card">
        <h3>Acerca de NKB</h3>
        <p className="author-credit">Desarrollada por Raúl Hernández EU</p>
        <p className="muted">Nursing Knowledge Base · Biblioteca científica personal y entorno de aprendizaje para enfermería.</p>
      </div>
      <div className="settings-card">
        <h3>Herramientas</h3>
        <a className="utility-link" href="#papelera">Papelera <span>›</span></a>
        <a className="utility-link" href="#respaldo">Copias de seguridad <span>›</span></a>
      </div>
    </section>
  )
}

function VistaPreparacion({ seccion }: { seccion: 'patologias' | 'progreso' }) {
  const patologias = seccion === 'patologias'
  return (
    <section className="page-placeholder">
      <p className="eyebrow">{patologias ? 'BIBLIOTECA DE PATOLOGÍAS' : 'SEGUIMIENTO DEL APRENDIZAJE'}</p>
      <h2>{patologias ? 'Tu biblioteca de patologías está en preparación' : 'Tu progreso se irá construyendo contigo'}</h2>
      <p>{patologias
        ? 'Aquí estará el catálogo por sistemas, con espacios permanentes para estudiar cada patología. La primera ruta modelo será cardiovascular, comenzando por la estenosis mitral.'
        : 'En esta etapa puedes continuar utilizando tus casos, fichas y artículos. El seguimiento automático y los objetivos se incorporarán más adelante.'}</p>
      <div className="placeholder-note"><strong>{patologias ? 'Próxima etapa' : 'Mientras tanto'}</strong><span>{patologias ? 'Catálogo inicial y organización por sistemas.' : 'Tus datos actuales siguen guardados en este dispositivo.'}</span></div>
      <a className="text-link" href={patologias ? '#estudio' : '#inicio'}>{patologias ? 'Ir a casos de estudio' : 'Volver al inicio'} <span>→</span></a>
    </section>
  )
}

function App() {
  const [seccion, setSeccion] = useState<Seccion>(leer)
  const [restauraciones, setRestauraciones] = useState(0)
  const [tema, setTema] = useState<Tema>(() => leerPreferencia<Tema>('nkb-tema', ['cientifico', 'elegante'], 'cientifico'))
  const [modo, setModo] = useState<Modo>(() => leerPreferencia<Modo>('nkb-modo', ['claro', 'oscuro'], 'claro'))
  const [pinGuardado,setPinGuardado]=useState(()=>{try{return localStorage.getItem('nkb-pin-verificador')??''}catch{return ''}})
  const [bloqueado,setBloqueado]=useState(()=>{try{return Boolean(localStorage.getItem('nkb-pin-verificador'))}catch{return false}})
  const [pinIngresado,setPinIngresado]=useState('')
  const [errorBloqueo,setErrorBloqueo]=useState('')
  const [resultadoBusqueda,setResultadoBusqueda]=useState<{destino:string;tipo:string;id:string;modo?:'estudio'}|null>(null)

  useEffect(() => {
    const cambiar = () => {
      const siguiente = leer()
      setSeccion(siguiente)
      setResultadoBusqueda(actual => actual && actual.destino !== siguiente ? null : actual)
    }
    window.addEventListener('hashchange', cambiar)
    navigator.storage?.persist?.()
    return () => window.removeEventListener('hashchange', cambiar)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = tema
    document.documentElement.dataset.mode = modo
    try {
      localStorage.setItem('nkb-tema', tema)
      localStorage.setItem('nkb-modo', modo)
    } catch {
      // La aplicación sigue funcionando aunque el navegador no permita guardar preferencias.
    }
  }, [tema, modo])

  async function guardarPin(pin:string,confirmar:string){
    if(!/^\d{6}$/.test(pin)||pin!==confirmar)return false
    try{const verificador=await crearVerificadorPin(pin);localStorage.setItem('nkb-pin-verificador',verificador);setPinGuardado(verificador);setBloqueado(false);return true}catch{return false}
  }
  async function quitarPin(pin:string){
    if(!pinGuardado||!(await verificarPin(pin,pinGuardado)))return false
    try{localStorage.removeItem('nkb-pin-verificador');setPinGuardado('');setBloqueado(false);return true}catch{return false}
  }
  async function desbloquear(){
    if(await verificarPin(pinIngresado,pinGuardado)){setBloqueado(false);setPinIngresado('');setErrorBloqueo('')}
    else setErrorBloqueo('PIN incorrecto. Inténtalo de nuevo.')
  }
  const cambiarTema = (valor: Tema) => setTema(valor)
  const cambiarModo = (valor: Modo) => setModo(valor)
  if(bloqueado)return <main className="pin-lock-screen"><section><span className="brand-mark">N</span><h1>NKB bloqueada</h1><p>Introduce tu PIN para acceder a tu espacio de estudio.</p><input type="password" inputMode="numeric" autoComplete="current-password" maxLength={6} value={pinIngresado} onChange={e=>setPinIngresado(e.target.value.replace(/\D/g,'').slice(0,6))} onKeyDown={e=>{if(e.key==='Enter')void desbloquear()}} placeholder="PIN de 6 dígitos" /><button className="button button-primary" onClick={()=>void desbloquear()}>Desbloquear</button><p role="alert">{errorBloqueo}</p><small>PIN adicional de la interfaz. El cifrado de la biblioteca se desbloquea con tu contraseña maestra.</small></section></main>


  return (
    <main className="app-shell">
      <header className="app-header">
        <a className="brand-lockup" href="#inicio" aria-label="NKB, ir al inicio">
          <span className="brand-mark">N</span>
          <span><strong>NKB</strong><small>Nursing Knowledge Base</small></span>
        </a>
        <div className="header-actions">{pinGuardado && <button className="lock-button" onClick={()=>location.reload()} aria-label="Bloquear NKB" title="Bloquear NKB">⌑</button>}<BuscadorGlobal onNavigate={(destino,resultado) => { setResultadoBusqueda(resultado ? {...resultado,destino} : null); location.hash = destino }} /><a className="settings-button" href="#configuracion" aria-label="Configuración" title="Configuración">⚙</a></div>
      </header>

      <div className="page-heading"><span>{titulos[seccion]}</span><span className="heading-dot" /></div>

      {seccion === 'inicio' && <Inicio onNavigate={(destino,resultado) => { setResultadoBusqueda(resultado ? {...resultado,destino} : null); location.hash = destino }} />}
      {seccion === 'tutorial' && <Tutorial onNavigate={(destino) => { location.hash = destino }} />}
      {seccion === 'patologias' && <Patologias initialTarget={resultadoBusqueda?.destino==='patologias'?resultadoBusqueda:null} />}
      {seccion === 'biblioteca' && <div className="legacy-page"><Biblioteca key={restauraciones} visible initialTarget={resultadoBusqueda?.destino==='biblioteca'?resultadoBusqueda:null} /></div>}
      {seccion === 'estudio' && <Estudio />}
      {seccion === 'conocimientos' && <div className="legacy-page"><Conocimientos key={restauraciones} /></div>}
      {seccion === 'progreso' && <MiProgreso />}
      {seccion === 'papelera' && <Papelera visible />}
      {seccion === 'respaldo' && <Respaldo alRestaurar={() => setRestauraciones((n) => n + 1)} />}
      {seccion === 'configuracion' && <Configuracion tema={tema} modo={modo} cambiarTema={cambiarTema} cambiarModo={cambiarModo} pinActivo={Boolean(pinGuardado)} guardarPin={guardarPin} quitarPin={quitarPin} />}

      <footer className="app-footer">
        <span>Desarrollada por Raúl Hernández EU</span>
        <a href="#configuracion">Acerca de NKB</a>
      </footer>

      <nav className="bottom-nav" aria-label="Navegación principal">
        {seccionesPrincipales.map((item) => (
          <a key={item.id} href={`#${item.id}`} aria-current={item.id === seccion ? 'page' : undefined}
            className={item.id === seccion ? 'bottom-nav-link active' : 'bottom-nav-link'}>
            <span className="bottom-nav-icon" aria-hidden="true">{item.icono}</span>
            <span>{item.nombre}</span>
          </a>
        ))}
      </nav>
    </main>
  )
}


const CLAVE_CONFIG_CIFRADO = 'nkb-cifrado-local-v1'
type ConfigCifrado = { version: 1; sal: string }
type EstadoConfigCifrado = { config: ConfigCifrado | null; error: string }

function leerConfigCifrado(): EstadoConfigCifrado {
  try {
    const valor = localStorage.getItem(CLAVE_CONFIG_CIFRADO)
    if (!valor) return { config: null, error: '' }
    const config = JSON.parse(valor) as ConfigCifrado
    if (config.version !== 1 || typeof config.sal !== 'string') return { config: null, error: '' }
    desdeHexadecimal(config.sal)
    return { config, error: '' }
  } catch {
    // Se intentará recuperar la sal desde IndexedDB antes de permitir una clave nueva.
    return { config: null, error: '' }
  }
}

function AccesoCifrado({ children }: { children: ReactNode }) {
  const [estadoInicial] = useState<EstadoConfigCifrado>(() => leerConfigCifrado())
  const [config, setConfig] = useState<ConfigCifrado | null>(estadoInicial.config)
  const [password, setPassword] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [error, setError] = useState(estadoInicial.error)
  const [cargando, setCargando] = useState(false)
  const [listo, setListo] = useState(false)
  const [verificando, setVerificando] = useState(true)
  const [cifradoSinConfig, setCifradoSinConfig] = useState(false)

  useEffect(() => {
    let activo = true
    try {
      const solicitud = indexedDB.open('nkb')
      solicitud.onsuccess = () => {
        const existente = solicitud.result
        const protegido = existente.objectStoreNames.contains('_encryptionSettings')
        if (existente.objectStoreNames.contains('configuracionCifrado')) {
          const lectura = existente.transaction('configuracionCifrado', 'readonly').objectStore('configuracionCifrado').get('maestra')
          lectura.onsuccess = () => {
            const guardada = lectura.result as { version?: number; sal?: string } | undefined
            existente.close()
            if (activo && guardada?.version === 1 && typeof guardada.sal === 'string') {
              try {
                desdeHexadecimal(guardada.sal)
                const recuperada = { version: 1 as const, sal: guardada.sal }
                if (recuperada.sal !== config?.sal) setConfig(recuperada)
                try { localStorage.setItem(CLAVE_CONFIG_CIFRADO, JSON.stringify(recuperada)) } catch { /* IndexedDB conserva la sal. */ }
              } catch {
                if (activo && !config) setCifradoSinConfig(protegido)
              }
            } else if (activo && !config) {
              setCifradoSinConfig(protegido)
            }
            if (activo) setVerificando(false)
          }
          lectura.onerror = () => {
            existente.close()
            if (activo) { setCifradoSinConfig(protegido); setVerificando(false) }
          }
        } else {
          existente.close()
          if (activo) { setCifradoSinConfig(protegido); setVerificando(false) }
        }
      }
      solicitud.onerror = () => {
        if (activo) {
          setError('No se pudo comprobar el almacenamiento local. No se cambiará ningún dato.')
          setVerificando(false)
        }
      }
    } catch {
      setError('Este navegador no permite comprobar el almacenamiento local.')
      setVerificando(false)
    }
    return () => { activo = false }
  }, [config])

  async function desbloquear() {
    setError('')
    if (password.length < 12) {
      setError('La contraseña debe tener al menos 12 caracteres.')
      return
    }
    if (!config && password !== confirmacion) {
      setError('Las contraseñas no coinciden.')
      return
    }
    setCargando(true)
    try {
      const sal = config ? desdeHexadecimal(config.sal) : crearSalCifrado()
      const nuevaConfig: ConfigCifrado = { version: 1, sal: aHexadecimal(sal) }
      if (!config) {
        try { localStorage.setItem(CLAVE_CONFIG_CIFRADO, JSON.stringify(nuevaConfig)) } catch { /* La sal se guardará también en IndexedDB. */ }
      }
      const clave = await derivarClaveCifrado(password, sal)
      activarClaveCifrado(clave)
      await db.open()
      await db.configuracionCifrado.put({ id: 'maestra', version: 1, sal: nuevaConfig.sal })
      setListo(true)
    } catch {
      setError('No se pudo abrir la biblioteca. Comprueba la contraseña. No se borró intencionalmente ningún dato. Recarga NKB para volver a intentarlo.')
    } finally {
      setCargando(false)
      setPassword('')
      setConfirmacion('')
    }
  }

  if (listo) return <>{children}</>

  return (
    <main className="encryption-gate">
      <section className="encryption-gate-card">
        <span className="brand-mark">N</span>
        <p className="eyebrow">PROTECCIÓN DE TU BIBLIOTECA</p>
        <h1>{config ? 'Desbloquear NKB' : 'Protege tus datos locales'}</h1>
        {verificando
          ? <p>Comprobando el almacenamiento de este dispositivo…</p>
          : cifradoSinConfig
            ? <div className="encryption-warning"><strong>No se encuentra la clave de esta biblioteca</strong><p>El almacenamiento indica que NKB ya fue cifrada, pero falta la sal necesaria para derivar la contraseña. No crees una clave nueva ni borres los datos del sitio. Si tienes una copia de seguridad, podrás recuperarla en un almacenamiento nuevo.</p></div>
            : <p>{config
              ? 'Introduce tu contraseña maestra para descifrar la biblioteca en este dispositivo.'
              : 'Crea una contraseña maestra para cifrar tus apuntes, fichas, artículos guardados, preguntas y documentos PDF en este teléfono.'}</p>}
        {!config && !cifradoSinConfig && !verificando && <p className="encryption-warning">Si esta biblioteca ya estaba cifrada, introduce la contraseña que usabas. No crees una nueva. La contraseña no se guarda ni se envía a Internet.</p>}
        {!cifradoSinConfig && !verificando && <>
          <label>Contraseña maestra
            <input type="password" autoComplete={config ? 'current-password' : 'new-password'} value={password} onChange={e=>setPassword(e.target.value)} onKeyDown={e=>{if(e.key==='Enter' && config)void desbloquear()}} placeholder="Mínimo 12 caracteres" />
          </label>
          {!config && <label>Repetir contraseña
            <input type="password" autoComplete="new-password" value={confirmacion} onChange={e=>setConfirmacion(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')void desbloquear()}} placeholder="Repite la contraseña" />
          </label>}
          <button className="button button-primary" disabled={cargando} onClick={()=>void desbloquear()}>{cargando ? 'Protegiendo y abriendo…' : config ? 'Desbloquear biblioteca' : 'Cifrar y proteger mi biblioteca'}</button>
        </>}
        <p role="alert">{error}</p>
        {error && <button className="button button-secondary" onClick={()=>location.reload()}>Recargar e intentar de nuevo</button>}
        <div className="encryption-warning">
          <strong>Muy importante</strong>
          <p>Si olvidas esta contraseña, NKB no puede recuperarla. La biblioteca cifrada no podrá abrirse sin ella. Guárdala en un lugar seguro y conserva copias de seguridad protegidas con contraseña.</p>
          <p>No borres los datos del sitio en Chrome: ahí se conserva la sal necesaria para derivar tu clave. Los textos y contenidos se cifran; algunos metadatos de búsqueda, como identificadores, fechas y estados, permanecen visibles. El cifrado se realiza en este dispositivo; tu biblioteca no se envía a GitHub ni a ningún servidor.</p>
        </div>
      </section>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<AccesoCifrado><App /></AccesoCifrado>)
