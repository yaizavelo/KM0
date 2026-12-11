import { useState } from 'react'
import { LogIn, UserPlus, KeyRound, MailCheck } from 'lucide-react'
import { sb, msgError } from '../lib/supabase'
import { Btn, Field, Tabs, useToast } from '../ui/ui'

// Perfil de altimetría de un maratón (puntos x, y)
const PERFIL = [[0, 62], [40, 58], [80, 64], [120, 50], [160, 54], [200, 36], [240, 42], [280, 30], [320, 44], [360, 40], [400, 52], [440, 46], [480, 58], [520, 54], [560, 60], [600, 56]]
const linea = PERFIL.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ')

const Lado = () => (
  <div className="izq">
    <div className="row marca-acc"><img src="/km0.svg" alt="" width="36" /><b>KM0</b></div>

    <div className="dorsal" aria-hidden>
      <i className="pin a" /><i className="pin b" /><i className="pin c" /><i className="pin d" />
      <div className="d-top"><span>Temporada 26/27</span><span>Salida · 00:00</span></div>
      <div className="d-num"><small>KM</small>0</div>
      <div className="d-pie"><span>Plan · Check-in · Nutrición</span><span className="chip-cod" /></div>
    </div>

    <div className="izq-txt">
      <h1>Cada kilómetro empieza en cero</h1>
      <p>Planes, entrenos, nutrición y bienestar del atleta, en un solo sitio y con todo su equipo.</p>
    </div>

    <svg className="perfil" viewBox="0 0 600 90" preserveAspectRatio="none" aria-hidden>
      <path d={`${linea} L600 90 L0 90 Z`} fill="#a8325e" opacity=".08" />
      <path d={linea} fill="none" stroke="#a8325e" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
    <div className="perfil-km" aria-hidden><span>0</span><span>10</span><span>21</span><span>30</span><span>42,2 km</span></div>
  </div>
)

export default function Acceso() {
  const [modo, setModo] = useState('entrar')
  const [email, setEmail] = useState('')
  const [clave, setClave] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [enviado, setEnviado] = useState(null)
  const [err, setErr] = useState('')
  const toast = useToast()

  const enviar = async (e) => {
    e.preventDefault(); setErr(''); setOcupado(true)
    try {
      const correo = email.trim().toLowerCase()
      if (modo === 'entrar') {
        const { error } = await sb.auth.signInWithPassword({ email: correo, password: clave })
        if (error) throw error
      } else if (modo === 'crear') {
        const { data, error } = await sb.auth.signUp({ email: correo, password: clave, options: { emailRedirectTo: location.origin } })
        if (error) throw error
        if (!data.session) setEnviado('confirmar')
      } else {
        const { error } = await sb.auth.resetPasswordForEmail(correo, { redirectTo: location.origin })
        if (error) throw error
        setEnviado('clave'); toast('Te hemos enviado un email')
      }
    } catch (e2) { setErr(msgError(e2)) } finally { setOcupado(false) }
  }

  return (
    <div className="auth">
      <Lado />
      <div className="der">
        {enviado ? (
          <div className="card" style={{ maxWidth: 420, textAlign: 'center' }}>
            <MailCheck size={40} color="var(--verde)" />
            <h2 style={{ margin: '10px 0' }}>Revisa tu email</h2>
            <p className="mute">{enviado === 'confirmar'
              ? <>Hemos enviado un enlace a <b>{email}</b> para confirmar tu cuenta. Ábrelo y volverás aquí con la sesión iniciada.</>
              : <>Hemos enviado un enlace a <b>{email}</b> para crear una contraseña nueva.</>}</p>
            <Btn v="sec" onClick={() => { setEnviado(null); setModo('entrar') }}>Volver</Btn>
          </div>
        ) : (
          <form onSubmit={enviar}>
            <h2>{modo === 'entrar' ? 'Entrar en KM0' : modo === 'crear' ? 'Crear tu cuenta' : 'Recuperar contraseña'}</h2>
            {modo !== 'olvido' && <Tabs actual={modo} onChange={(m) => { setModo(m); setErr('') }} tabs={[['entrar', 'Entrar', LogIn], ['crear', 'Crear cuenta', UserPlus]]} />}
            {modo === 'crear' && <p className="aviso" style={{ margin: 0 }}>Usa el <b>mismo email</b> con el que te dio de alta tu profesional. Así tu cuenta se vincula sola a tu ficha.</p>}
            <Field label="Email"><input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            {modo !== 'olvido' && (
              <Field label="Contraseña" hint={modo === 'crear' ? 'Mínimo 6 caracteres' : undefined}>
                <input type="password" required minLength={6} autoComplete={modo === 'crear' ? 'new-password' : 'current-password'} value={clave} onChange={(e) => setClave(e.target.value)} />
              </Field>
            )}
            {err && <div className="errbox" role="alert">{err}</div>}
            <Btn className="big" disabled={ocupado} icon={modo === 'olvido' ? KeyRound : modo === 'crear' ? UserPlus : LogIn}>
              {ocupado ? 'Un momento…' : modo === 'entrar' ? 'Entrar' : modo === 'crear' ? 'Crear cuenta' : 'Enviar enlace'}
            </Btn>
            {modo === 'entrar' && <Btn type="button" v="ghost" onClick={() => setModo('olvido')}>¿Has olvidado tu contraseña?</Btn>}
            {modo === 'olvido' && <Btn type="button" v="ghost" onClick={() => setModo('entrar')}>Volver a entrar</Btn>}
          </form>
        )}
      </div>
    </div>
  )
}

export function NuevaClave({ onListo }) {
  const [clave, setClave] = useState('')
  const [err, setErr] = useState('')
  const toast = useToast()
  const enviar = async (e) => {
    e.preventDefault()
    const { error } = await sb.auth.updateUser({ password: clave })
    if (error) setErr(msgError(error)); else { toast('Contraseña cambiada'); onListo() }
  }
  return (
    <div className="auth"><Lado /><div className="der">
      <form onSubmit={enviar}>
        <h2>Nueva contraseña</h2>
        <Field label="Contraseña nueva" hint="Mínimo 6 caracteres"><input type="password" required minLength={6} autoComplete="new-password" value={clave} onChange={(e) => setClave(e.target.value)} /></Field>
        {err && <div className="errbox">{err}</div>}
        <Btn className="big" icon={KeyRound}>Guardar contraseña</Btn>
      </form>
    </div></div>
  )
}
