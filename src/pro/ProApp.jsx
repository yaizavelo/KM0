import { useEffect, useState } from 'react'
import { Home, Users, Flag, BellRing, UserCog, ClipboardList } from 'lucide-react'
import { sb } from '../lib/supabase'
import { useRuta } from '../lib/ruta'
import { ESPECIALIDADES } from '../lib/catalogos'
import Shell from '../ui/Shell'
import Inicio from './Inicio'
import Atletas from './Atletas'
import FichaAtleta from './FichaAtleta'
import PlanDetalle from './PlanDetalle'
import Carreras from './Carreras'
import Alertas from './Alertas'
import Equipo from './Equipo'
import Encuestas from './Encuestas'

export default function ProApp({ yo, onSalir }) {
  const [seccion, param] = useRuta()
  const [pendientes, setPendientes] = useState(0)
  const [tick, setTick] = useState(0)

  // Contador de alertas pendientes (se actualiza cada minuto y al cambiar de pantalla)
  useEffect(() => {
    const f = () => sb.from('alerta').select('clave_alerta', { count: 'exact', head: true }).eq('estado', 'pendiente').then(({ count }) => setPendientes(count || 0))
    f(); const t = setInterval(f, 60000)
    return () => clearInterval(t)
  }, [seccion, tick])
  const avisar = () => setTick((x) => x + 1)

  const activo = { atleta: 'atletas', plan: 'atletas' }[seccion] || seccion || 'inicio'
  const items = [
    ['inicio', 'Inicio', Home],
    ['atletas', 'Atletas', Users],
    ['alertas', 'Alertas', BellRing, pendientes],
    ['encuestas', 'Encuestas', ClipboardList],
    ['carreras', 'Carreras', Flag],
    ['equipo', 'Equipo', UserCog],
  ]
  let vista
  if (seccion === 'atletas') vista = <Atletas yo={yo} />
  else if (seccion === 'atleta') vista = <FichaAtleta dni={decodeURIComponent(param || '')} yo={yo} onCambio={avisar} />
  else if (seccion === 'plan') vista = <PlanDetalle clave={Number(param)} yo={yo} />
  else if (seccion === 'carreras') vista = <Carreras />
  else if (seccion === 'alertas') vista = <Alertas onCambio={avisar} />
  else if (seccion === 'equipo') vista = <Equipo yo={yo} />
  else if (seccion === 'encuestas') vista = <Encuestas yo={yo} />
  else vista = <Inicio yo={yo} onCambio={avisar} />

  return <Shell items={items} actual={activo} nombre={yo.nombre} rol={ESPECIALIDADES[yo.especialidad]} onSalir={onSalir}>{vista}</Shell>
}
