import { useState } from 'react'
import { BellRing, CheckCircle2, LifeBuoy, Moon, Activity, Smile, HeartPulse, FileHeart } from 'lucide-react'
import { sb, q } from '../lib/supabase'
import { ir } from '../lib/ruta'
import { GRAVEDAD, TIPOS_APOYO, ESPECIALIDADES } from '../lib/catalogos'
import { fMedia, fCorta, hora } from '../lib/fechas'
import { Badge, Btn, Card, Empty, Estado, Tabs, Titulo, useAccion, useCarga } from '../ui/ui'
import { FormApoyo } from './formularios'

export const ICONO_ALERTA = { 'sueño': Moon, dolor: Activity, 'ánimo': Smile, 'frecuencia cardiaca': HeartPulse, cribado: FileHeart }

export function AlertaItem({ a, onCambio, conAtleta = true }) {
  const [apoyo, setApoyo] = useState(false)
  const [run, ocupado] = useAccion()
  const Icono = ICONO_ALERTA[a.tipo_alerta] || BellRing
  const g = GRAVEDAD[a.nivel_gravedad]
  return (
    <li>
      <span className="avatar" style={{ background: `color-mix(in srgb, ${g.c} 15%, white)`, color: g.c }}><Icono size={22} aria-hidden /></span>
      <div className="grow">
        <div className="row" style={{ gap: 8 }}>
          {conAtleta && <button className="btn ghost" style={{ padding: 0, minHeight: 0, fontWeight: 700 }} onClick={() => ir(`atleta/${encodeURIComponent(a.dni_atleta)}`)}>{a.atleta?.nombre || a.dni_atleta}</button>}
          <Badge c={g.c}>Gravedad {g.t.toLowerCase()}</Badge>
          {a.estado === 'atendida' && <Badge c="var(--descarga)">Atendida</Badge>}
        </div>
        <div>{a.descripcion}</div>
        <small className="mute">{a.clave_cribado ? `Encuesta · ${fMedia(a.fecha_alerta)}` : `Check-in del ${fMedia(a.fecha_checkin)} · ${hora(a.hora_checkin)}`}</small>
        {a.apoyos?.length > 0 && <div className="small" style={{ marginTop: 4 }}>{a.apoyos.map((p) => <div key={p.clave_apoyo}><LifeBuoy size={14} style={{ verticalAlign: -2 }} /> <b>{TIPOS_APOYO[p.tipo_apoyo]}</b>: {p.descripcion}</div>)}</div>}
      </div>
      {a.estado === 'pendiente' && onCambio && (
        <div className="acts">
          <Btn v="acc" className="mini" icon={LifeBuoy} onClick={() => setApoyo(true)}>Activar apoyo</Btn>
          <Btn v="sec" className="mini" icon={CheckCircle2} disabled={ocupado} onClick={async () => { if (await run(() => q(sb.from('alerta').update({ estado: 'atendida' }).eq('clave_alerta', a.clave_alerta)), 'Alerta marcada como atendida')) onCambio() }}>Atendida</Btn>
        </div>
      )}
      {apoyo && <FormApoyo alerta={a} onCerrar={() => setApoyo(false)} onGuardado={() => { setApoyo(false); onCambio() }} />}
    </li>
  )
}

// Carga alertas con el nombre del atleta y sus apoyos
export async function cargarAlertas(filtro = (x) => x) {
  const [alertas, atletas, activas] = await Promise.all([
    q(filtro(sb.from('alerta').select('*')).order('fecha_alerta', { ascending: false }).order('hora_alerta', { ascending: false }).limit(300)),
    q(sb.from('atleta').select('dni_atleta,nombre')),
    q(sb.from('activa').select('clave_alerta, apoyo(*)')),
  ])
  const nom = Object.fromEntries(atletas.map((x) => [x.dni_atleta, x]))
  const ap = {}
  activas.forEach((v) => { (ap[v.clave_alerta] ||= []).push(v.apoyo) })
  const orden = { alta: 0, media: 1, baja: 2 }
  return alertas.map((a) => ({ ...a, atleta: nom[a.dni_atleta], apoyos: ap[a.clave_alerta] || [] }))
    .sort((x, y) => (x.estado === y.estado ? 0 : x.estado === 'pendiente' ? -1 : 1) || (x.estado === 'pendiente' ? orden[x.nivel_gravedad] - orden[y.nivel_gravedad] : 0))
}

export default function Alertas({ onCambio }) {
  const [tab, setTab] = useState('pendiente')
  const c = useCarga(() => cargarAlertas(), [])
  const apoyos = useCarga(() => Promise.all([q(sb.from('apoyo').select('*, activa(clave_alerta, fecha)').order('clave_apoyo', { ascending: false })), q(sb.from('profesional').select('dni_profesional,nombre,especialidad'))]), [])
  const cambio = () => { c.recargar(); apoyos.recargar(); onCambio?.() }
  const lista = (c.data || []).filter((a) => tab === 'todas' || a.estado === tab)
  const pend = (c.data || []).filter((a) => a.estado === 'pendiente').length
  return (
    <>
      <Titulo sub="Se generan solas con cada check-in: poco sueño, dolor alto, ánimo bajo o pulso en reposo elevado.">Alertas y apoyos</Titulo>
      <Tabs actual={tab} onChange={setTab} tabs={[['pendiente', `Pendientes${pend ? ` (${pend})` : ''}`], ['atendida', 'Atendidas'], ['todas', 'Todas'], ['apoyos', 'Apoyos activados', LifeBuoy]]} />
      {tab === 'apoyos' ? (
        <Estado c={apoyos}>
          <Card>
            {!apoyos.data?.[0]?.length ? <Empty icon={LifeBuoy} titulo="Aún no hay apoyos">Se crean desde una alerta con «Activar apoyo».</Empty> : (
              <div className="scroll"><table className="tabla">
                <thead><tr><th>Tipo</th><th>Descripción</th><th>Profesional</th><th>Alertas</th><th>Fecha</th></tr></thead>
                <tbody>{apoyos.data[0].map((p) => {
                  const pro = apoyos.data[1].find((x) => x.dni_profesional === p.dni_profesional)
                  return <tr key={p.clave_apoyo}><td><Badge>{TIPOS_APOYO[p.tipo_apoyo]}</Badge></td><td>{p.descripcion}</td><td>{pro?.nombre}<br /><small className="mute">{ESPECIALIDADES[pro?.especialidad]}</small></td><td className="num">{p.activa.length}</td><td className="num">{fCorta(p.activa[0]?.fecha)}</td></tr>
                })}</tbody>
              </table></div>
            )}
          </Card>
        </Estado>
      ) : (
        <Estado c={c}>
          <Card>
            {!lista.length ? <Empty icon={CheckCircle2} titulo={tab === 'pendiente' ? 'Todo en orden' : 'Nada por aquí'}>{tab === 'pendiente' ? 'No hay alertas pendientes.' : ''}</Empty>
              : <ul className="lista">{lista.map((a) => <AlertaItem key={a.clave_alerta} a={a} onCambio={cambio} />)}</ul>}
          </Card>
        </Estado>
      )}
    </>
  )
}
