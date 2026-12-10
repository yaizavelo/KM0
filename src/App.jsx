import { useEffect, useState } from 'react'
import { sb, msgError } from './lib/supabase'
import { Spinner, ErrorBox } from './ui/ui'
import Acceso, { NuevaClave } from './auth/Acceso'
import PrimerProfesional from './auth/PrimerProfesional'
import SinAlta from './auth/SinAlta'
import ProApp from './pro/ProApp'
import AtletaApp from './atleta/AtletaApp'

export default function App() {
  const [sesion, setSesion] = useState(undefined)
  const [recuperando, setRecuperando] = useState(false)
  const [perfil, setPerfil] = useState(null) // { rol, datos }
  const [error, setError] = useState(null)
  const [n, setN] = useState(0)

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSesion(data.session))
    const { data } = sb.auth.onAuthStateChange((ev, s) => {
      if (ev === 'PASSWORD_RECOVERY') setRecuperando(true)
      setSesion(s)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const uid = sesion?.user?.id
  useEffect(() => {
    if (!uid) { setPerfil(null); return }
    let vivo = true
    setError(null); setPerfil(null)
    ;(async () => {
      const { data: rol, error } = await sb.rpc('vincular_cuenta')
      if (error) throw error
      let datos = null
      if (rol === 'profesional') datos = (await sb.from('profesional').select('*').eq('user_id', uid).single()).data
      if (rol === 'atleta') datos = (await sb.from('atleta').select('*').eq('user_id', uid).single()).data
      if (vivo) setPerfil({ rol, datos })
    })().catch((e) => vivo && setError(e))
    return () => { vivo = false }
  }, [uid, n])

  const salir = () => sb.auth.signOut()
  const recargar = () => setN((x) => x + 1)

  if (recuperando && sesion) return <NuevaClave onListo={() => setRecuperando(false)} />
  if (sesion === undefined) return <Spinner texto="Abriendo KM0…" />
  if (!sesion) return <Acceso />
  if (error) return <div className="main"><ErrorBox error={error} onRetry={recargar} /><p className="mute">{msgError(error)}</p></div>
  if (!perfil) return <Spinner texto="Comprobando tu cuenta…" />
  if (perfil.rol === 'primer_profesional') return <PrimerProfesional email={sesion.user.email} onListo={recargar} onSalir={salir} />
  if (perfil.rol === 'sin_alta') return <SinAlta email={sesion.user.email} onReintentar={recargar} onSalir={salir} />
  if (perfil.rol === 'profesional') return <ProApp yo={perfil.datos} onSalir={salir} />
  if (perfil.rol === 'atleta') return <AtletaApp yo={perfil.datos} onSalir={salir} />
  return <Spinner />
}
