import { useState } from 'react'
import { ArrowLeft, Flag, Dumbbell, Footprints, Apple, ClipboardCheck, Pencil, Plus, Trash2, Utensils, CalendarRange } from 'lucide-react'
import { sb, q } from '../lib/supabase'
import { ir } from '../lib/ruta'
import { hoy, parse, sumarDias, fMedia, fLarga, fCorta, mesAnio, diasEntre, hora } from '../lib/fechas'
import { TIPOS_DIA, MODALIDADES, ANIMO, ESPECIALIDADES } from '../lib/catalogos'
import { Badge, Barra, Btn, Card, Confirmar, Empty, Estado, Modal, Titulo, useAccion, useCarga } from '../ui/ui'
import { FormDia, FormSesion, FormPauta, FormPlan } from './formularios'

export async function cargarPlan(clave) {
  const [plan, dias, sesiones, pautas, registros, checkins] = await Promise.all([
    q(sb.from('plan_preparacion').select('*, carrera(*)').eq('clave_plan', clave).maybeSingle()),
    q(sb.from('dia_plan').select('*').eq('clave_plan', clave).order('fecha')),
    q(sb.from('sesion').select('*, ejercicio_fuerza(*), entrenamiento_resistencia(*)').eq('clave_plan', clave).order('hora_inicio', { nullsFirst: false })),
    q(sb.from('pauta_nutricional').select('*').eq('clave_plan', clave)),
    q(sb.from('registro_nutricional').select('*').eq('clave_plan', clave).order('hora_registro')),
    q(sb.from('checkin').select('*').eq('clave_plan', clave)),
  ])
  sesiones.forEach((s) => s.ejercicio_fuerza.sort((a, b) => a.orden - b.orden))
  const por = (lista, k) => lista.reduce((m, x) => ((m[x[k]] ||= []).push(x), m), {})
  return { plan, dias, ses: por(sesiones, 'fecha'), pau: Object.fromEntries(pautas.map((p) => [p.fecha_pauta, p])), reg: por(registros, 'fecha_registro'), chk: Object.fromEntries(checkins.map((x) => [x.fecha_checkin, x])) }
}

// Calendario del plan por semanas (lunes a domingo)
export function Calendario({ d, onDia }) {
  const h = hoy()
  const ini = d.plan.fecha_inicio, fin = d.plan.fecha_fin
  const lunes = sumarDias(ini, -((parse(ini).getDay() + 6) % 7))
  const total = diasEntre(lunes, fin) + 1
  const semanas = Math.ceil(total / 7)
  const porFecha = Object.fromEntries(d.dias.map((x) => [x.fecha, x]))
  const filas = []
  let mesPrevio = ''
  for (let w = 0; w < semanas; w++) {
    const dias = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, w * 7 + i))
    const mes = mesAnio(dias.find((x) => x >= ini && x <= fin) || dias[0])
    if (mes !== mesPrevio) { filas.push(<div key={'m' + w} style={{ gridColumn: '1/-1', fontWeight: 700, marginTop: w ? 10 : 0, textTransform: 'capitalize' }}>{mes}</div>); mesPrevio = mes }
    dias.forEach((f) => {
      const dia = porFecha[f]
      if (!dia) { filas.push(<div key={f} className="dia fuera" aria-hidden />); return }
      const ses = d.ses[f] || []
      const td = TIPOS_DIA[dia.tipo_dia]
      const esCarrera = f === d.plan.fecha_carrera
      filas.push(
        <button key={f} className={`dia ${f === h ? 'hoy' : ''}`} style={{ '--td': td.c }} onClick={() => onDia(dia)} aria-label={`${fMedia(f)}, ${td.t}`}>
          <span className="n">{parse(f).getDate()}{esCarrera && <Flag size={13} color="var(--competi)" style={{ marginLeft: 4, verticalAlign: -1 }} />}</span>
          <span className="t">{td.t}</span>
          <span className="ic">
            {ses.map((s) => s.tipo === 'fuerza' ? <Dumbbell key={s.clave_sesion} size={14} color={s.completada ? 'var(--descarga)' : undefined} /> : <Footprints key={s.clave_sesion} size={14} color={s.completada ? 'var(--descarga)' : undefined} />)}
            {d.pau[f] && <Apple size={14} />}
            {d.chk[f] && <ClipboardCheck size={14} color="var(--azul)" />}
          </span>
        </button>
      )
    })
  }
  return (
    <>
      <div className="cal">
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((x) => <div key={x} className="dow">{x}</div>)}
        {filas}
      </div>
      <div className="leyenda">
        {Object.values(TIPOS_DIA).map((x) => <span key={x.t} style={{ '--c': x.c }}>{x.t}</span>)}
        <span style={{ '--c': 'transparent' }}><Dumbbell size={14} /> Fuerza</span>
        <span style={{ '--c': 'transparent' }}><Footprints size={14} /> Resistencia</span>
        <span style={{ '--c': 'transparent' }}><Apple size={14} /> Pauta</span>
        <span style={{ '--c': 'transparent' }}><ClipboardCheck size={14} /> Check-in</span>
      </div>
    </>
  )
}

