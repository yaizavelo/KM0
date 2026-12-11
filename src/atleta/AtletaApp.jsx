import { Sun, ClipboardCheck, Utensils, CalendarRange } from 'lucide-react'
import { sb, q } from '../lib/supabase'
import { useRuta } from '../lib/ruta'
import { hoy } from '../lib/fechas'
import { Card, Empty, Estado, useCarga } from '../ui/ui'
import Shell from '../ui/Shell'
import { cargarPlan } from '../pro/PlanDetalle'
import { cargarMensaje, TarjetaMensaje } from '../ui/Motivacion'
import Hoy from './Hoy'
import Checkin from './Checkin'
import Comidas from './Comidas'
import MiPlan from './MiPlan'
import ResponderEncuesta, { AvisoEncuestas } from './Encuesta'

export default function AtletaApp({ yo, onSalir }) {
  const [seccion, param] = useRuta()
  // Plan activo hoy (si no hay, el próximo), encuestas pendientes y mensaje motivador
  const c = useCarga(async () => {
    const h = hoy()
    const [planes, pendientes, mensaje, pros] = await Promise.all([
      q(sb.from('plan_preparacion').select('clave_plan,fecha_inicio,fecha_fin').order('fecha_inicio')),
      sb.rpc('mis_encuestas_pendientes').then(({ data, error }) => { if (error) throw error; return data || [] }),
      cargarMensaje(yo.dni_atleta).catch(() => null),
      q(sb.from('profesional').select('dni_profesional,nombre,especialidad,email,telefono')),
    ])
    const extra = { pendientes, mensaje, pros }
    const p = planes.find((x) => x.fecha_inicio <= h && x.fecha_fin >= h) || planes.find((x) => x.fecha_inicio > h) || planes.at(-1)
    if (!p) return { sinPlan: true, ...extra }
    const [plan, alertas, activas] = await Promise.all([
      cargarPlan(p.clave_plan),
      q(sb.from('alerta').select('*').order('fecha_alerta', { ascending: false }).limit(10)),
      q(sb.from('activa').select('clave_alerta, apoyo(*)')),
    ])
    return { ...plan, alertas, activas, ...extra }
  }, [])

  const actual = seccion || 'hoy'
  const items = [['hoy', 'Hoy', Sun], ['checkin', 'Check-in', ClipboardCheck], ['comidas', 'Comidas', Utensils], ['plan', 'Mi plan', CalendarRange]]
  const d = c.data
  const firma = d?.mensaje && d.pros?.find((p) => p.dni_profesional === d.mensaje.dni_profesional)?.nombre
  let vista
  if (d && actual === 'encuesta') {
    vista = <ResponderEncuesta encuesta={d.pendientes.find((e) => String(e.clave_cribado) === param)} onHecho={c.recargar} />
  } else if (d?.sinPlan) {
    vista = (
      <div className="stack">
        <TarjetaMensaje m={d.mensaje} firma={firma} />
        <AvisoEncuestas pendientes={d.pendientes} />
        <Card><Empty icon={CalendarRange} titulo="Aún no tienes plan">Tu entrenador/a todavía no ha creado tu plan de preparación. Cuando lo haga, aquí verás cada día tus sesiones, tu pauta y tu check-in.</Empty></Card>
      </div>
    )
  } else if (d) {
    const props = { d, yo, recargar: c.recargar }
    vista = actual === 'checkin' ? <Checkin {...props} /> : actual === 'comidas' ? <Comidas {...props} /> : actual === 'plan' ? <MiPlan {...props} /> : <Hoy {...props} firma={firma} />
  }
  return (
    <Shell items={items} actual={actual === 'encuesta' ? 'hoy' : actual} nombre={yo.nombre} rol="Atleta" onSalir={onSalir}>
      <Estado c={c}>{vista}</Estado>
    </Shell>
  )
}
