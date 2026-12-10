import { Rocket, LogOut } from 'lucide-react'
import { sb } from '../lib/supabase'
import { ESPECIALIDADES } from '../lib/catalogos'
import { Btn, Card, Field, Select, useAccion, useForm } from '../ui/ui'

// Solo aparece cuando KM0 está vacío: la primera persona configura la app como profesional
export default function PrimerProfesional({ email, onListo, onSalir }) {
  const [v, set] = useForm({ dni: '', nombre: '', especialidad: 'entrenador', telefono: '' })
  const [run, ocupado] = useAccion()
  const enviar = async (e) => {
    e.preventDefault()
    const ok = await run(async () => {
      const { error } = await sb.rpc('registrar_primer_profesional', { p_dni: v.dni, p_nombre: v.nombre, p_especialidad: v.especialidad, p_telefono: v.telefono })
      if (error) throw error
    }, '¡KM0 configurado!')
    if (ok) onListo()
  }
  return (
    <div className="main" style={{ maxWidth: 640 }}>
      <Card>
        <div className="row" style={{ marginBottom: 14 }}><Rocket color="var(--naranja)" /><h2>Pon en marcha KM0</h2></div>
        <p className="mute" style={{ marginTop: 0 }}>Eres la primera persona en entrar. Crea tu ficha de profesional con <b>{email}</b>. Después podrás dar de alta al resto del equipo y a los atletas.</p>
        <form className="form" onSubmit={enviar}>
          <Field label="DNI" req><input required minLength={5} maxLength={20} value={v.dni} onChange={set('dni')} /></Field>
          <Field label="Nombre completo" req><input required value={v.nombre} onChange={set('nombre')} /></Field>
          <Field label="Especialidad" req><Select opciones={ESPECIALIDADES} value={v.especialidad} onChange={set('especialidad')} /></Field>
          <Field label="Teléfono"><input type="tel" value={v.telefono} onChange={set('telefono')} /></Field>
          <div className="acciones"><Btn type="button" v="sec" icon={LogOut} onClick={onSalir}>Salir</Btn><Btn disabled={ocupado} icon={Rocket}>Empezar</Btn></div>
        </form>
      </Card>
    </div>
  )
}
