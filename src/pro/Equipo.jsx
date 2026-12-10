import { useState } from 'react'
import { Plus, UserCog, Pencil, Trash2, Link2, Link2Off, Mail, Phone } from 'lucide-react'
import { sb, q } from '../lib/supabase'
import { ESPECIALIDADES } from '../lib/catalogos'
import { Badge, Btn, Card, Confirmar, Estado, Titulo, useAccion, useCarga } from '../ui/ui'
import { FormProfesional } from './formularios'
import { iniciales } from './Atletas'

const COLOR = { entrenador: 'var(--naranja)', psicologo: 'var(--azul)', nutricionista: 'var(--descarga)' }

export default function Equipo({ yo }) {
  const [modal, setModal] = useState(null)
  const [run] = useAccion()
  const c = useCarga(async () => {
    const [pros, atletas] = await Promise.all([q(sb.from('profesional').select('*').order('nombre')), q(sb.from('atleta').select('dni_profesional'))])
    return pros.map((p) => ({ ...p, atletas: atletas.filter((a) => a.dni_profesional === p.dni_profesional).length }))
  }, [])
  const listo = () => { setModal(null); c.recargar() }
  return (
    <>
      <Titulo sub="Da de alta a entrenadores, psicólogos y nutricionistas. Cada uno entra creando su cuenta con el email que pongas." accion={<Btn icon={Plus} onClick={() => setModal('nuevo')}>Nuevo profesional</Btn>}>Equipo</Titulo>
      <Estado c={c}>
        {c.data && (
          <div className="grid gauto">
            {c.data.map((p) => (
              <Card key={p.dni_profesional}>
                <div className="row" style={{ alignItems: 'flex-start' }}>
                  <span className="avatar" style={{ background: `color-mix(in srgb, ${COLOR[p.especialidad]} 15%, white)`, color: COLOR[p.especialidad] }}>{iniciales(p.nombre)}</span>
                  <div style={{ flex: 1 }}>
                    <b>{p.nombre}</b>{p.dni_profesional === yo.dni_profesional && <span className="mute small"> (tú)</span>}<br />
                    <Badge c={COLOR[p.especialidad]}>{ESPECIALIDADES[p.especialidad]}</Badge>
                    <div className="small mute" style={{ marginTop: 8 }}>
                      <div><Mail size={13} style={{ verticalAlign: -2 }} /> {p.email}</div>
                      {p.telefono && <div><Phone size={13} style={{ verticalAlign: -2 }} /> {p.telefono}</div>}
                      <div>Supervisa a {p.atletas} {p.atletas === 1 ? 'atleta' : 'atletas'}</div>
                      <div style={{ color: p.user_id ? 'var(--descarga)' : undefined }}>{p.user_id ? <Link2 size={13} /> : <Link2Off size={13} />} {p.user_id ? 'Tiene cuenta' : 'Aún no ha creado su cuenta'}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <button className="icon" aria-label="Editar profesional" onClick={() => setModal({ editar: p })}><Pencil size={17} /></button>
                    {p.dni_profesional !== yo.dni_profesional && <button className="icon" aria-label="Eliminar profesional" onClick={() => setModal({ borrar: p })}><Trash2 size={17} /></button>}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Estado>
      {modal === 'nuevo' && <FormProfesional onCerrar={() => setModal(null)} onGuardado={listo} />}
      {modal?.editar && <FormProfesional inicial={modal.editar} onCerrar={() => setModal(null)} onGuardado={listo} />}
      {modal?.borrar && <Confirmar texto={`Se eliminará a ${modal.borrar.nombre}. Si supervisa atletas, prescribió planes o diseñó pautas no se podrá: reasígnalos antes.`} onNo={() => setModal(null)}
        onSi={async () => { if (await run(() => q(sb.from('profesional').delete().eq('dni_profesional', modal.borrar.dni_profesional)), 'Profesional eliminado')) listo() }} />}
    </>
  )
}
