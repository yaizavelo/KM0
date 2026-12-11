import { useState } from 'react'
import { LogIn, UserPlus, KeyRound, MailCheck } from 'lucide-react'
import { sb, msgError } from '../lib/supabase'
import { Btn, Field, Tabs, useToast } from '../ui/ui'

const Lado = () => (
  <div className="izq">
    <div className="row"><img src="/km0.svg" alt="" width="46"  /><b style={{ font: "700 26px 'Barlow Condensed'" }}>KM0</b></div>
    <div>
      <h1>Cada kilómetro empieza en cero.</h1>
      <p>Planes, entrenos, nutrición y bienestar del atleta en un solo sitio, para el atleta y para su equipo de profesionales.</p>
      <figure className="cita">
        <blockquote>«El talento sin trabajo no es nada, y el trabajo sin talento tampoco.»</blockquote>
        <figcaption>— Cristiano Ronaldo</figcaption>
      </figure>
    </div>
    <p className="pie small" style={{ opacity: .6 }}>Entrenadores · Psicólogos · Nutricionistas · Atletas</p>
    <img className="mojon" src="/km0.svg" alt="" />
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
