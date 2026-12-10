import { useState } from 'react'
import { ArrowLeft, Pencil, Trash2, Plus, CalendarRange, ClipboardCheck, FileHeart, BellRing, LayoutDashboard, Flag, ChevronRight, Link2, Link2Off, CheckCircle2 } from 'lucide-react'
import { sb, q } from '../lib/supabase'
import { ir } from '../lib/ruta'
import { hoy, fMedia, fCorta, edad, diasEntre, hora } from '../lib/fechas'
import { ESPECIALIDADES, SEXOS, ANIMO } from '../lib/catalogos'
import { Badge, Barra, Btn, Card, Confirmar, Empty, Estado, Linea, Tabs, useAccion, useCarga } from '../ui/ui'
import { FormAtleta, FormPlan, FormCribado } from './formularios'
import { AlertaItem, cargarAlertas } from './Alertas'
import { iniciales } from './Atletas'

export default function FichaAtleta({ dni, yo, onCambio }) {
  const [tab, setTab] = useState('resumen')
  const [modal, setModal] = useState(null)
  const [run] = useAccion()
  const c = useCarga(async () => {
    const [atleta, pros, planes, carreras, checkins, cribados, alertas] = await Promise.all([
      q(sb.from('atleta').select('*').eq('dni_atleta', dni).maybeSingle()),
      q(sb.from('profesional').select('*').order('nombre')),
      q(sb.from('plan_preparacion').select('*').eq('dni_atleta', dni).order('fecha_inicio', { ascending: false })),
      q(sb.from('carrera').select('*').order('fecha_carrera')),
      q(sb.from('checkin').select('*').eq('dni_atleta', dni).order('fecha_checkin', { ascending: false }).limit(60)),
      q(sb.from('cribado').select('*').eq('dni_atleta', dni).order('fecha_realizacion', { ascending: false })),
      cargarAlertas((x) => x.eq('dni_atleta', dni)),
    ])
    return { atleta, pros, planes, carreras, checkins, cribados, alertas }
  }, [dni])
  const d = c.data
  const cerrar = () => setModal(null)
  const guardado = () => { setModal(null); c.recargar(); onCambio?.() }
  const pro = (x) => d?.pros.find((p) => p.dni_profesional === x)

  if (d && !d.atleta) return <Card><Empty titulo="Este atleta no existe">Puede que se haya eliminado.<div style={{ marginTop: 12 }}><Btn onClick={() => ir('atletas')}>Volver</Btn></div></Empty></Card>

  return (
    <Estado c={c}>
      {d && (() => {
        const a = d.atleta
        const h = hoy()
        const activo = d.planes.find((p) => p.fecha_inicio <= h && p.fecha_fin >= h)
        const ult = [...d.checkins].slice(0, 14).reverse()
        const pend = d.alertas.filter((x) => x.estado === 'pendiente').length
        return (
          <>
            <Btn v="ghost" icon={ArrowLeft} onClick={() => ir('atletas')} style={{ marginLeft: -10, marginBottom: 8 }}>Atletas</Btn>
            <div className="titulo">
              <div className="row" style={{ gap: 16 }}>
                <span className="avatar xl">{iniciales(a.nombre)}</span>
                <div>
                  <h1>{a.nombre}</h1>
                  <p className="row small" style={{ gap: 12 }}>
                    <span>DNI {a.dni_atleta}</span>
                    {a.deporte && <span>{a.deporte}</span>}
                    {edad(a.fecha_nacimiento) && <span>{edad(a.fecha_nacimiento)} años</span>}
                    <span className="row" style={{ gap: 4, color: a.user_id ? 'var(--descarga)' : 'var(--mute)' }}>{a.user_id ? <Link2 size={15} /> : <Link2Off size={15} />}{a.user_id ? 'Tiene cuenta' : a.email ? 'Sin cuenta todavía' : 'Sin email: no puede entrar'}</span>
                  </p>
                </div>
              </div>
              <div className="row">
                <Btn v="sec" icon={Pencil} onClick={() => setModal('editar')}>Editar</Btn>
                <Btn v="sec" icon={Trash2} onClick={() => setModal('borrar')} aria-label="Eliminar atleta" />
              </div>
            </div>

            <Tabs actual={tab} onChange={setTab} tabs={[
              ['resumen', 'Resumen', LayoutDashboard], ['planes', `Planes (${d.planes.length})`, CalendarRange],
              ['checkins', 'Check-ins', ClipboardCheck], ['cribados', 'Cribados', FileHeart], ['alertas', `Alertas${pend ? ` (${pend})` : ''}`, BellRing]]} />

            {tab === 'resumen' && (
              <div className="grid g2">
                <Card>
                  <header><h3>Plan activo</h3></header>
                  {activo ? (() => {
                    const tot = diasEntre(activo.fecha_inicio, activo.fecha_fin) + 1, hechos = diasEntre(activo.fecha_inicio, h) + 1
                    return (
                      <button className="atl" style={{ border: 0, background: 'none', padding: 0, display: 'block' }} onClick={() => ir(`plan/${activo.clave_plan}`)}>
                        <b style={{ fontSize: 18 }}>{activo.objetivo}</b>
                        <div className="mute small" style={{ margin: '4px 0 10px' }}><Flag size={14} style={{ verticalAlign: -2 }} /> {activo.nombre_carrera} · {fMedia(activo.fecha_carrera)} · faltan {diasEntre(h, activo.fecha_carrera)} días</div>
                        <Barra valor={hechos} objetivo={tot} />
                        <div className="row small mute" style={{ justifyContent: 'space-between', marginTop: 6 }}><span>Día {hechos} de {tot}</span><span style={{ color: 'var(--verde2)', fontWeight: 600 }}>Abrir calendario <ChevronRight size={14} style={{ verticalAlign: -2 }} /></span></div>
                      </button>
                    )
                  })() : <Empty icon={CalendarRange} titulo="Sin plan activo hoy"><Btn icon={Plus} onClick={() => setModal('plan')}>Crear plan</Btn></Empty>}
                </Card>
                <Card>
                  <header><h3>Últimos 14 check-ins</h3></header>
                  {ult.length < 2 ? <Empty icon={ClipboardCheck} titulo="Pocos datos todavía">Las tendencias aparecen con 2 check-ins o más.</Empty> : <>
                    <div className="tend"><span>Sueño (h)</span><Linea puntos={ult.map((x) => Number(x.horas_sueno))} min={0} max={12} color="var(--azul)" /><b>{ult.at(-1).horas_sueno} h</b></div>
                    <div className="tend"><span>Dolor (0-10)</span><Linea puntos={ult.map((x) => x.dolor_muscular)} min={0} max={10} color="var(--rojo)" /><b>{ult.at(-1).dolor_muscular}/10</b></div>
                    <div className="tend"><span>Ánimo (1-5)</span><Linea puntos={ult.map((x) => x.estado_animo)} min={1} max={5} color="var(--descarga)" /><b>{ult.at(-1).estado_animo}/5</b></div>
                    <div className="tend"><span>FC reposo</span><Linea puntos={ult.map((x) => x.fc_reposo)} min={Math.min(...ult.map((x) => x.fc_reposo || 999)) - 5} color="var(--naranja)" /><b>{ult.at(-1).fc_reposo ? `${ult.at(-1).fc_reposo} ppm` : '—'}</b></div>
                  </>}
                </Card>
                <Card>
                  <header><h3>Datos</h3></header>
                  <table className="tabla"><tbody>
                    <tr><td className="mute">Supervisa</td><td>{pro(a.dni_profesional)?.nombre} · {ESPECIALIDADES[pro(a.dni_profesional)?.especialidad]}</td></tr>
                    <tr><td className="mute">Nacimiento</td><td>{a.fecha_nacimiento ? fMedia(a.fecha_nacimiento) : '—'}</td></tr>
                    <tr><td className="mute">Sexo</td><td>{SEXOS[a.sexo] || '—'}</td></tr>
                    <tr><td className="mute">Altura · Peso</td><td>{a.altura_cm ? `${a.altura_cm} cm` : '—'} · {a.peso_kg ? `${a.peso_kg} kg` : '—'}</td></tr>
                    <tr><td className="mute">Email</td><td>{a.email || '—'}</td></tr>
                    <tr><td className="mute">Teléfono</td><td>{a.telefono || '—'}</td></tr>
                  </tbody></table>
                </Card>
                <Card>
                  <header><h3>Alertas pendientes</h3></header>
                  {!pend ? <Empty icon={CheckCircle2} titulo="Ninguna" /> : <ul className="lista">{d.alertas.filter((x) => x.estado === 'pendiente').map((x) => <AlertaItem key={x.clave_alerta} a={x} conAtleta={false} onCambio={guardado} />)}</ul>}
                </Card>
              </div>
            )}

            {tab === 'planes' && (
              <Card>
                <header><h3>Planes de preparación</h3><Btn icon={Plus} onClick={() => setModal('plan')}>Nuevo plan</Btn></header>
                {!d.planes.length ? <Empty icon={CalendarRange} titulo="Sin planes">Al crear un plan se generan solos todos sus días.</Empty> : (
                  <ul className="lista">{d.planes.map((p) => {
                    const estado = p.fecha_fin < h ? ['Terminado', 'var(--pordef)'] : p.fecha_inicio > h ? ['Próximo', 'var(--azul)'] : ['Activo', 'var(--descarga)']
                    return (
                      <li key={p.clave_plan}>
                        <div className="grow" style={{ cursor: 'pointer' }} onClick={() => ir(`plan/${p.clave_plan}`)}>
                          <div className="row" style={{ gap: 8 }}><b>{p.objetivo}</b><Badge c={estado[1]}>{estado[0]}</Badge></div>
                          <small className="mute">{fCorta(p.fecha_inicio)} → {fCorta(p.fecha_fin)} · {p.nombre_carrera} · prescrito por {pro(p.dni_profesional)?.nombre}</small>
                        </div>
                        <Btn v="sec" className="mini" onClick={() => ir(`plan/${p.clave_plan}`)}>Abrir</Btn>
                        <button className="icon" aria-label="Editar plan" onClick={() => setModal({ plan: p })}><Pencil size={18} /></button>
                        <button className="icon" aria-label="Eliminar plan" onClick={() => setModal({ borrarPlan: p })}><Trash2 size={18} /></button>
                      </li>
                    )
                  })}</ul>
                )}
              </Card>
            )}

            {tab === 'checkins' && (
              <Card>
                <header><h3>Check-ins diarios</h3><small className="mute">Los rellena el atleta desde su app</small></header>
                {!d.checkins.length ? <Empty icon={ClipboardCheck} titulo="Aún no hay check-ins" /> : (
                  <div className="scroll"><table className="tabla">
                    <thead><tr><th>Fecha</th><th className="num">Sueño</th><th className="num">Dolor</th><th>Ánimo</th><th className="num">FC reposo</th><th>Comentarios</th></tr></thead>
                    <tbody>{d.checkins.map((x) => (
                      <tr key={x.clave_plan + x.fecha_checkin}>
                        <td style={{ whiteSpace: 'nowrap' }}>{fMedia(x.fecha_checkin)}<br /><small className="mute">{hora(x.hora_checkin)}</small></td>
                        <td className="num" style={{ color: x.horas_sueno < 6 ? 'var(--rojo)' : undefined }}>{x.horas_sueno} h</td>
                        <td className="num" style={{ color: x.dolor_muscular >= 7 ? 'var(--rojo)' : undefined }}>{x.dolor_muscular}/10</td>
                        <td style={{ color: x.estado_animo <= 2 ? 'var(--rojo)' : undefined }}>{ANIMO[x.estado_animo]}</td>
                        <td className="num">{x.fc_reposo ? `${x.fc_reposo} ppm` : '—'}</td>
                        <td className="small">{x.comentarios || ''}</td>
                      </tr>
                    ))}</tbody>
                  </table></div>
                )}
              </Card>
            )}

            {tab === 'cribados' && (
              <Card>
                <header><h3>Cribados TCA y encuestas</h3><Btn icon={Plus} onClick={() => setModal('cribado')}>Nuevo cribado</Btn></header>
                <p className="aviso" style={{ marginTop: 0 }}>Información sensible: solo la ven los profesionales, nunca el atleta.</p>
                {!d.cribados.length ? <Empty icon={FileHeart} titulo="Sin cribados" /> : (
                  <ul className="lista">{d.cribados.map((x) => (
                    <li key={x.clave_cribado}>
                      <div className="grow"><b>{x.nombre_cuestionario}</b> · {x.resultado}<br />
                        <small className="mute">{fMedia(x.fecha_realizacion)} · revisado por {pro(x.dni_profesional)?.nombre}{x.observaciones ? ` · ${x.observaciones}` : ''}</small></div>
                      <button className="icon" aria-label="Editar cribado" onClick={() => setModal({ cribado: x })}><Pencil size={18} /></button>
                      <button className="icon" aria-label="Eliminar cribado" onClick={() => setModal({ borrarCribado: x })}><Trash2 size={18} /></button>
                    </li>
                  ))}</ul>
                )}
              </Card>
            )}

            {tab === 'alertas' && (
              <Card>
                {!d.alertas.length ? <Empty icon={CheckCircle2} titulo="Sin alertas" /> : <ul className="lista">{d.alertas.map((x) => <AlertaItem key={x.clave_alerta} a={x} conAtleta={false} onCambio={guardado} />)}</ul>}
              </Card>
            )}

            {modal === 'editar' && <FormAtleta inicial={a} yo={yo} profesionales={d.pros} onCerrar={cerrar} onGuardado={guardado} />}
            {modal === 'borrar' && <Confirmar texto={`Se eliminará a ${a.nombre} con todos sus planes, check-ins, comidas, cribados y alertas. No se puede deshacer.`} onNo={cerrar}
              onSi={async () => { if (await run(() => q(sb.from('atleta').delete().eq('dni_atleta', a.dni_atleta)), 'Atleta eliminado')) { onCambio?.(); ir('atletas') } }} />}
            {modal === 'plan' && <FormPlan dniAtleta={a.dni_atleta} yo={yo} profesionales={d.pros} carreras={d.carreras} onCerrar={cerrar} onGuardado={(clave) => ir(`plan/${clave}`)} />}
            {modal?.plan && <FormPlan dniAtleta={a.dni_atleta} inicial={modal.plan} yo={yo} profesionales={d.pros} carreras={d.carreras} onCerrar={cerrar} onGuardado={guardado} />}
            {modal?.borrarPlan && <Confirmar texto={`Se eliminará el plan «${modal.borrarPlan.objetivo}» con todos sus días, sesiones, pautas, comidas y check-ins.`} onNo={cerrar}
              onSi={async () => { if (await run(() => q(sb.from('plan_preparacion').delete().eq('clave_plan', modal.borrarPlan.clave_plan)), 'Plan eliminado')) guardado() }} />}
            {modal === 'cribado' && <FormCribado dniAtleta={a.dni_atleta} yo={yo} profesionales={d.pros} onCerrar={cerrar} onGuardado={guardado} />}
            {modal?.cribado && <FormCribado dniAtleta={a.dni_atleta} inicial={modal.cribado} yo={yo} profesionales={d.pros} onCerrar={cerrar} onGuardado={guardado} />}
            {modal?.borrarCribado && <Confirmar texto="Se eliminará este cribado." onNo={cerrar}
              onSi={async () => { if (await run(() => q(sb.from('cribado').delete().eq('clave_cribado', modal.borrarCribado.clave_cribado)), 'Cribado eliminado')) guardado() }} />}
          </>
        )
      })()}
    </Estado>
  )
}