export function DetalleSesion({ s }) {
  return s.tipo === 'fuerza'
    ? s.ejercicio_fuerza.map((e) => (
      <div key={e.id_ejercicio} className="ejer"><b>{e.nombre_ejercicio}</b><span>{e.series} × {e.repeticiones}{e.carga_kg != null ? ` · ${e.carga_kg} kg` : ''}</span>
        <small>{[e.descanso_min != null && `Descanso ${e.descanso_min} min`, e.rir != null && `RIR ${e.rir}`].filter(Boolean).join(' · ')}</small></div>))
    : s.entrenamiento_resistencia.map((e) => (
      <div key={e.id_resistencia} className="ejer"><b>{MODALIDADES[e.modalidad]}</b><span>{e.distancia_km ? `${e.distancia_km} km` : ''}</span><small>{e.zonas_fc || ''}</small></div>))
}

export function Macros({ p }) {
  return (
    <div className="row small" style={{ gap: 14 }}>
      {p.proteinas_g != null && <span><b>{p.proteinas_g} g</b> proteínas</span>}
      {p.carbohidratos_g != null && <span><b>{p.carbohidratos_g} g</b> hidratos</span>}
      {p.grasas_g != null && <span><b>{p.grasas_g} g</b> grasas</span>}
      {p.hidratacion_l != null && <span><b>{p.hidratacion_l} L</b> agua</span>}
    </div>
  )
}

