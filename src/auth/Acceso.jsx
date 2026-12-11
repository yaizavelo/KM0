import { useState } from 'react'
import { LogIn, UserPlus, KeyRound, MailCheck } from 'lucide-react'
import { sb, msgError } from '../lib/supabase'
import { Btn, Field, Tabs, useToast } from '../ui/ui'

const Lado = () => (
  <div className="izq">
    <div className="izq-top">
      <div className="row marca-acc"><img src="/km0.svg" alt="" width="40" /><b>KM0</b></div>
      <h1>Cada kilómetro<br />empieza en <em>cero.</em></h1>
      <p>Planes, entrenos, nutrición y bienestar del atleta, en un solo sitio y con todo su equipo.</p>
      <figure className="cita">
        <span className="comilla" aria-hidden>“</span>
        <blockquote>El talento sin trabajo no es nada, y el trabajo sin talento tampoco.</blockquote>
        <figcaption>Cristiano Ronaldo</figcaption>
      </figure>
    </div>
    <svg className="paisaje" viewBox="0 0 600 360" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <defs>
        <linearGradient id="carretera" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".15" /><stop offset="1" stopColor="#fff" stopOpacity=".75" /></linearGradient>
      </defs>
      <circle cx="300" cy="178" r="78" fill="#fff" opacity=".45" />
      <path d="M0 175 Q150 135 300 168 T600 160 V360 H0Z" fill="#efa8c2" opacity=".45" />
      <path d="M0 200 Q170 172 330 190 T600 186 V360 H0Z" fill="#e58eaf" opacity=".35" />
      <polygon points="292,178 308,178 470,360 130,360" fill="url(#carretera)" />
      <path d="M300 186 L300 360" stroke="#d6457c" strokeWidth="5" strokeDasharray="16 16" opacity=".55" />
      <g transform="translate(418 214)">
        <ellipse cx="52" cy="140" rx="64" ry="9" fill="#a8325e" opacity=".18" />
        <path d="M0 138 V52 a52 52 0 0 1 104 0 V138 Z" fill="#fff" />
        <path d="M0 62 V52 a52 52 0 0 1 104 0 V62 Z" fill="#d6457c" />
        <rect x="0" y="62" width="104" height="10" fill="#a8325e" />
        <text x="52" y="100" textAnchor="middle" fontFamily="Barlow Condensed, Inter, sans-serif" fontWeight="700" fontSize="20" fill="#a8325e" letterSpacing="2">KM</text>
        <text x="52" y="132" textAnchor="middle" fontFamily="Barlow Condensed, Inter, sans-serif" fontWeight="700" fontSize="36" fill="#a8325e">0</text>
      </g>
    </svg>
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
