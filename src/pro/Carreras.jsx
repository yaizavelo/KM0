import { useState } from 'react'
import { Plus, Flag, Pencil, Trash2, MapPin } from 'lucide-react'
import { sb, q } from '../lib/supabase'
import { hoy, fMedia, diasEntre } from '../lib/fechas'
import { TIPOS_CARRERA } from '../lib/catalogos'
import { Badge, Btn, Card, Confirmar, Empty, Estado, Titulo, useAccion, useCarga } from '../ui/ui'
import { FormCarrera } from './formularios'

export default function Carreras() {
  const [modal, setModal] = useState(null)
  const [run] = useAccion()
  const c = useCarga(async () => {
    const [carreras, planes] = await Promise.all([q(sb.from('carrera').select('*').order('fecha_carrera')), q(sb.from('plan_preparacion').select('nombre_carrera,fecha_carrera'))])
    return carreras.map((r) => ({ ...r, planes: planes.filter((p) => p.nombre_carrera === r.nombre_carrera && p.fecha_carrera === r.fecha_carrera).length }))
  }, [])
  const h = hoy()
  const listo = () => { setModal(null); c.recargar() }
  const Fila = ({ r }) => (
    <li>
      <span className="avatar" style={{ background: '#f6e6ee', color: 'var(--competi)' }}><Flag size={20} /></span>
      <div className="grow">
        <div className="row" style={{ gap: 8 }}><b>{r.nombre_carrera}</b>{r.tipo_carrera && <Badge c="var(--competi)">{TIPOS_CARRERA[r.tipo_carrera]}</Badge>}</div>
        <small className="mute">{fMedia(r.fecha_carrera)}{r.distancia_km ? ` · ${r.distancia_km} km` : ''}{r.lugar ? <> · <MapPin size={12} style={{ verticalAlign: -1 }} /> {r.lugar}</> : ''} · {r.planes} {r.planes === 1 ? 'plan' : 'planes'}</small>
      </div>
      {r.fecha_carrera >= h && <b className="small" style={{ whiteSpace: 'nowrap' }}>{diasEntre(h, r.fecha_carrera) === 0 ? '¡Hoy!' : `en ${diasEntre(h, r.fecha_carrera)} días`}</b>}
      <button className="icon" aria-label="Editar carrera" onClick={() => setModal({ editar: r })}><Pencil size={18} /></button>
      <button className="icon" aria-label="Eliminar carrera" onClick={() => setModal({ borrar: r })}><Trash2 size={18} /></button>
    </li>
  )
  return (
    <>
      <Titulo sub="Cada plan de preparación apunta a una carrera." accion={<Btn icon={Plus} onClick={() => setModal('nueva')}>Nueva carrera</Btn>}>Carreras</Titulo>
      <Estado c={c}>
        {c.data && (!c.data.length ? <Card><Empty icon={Flag} titulo="Aún no hay carreras"><Btn icon={Plus} onClick={() => setModal('nueva')}>Crear la primera</Btn></Empty></Card> : (
          <div className="stack">
            <Card><h3>Próximas</h3>{c.data.some((r) => r.fecha_carrera >= h) ? <ul className="lista">{c.data.filter((r) => r.fecha_carrera >= h).map((r) => <Fila key={r.nombre_carrera + r.fecha_carrera} r={r} />)}</ul> : <p className="mute">Ninguna.</p>}</Card>
            {c.data.some((r) => r.fecha_carrera < h) && <Card><h3>Pasadas</h3><ul className="lista">{c.data.filter((r) => r.fecha_carrera < h).reverse().map((r) => <Fila key={r.nombre_carrera + r.fecha_carrera} r={r} />)}</ul></Card>}
          </div>
        ))}
      </Estado>
      {modal === 'nueva' && <FormCarrera onCerrar={() => setModal(null)} onGuardado={listo} />}
      {modal?.editar && <FormCarrera inicial={modal.editar} onCerrar={() => setModal(null)} onGuardado={listo} />}
      {modal?.borrar && <Confirmar texto={modal.borrar.planes ? `No se puede eliminar: ${modal.borrar.planes} plan(es) preparan esta carrera. Cambia su carrera primero.` : `Se eliminará «${modal.borrar.nombre_carrera}».`}
        si={modal.borrar.planes ? 'Entendido' : 'Eliminar'} peligro={!modal.borrar.planes} onNo={() => setModal(null)}
        onSi={async () => { if (modal.borrar.planes) return setModal(null); if (await run(() => q(sb.from('carrera').delete().eq('nombre_carrera', modal.borrar.nombre_carrera).eq('fecha_carrera', modal.borrar.fecha_carrera)), 'Carrera eliminada')) listo() }} />}
    </>
  )
}