function PanelDia({ d, dia, pros, yo, onCambio, onCerrar }) {
  const f = dia.fecha
  const [modal, setModal] = useState(null)
  const [run] = useAccion()
  const ses = d.ses[f] || [], pau = d.pau[f], reg = d.reg[f] || [], chk = d.chk[f]
  const consumido = reg.reduce((s, r) => s + r.kcal, 0)
  const listo = () => { setModal(null); onCambio() }
  const proNom = (x) => pros.find((p) => p.dni_profesional === x)?.nombre
  return (
    <Modal titulo={fLarga(f)} onClose={onCerrar} ancho={760}>
      <div className="stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="row"><Badge c={TIPOS_DIA[dia.tipo_dia].c}>{TIPOS_DIA[dia.tipo_dia].t}</Badge>{dia.observaciones && <span className="small">{dia.observaciones}</span>}</div>
          <Btn v="sec" className="mini" icon={Pencil} onClick={() => setModal('dia')}>Tipo y notas</Btn>
        </div>

        <Card>
          <header><h3>Sesiones</h3><Btn className="mini" icon={Plus} onClick={() => setModal('sesion')}>Añadir sesión</Btn></header>
          {!ses.length ? <p className="mute small" style={{ margin: 0 }}>Sin sesiones este día.</p> : ses.map((s) => (
            <div key={s.clave_sesion} style={{ marginBottom: 12 }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div className="row">{s.tipo === 'fuerza' ? <Dumbbell size={18} /> : <Footprints size={18} />}<b>{s.tipo === 'fuerza' ? 'Fuerza' : 'Resistencia'}</b>
                  <span className="mute small">{s.hora_inicio ? `${hora(s.hora_inicio)}${s.hora_fin ? `–${hora(s.hora_fin)}` : ''}` : ''}</span>
                  {s.completada && <Badge c="var(--descarga)">Hecha</Badge>}</div>
                <div className="row" style={{ gap: 0 }}>
                  <button className="icon" aria-label="Editar sesión" onClick={() => setModal({ sesion: s })}><Pencil size={17} /></button>
                  <button className="icon" aria-label="Eliminar sesión" onClick={() => setModal({ borrarSesion: s })}><Trash2 size={17} /></button>
                </div>
              </div>
              <DetalleSesion s={s} />
            </div>
          ))}
        </Card>

        <Card>
          <header><h3>Nutrición</h3>{pau ? <div className="row" style={{ gap: 0 }}><button className="icon" aria-label="Editar pauta" onClick={() => setModal('pauta')}><Pencil size={17} /></button><button className="icon" aria-label="Eliminar pauta" onClick={() => setModal('borrarPauta')}><Trash2 size={17} /></button></div> : <Btn className="mini" icon={Plus} onClick={() => setModal('pauta')}>Crear pauta</Btn>}</header>
          {pau ? <>
            <div className="row" style={{ justifyContent: 'space-between' }}><span><b style={{ fontSize: 20 }}>{consumido}</b> / {pau.kcal} kcal registradas</span><small className="mute">Pauta de {proNom(pau.dni_profesional)}</small></div>
            <div style={{ margin: '8px 0' }}><Barra valor={consumido} objetivo={pau.kcal} /></div>
            <Macros p={pau} />
            {pau.suplementacion && <p className="small" style={{ margin: '8px 0 0' }}><b>Suplementación:</b> {pau.suplementacion}</p>}
            {pau.observaciones && <p className="small mute" style={{ margin: '4px 0 0' }}>{pau.observaciones}</p>}
          </> : <p className="mute small" style={{ margin: 0 }}>Sin pauta para este día.</p>}
          <div className="sep" />
          <b className="small">Comidas registradas por el atleta</b>
          {!reg.length ? <p className="mute small" style={{ margin: '4px 0 0' }}>Ninguna todavía.</p> : (
            <ul className="lista">{reg.map((r) => (
              <li key={r.hora_registro}><Utensils size={16} color="var(--mute)" /><span className="grow">{hora(r.hora_registro)} · {r.descripcion || 'Comida'}</span><b>{r.kcal} kcal</b></li>
            ))}</ul>
          )}
        </Card>

        <Card>
          <header><h3>Check-in</h3></header>
          {chk ? (
            <div className="grid g4" style={{ gap: 10 }}>
              <div><small className="mute">Sueño</small><br /><b>{chk.horas_sueno} h</b></div>
              <div><small className="mute">Dolor</small><br /><b>{chk.dolor_muscular}/10</b></div>
              <div><small className="mute">Ánimo</small><br /><b>{ANIMO[chk.estado_animo]}</b></div>
              <div><small className="mute">FC reposo</small><br /><b>{chk.fc_reposo ? `${chk.fc_reposo} ppm` : '—'}</b></div>
              {chk.comentarios && <p className="small" style={{ gridColumn: '1/-1', margin: 0 }}>«{chk.comentarios}»</p>}
            </div>
          ) : <p className="mute small" style={{ margin: 0 }}>{f > hoy() ? 'Este día aún no ha llegado.' : 'El atleta no hizo check-in este día.'}</p>}
        </Card>
      </div>

      {modal === 'dia' && <FormDia dia={dia} onCerrar={() => setModal(null)} onGuardado={listo} />}
      {modal === 'sesion' && <FormSesion clavePlan={dia.clave_plan} fecha={f} onCerrar={() => setModal(null)} onGuardado={listo} />}
      {modal?.sesion && <FormSesion clavePlan={dia.clave_plan} fecha={f} inicial={modal.sesion} onCerrar={() => setModal(null)} onGuardado={listo} />}
      {modal?.borrarSesion && <Confirmar texto="Se eliminará la sesión con sus ejercicios." onNo={() => setModal(null)} onSi={async () => { if (await run(() => q(sb.from('sesion').delete().eq('clave_sesion', modal.borrarSesion.clave_sesion)), 'Sesión eliminada')) listo() }} />}
      {modal === 'pauta' && <FormPauta clavePlan={dia.clave_plan} fecha={f} finPlan={d.plan.fecha_fin} inicial={pau} profesionales={pros} yo={yo} onCerrar={() => setModal(null)} onGuardado={listo} />}
      {modal === 'borrarPauta' && <Confirmar texto="Se eliminará la pauta de este día." onNo={() => setModal(null)} onSi={async () => { if (await run(() => q(sb.from('pauta_nutricional').delete().eq('clave_plan', dia.clave_plan).eq('fecha_pauta', f)), 'Pauta eliminada')) listo() }} />}
    </Modal>
  )
}

export default function PlanDetalle({ clave, yo }) {
  const [diaSel, setDiaSel] = useState(null)
  const [editar, setEditar] = useState(false)
  const c = useCarga(async () => {
    const [plan, pros, carreras] = await Promise.all([cargarPlan(clave), q(sb.from('profesional').select('*').order('nombre')), q(sb.from('carrera').select('*').order('fecha_carrera'))])
    const atleta = plan.plan ? await q(sb.from('atleta').select('dni_atleta,nombre').eq('dni_atleta', plan.plan.dni_atleta).single()) : null
    return { ...plan, pros, carreras, atleta }
  }, [clave])
  const d = c.data
  if (d && !d.plan) return <Card><Empty icon={CalendarRange} titulo="Este plan no existe">Puede que se haya eliminado.<div style={{ marginTop: 12 }}><Btn onClick={() => ir('atletas')}>Volver</Btn></div></Empty></Card>
  return (
    <Estado c={c}>
      {d && (() => {
        const p = d.plan, h = hoy()
        const tot = d.dias.length
        const conSesion = d.dias.filter((x) => d.ses[x.fecha]?.length).length
        const conPauta = d.dias.filter((x) => d.pau[x.fecha]).length
        const pasados = d.dias.filter((x) => x.fecha <= h).length
        const chks = Object.keys(d.chk).length
        const pro = d.pros.find((x) => x.dni_profesional === p.dni_profesional)
        return (
          <>
            <Btn v="ghost" icon={ArrowLeft} onClick={() => ir(`atleta/${encodeURIComponent(p.dni_atleta)}`)} style={{ marginLeft: -10, marginBottom: 8 }}>{d.atleta?.nombre}</Btn>
            <Titulo sub={<><Flag size={15} style={{ verticalAlign: -2 }} /> {p.nombre_carrera} · {fMedia(p.fecha_carrera)}{p.carrera?.distancia_km ? ` · ${p.carrera.distancia_km} km` : ''} · {fCorta(p.fecha_inicio)} → {fCorta(p.fecha_fin)} · prescrito por {pro?.nombre} ({ESPECIALIDADES[pro?.especialidad]})</>}
              accion={<Btn v="sec" icon={Pencil} onClick={() => setEditar(true)}>Editar plan</Btn>}>{p.objetivo}</Titulo>
            {p.descripcion_objetivo && <p style={{ marginTop: -8 }}>{p.descripcion_objetivo}</p>}
            <div className="grid g4" style={{ marginBottom: 16 }}>
              <div className="card"><small className="mute">Días con sesiones</small><div style={{ font: "700 26px 'Barlow Condensed'" }}>{conSesion}/{tot}</div><Barra valor={conSesion} objetivo={tot} color="var(--naranja)" /></div>
              <div className="card"><small className="mute">Días con pauta</small><div style={{ font: "700 26px 'Barlow Condensed'" }}>{conPauta}/{tot}</div><Barra valor={conPauta} objetivo={tot} color="var(--descarga)" /></div>
              <div className="card"><small className="mute">Check-ins hechos</small><div style={{ font: "700 26px 'Barlow Condensed'" }}>{chks}/{pasados}</div><Barra valor={chks} objetivo={pasados || 1} color="var(--azul)" /></div>
              <div className="card"><small className="mute">Días sin definir</small><div style={{ font: "700 26px 'Barlow Condensed'" }}>{d.dias.filter((x) => x.tipo_dia === 'por definir').length}</div><small className="mute">Toca un día para definirlo</small></div>
            </div>
            <Card><Calendario d={d} onDia={setDiaSel} /></Card>
            {diaSel && <PanelDia d={d} dia={d.dias.find((x) => x.fecha === diaSel.fecha) || diaSel} pros={d.pros} yo={yo} onCambio={c.recargar} onCerrar={() => setDiaSel(null)} />}
            {editar && <FormPlan dniAtleta={p.dni_atleta} inicial={p} yo={yo} profesionales={d.pros} carreras={d.carreras} onCerrar={() => setEditar(false)} onGuardado={() => { setEditar(false); c.recargar() }} />}
          </>
        )
      })()}
    </Estado>
  )
}
