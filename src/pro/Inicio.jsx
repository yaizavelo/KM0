import { Users, BellRing, ClipboardCheck, Dumbbell, Flag, CheckCircle2, CircleDashed, ChevronRight, FileHeart } from 'lucide-react'
import { sb, q } from '../lib/supabase'
import { ir } from '../lib/ruta'
import { hoy, fLarga, fMedia, diasEntre } from '../lib/fechas'
import { ANIMO, TIPOS_CARRERA } from '../lib/catalogos'
import { Badge, Btn, Card, Empty, Estado, Stat, Titulo, useCarga } from '../ui/ui'
import { AlertaItem, cargarAlertas } from './Alertas'
import CalendarioCarreras from './CalendarioCarreras'

export default function Inicio({ yo, onCambio }) {
  const h = hoy()
  const c = useCarga(async () => {
    const [atletas, diasHoy, checkins, sesiones, carreras, planes, porRevisar, alertas] = await Promise.all([
      q(sb.from('atleta').select('dni_atleta,nombre,deporte').order('nombre')),
      q(sb.from('dia_plan').select('dni_atleta,tipo_dia,clave_plan').eq('fecha', h)),
      q(sb.from('checkin').select('*').eq('fecha_checkin', h)),
      q(sb.from('sesion').select('clave_sesion,tipo,completada,dni_atleta').eq('fecha', h)),
      q(sb.from('carrera').select('*').order('fecha_carrera')),
      q(sb.from('plan_preparacion').select('dni_atleta,nombre_carrera,fecha_carrera')),
      q(sb.from('cribado').select('clave_cribado,dni_atleta,nombre_cuestionario,fecha_realizacion,puntuacion').eq('estado', 'completado').order('completado_en')),
      cargarAlertas((x) => x.eq('estado', 'pendiente')),
    ])
    return { atletas, diasHoy, checkins, sesiones, carreras, planes, porRevisar, alertas }
  }, [])
  const cambio = () => { c.recargar(); onCambio() }
  const d = c.data
  const nombre = (dni) => d.atletas.find((a) => a.dni_atleta === dni)?.nombre || dni

  return (
    <>
      <Titulo sub={fLarga(h)}>Hola, {yo.nombre.split(' ')[0]}</Titulo>
      <Estado c={c}>
        {d && (
          <div className="stack">
            <div className="grid g4">
              <Stat icon={Users} valor={d.atletas.length} label="Atletas" />
              <Stat icon={BellRing} valor={d.alertas.length} label="Alertas pendientes" c={d.alertas.length ? 'var(--rojo)' : 'var(--descarga)'} />
              <Stat icon={ClipboardCheck} valor={`${d.checkins.length}/${d.diasHoy.length}`} label="Check-ins de hoy" c="var(--azul)" />
              <Stat icon={Dumbbell} valor={`${d.sesiones.filter((s) => s.completada).length}/${d.sesiones.length}`} label="Sesiones hechas hoy" c="var(--naranja)" />
            </div>

            {!d.atletas.length && (
              <Card><Empty icon={Users} titulo="Empieza dando de alta a tus atletas">Después crea su plan de preparación: los días se generan solos.<div style={{ marginTop: 12 }}><Btn onClick={() => ir('atletas')}>Ir a Atletas</Btn></div></Empty></Card>
            )}

            <div className="grid g2">
              <Card>
                <header><h3>Alertas pendientes</h3>{d.alertas.length > 0 && <Btn v="ghost" onClick={() => ir('alertas')}>Ver todas <ChevronRight size={16} /></Btn>}</header>
                {!d.alertas.length ? <Empty icon={CheckCircle2} titulo="Todo en orden">Ningún atleta necesita atención ahora mismo.</Empty>
                  : <ul className="lista">{d.alertas.slice(0, 5).map((a) => <AlertaItem key={a.clave_alerta} a={a} onCambio={cambio} />)}</ul>}
              </Card>

              <Card>
                <header><h3>Check-in de hoy</h3></header>
                {!d.diasHoy.length ? <Empty icon={ClipboardCheck} titulo="Nadie tiene plan hoy">Cuando un atleta tenga un plan activo aparecerá aquí.</Empty> : (
                  <ul className="lista">
                    {d.diasHoy.map((dia) => {
                      const ch = d.checkins.find((x) => x.dni_atleta === dia.dni_atleta)
                      return (
                        <li key={dia.clave_plan} style={{ cursor: 'pointer' }} onClick={() => ir(`atleta/${encodeURIComponent(dia.dni_atleta)}`)}>
                          {ch ? <CheckCircle2 color="var(--descarga)" /> : <CircleDashed color="var(--pordef)" />}
                          <div className="grow"><b>{nombre(dia.dni_atleta)}</b><br />
                            <small className="mute">{ch ? `Sueño ${ch.horas_sueno} h · Dolor ${ch.dolor_muscular}/10 · Ánimo ${ANIMO[ch.estado_animo].toLowerCase()}` : 'Aún no ha hecho el check-in'}</small>
                          </div>
                          <ChevronRight size={18} color="var(--mute)" />
                        </li>
                      )
                    })}
                  </ul>
                )}
              </Card>
            </div>

            {d.porRevisar.length > 0 && (
              <Card>
                <header><h3>Encuestas por revisar</h3></header>
                <ul className="lista">{d.porRevisar.map((x) => (
                  <li key={x.clave_cribado} style={{ cursor: 'pointer' }} onClick={() => ir(`atleta/${encodeURIComponent(x.dni_atleta)}`)}>
                    <FileHeart color="var(--naranja)" />
                    <div className="grow"><b>{nombre(x.dni_atleta)}</b> ha respondido «{x.nombre_cuestionario}»<br /><small className="mute">{fMedia(x.fecha_realizacion)}{x.puntuacion != null ? ` · ${x.puntuacion} puntos` : ''} · ábrelo en la pestaña Cribados</small></div>
                    <ChevronRight size={18} color="var(--mute)" />
                  </li>
                ))}</ul>
              </Card>
            )}

            <Card>
              <header><h3>Calendario de carreras</h3><Btn v="ghost" onClick={() => ir('carreras')}>Gestionar <ChevronRight size={16} /></Btn></header>
              <CalendarioCarreras carreras={d.carreras} planes={d.planes} atletas={d.atletas} onCambio={cambio} />
            </Card>
          </div>
        )}
      </Estado>
    </>
  )
}
