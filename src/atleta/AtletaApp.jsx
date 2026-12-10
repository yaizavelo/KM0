import { Sun, ClipboardCheck, Utensils, CalendarRange } from 'lucide-react'
import { sb, q } from '../lib/supabase'
import { useRuta } from '../lib/ruta'
import { hoy } from '../lib/fechas'
import { Card, Empty, Estado, useCarga } from '../ui/ui'
import Shell from '../ui/Shell'
import { cargarPlan } from '../pro/PlanDetalle'
import Hoy from './Hoy'
import Checkin from './Checkin'
import Comidas from './Comidas'
import MiPlan from './MiPlan'

export default function AtletaApp({ yo, onSalir }) {
  const [seccion] = useRuta()
  // Plan activo hoy; si no hay, el próximo
  const c = useCarga(async () => {
    const h = hoy()
    const planes = await q(sb.from('plan_preparacion').select('clave_plan,fecha_inicio,fecha_fin').order('fecha_inicio'))
    const p = planes.find((x) => x.fecha_inicio <= h && x.fecha_fin >= h) || planes.find((x) => x.fecha_inicio > h) || planes.at(-1)
    if (!p) return null
    const [plan, alertas, activas] = await Promise.all([
      cargarPlan(p.clave_plan),
      q(sb.from('alerta').select('*').order('fecha_alerta', { ascending: false }).limit(10)),
      q(sb.from('activa').select('clave_alerta, apoyo(*)')),
    ])
    return { ...plan, alertas, activas, pros: await q(sb.from('profesional').select('dni_profesional,nombre,especialidad,email,telefono')) }
  }, [])

  const actual = seccion || 'hoy'
  const items = [['hoy', 'Hoy', Sun], ['checkin', 'Check-in', ClipboardCheck], ['comidas', 'Comidas', Utensils], ['plan', 'Mi plan', CalendarRange]]
  let vista
  if (c.data === null) vista = <Card><Empty icon={CalendarRange} titulo="Aún no tienes plan">Tu entrenador/a todavía no ha creado tu plan de preparación. Cuando lo haga, aquí verás cada día tus sesiones, tu pauta y tu check-in.</Empty></Card>
  else if (c.data) {
    const props = { d: c.data, yo, recargar: c.recargar }
    vista = actual === 'checkin' ? <Checkin {...props} /> : actual === 'comidas' ? <Comidas {...props} /> : actual === 'plan' ? <MiPlan {...props} /> : <Hoy {...props} />
  }
  return (
    <Shell items={items} actual={actual} nombre={yo.nombre} rol="Atleta" onSalir={onSalir}>
      <Estado c={c}>{vista}</Estado>
    </Shell>
  )
}
