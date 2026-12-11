import { useState } from 'react'
import { Send, FileHeart, Plus, Trash2, Eye, ClipboardCheck, BellRing, Save, Pencil } from 'lucide-react'
import { sb, q } from '../lib/supabase'
import { hoy, fMedia, sumarDias } from '../lib/fechas'
import { ESPECIALIDADES, ESTADO_CRIBADO, GRAVEDAD, TIPOS_ENCUESTA } from '../lib/catalogos'
import { Badge, Btn, Card, Confirmar, Empty, Estado, Field, Modal, Select, Spinner, useAccion, useCarga } from '../ui/ui'
import { FormCribado } from './formularios'
import { cargarEncuestas, rango } from './Encuestas'

const opcionesPro = (pros) => Object.fromEntries(pros.map((p) => [p.dni_profesional, `${p.nombre} · ${ESPECIALIDADES[p.especialidad]}`]))

function Asignar({ atleta, encuestas, pros, yo, onCerrar, onGuardado }) {
  const activas = encuestas.filter((e) => e.activa)
  const [id, setId] = useState(activas[0]?.id_encuesta ? String(activas[0].id_encuesta) : '')
  const enc = activas.find((e) => String(e.id_encuesta) === id)
  const porDefecto = (e) => (e?.tipo === 'tca' ? pros.find((p) => p.especialidad === 'psicologo')?.dni_profesional : null) || yo.dni_profesional
  const [rev, setRev] = useState(porDefecto(enc))
  const [limite, setLimite] = useState(sumarDias(hoy(), 7))
  const [run, ocupado] = useAccion()
  const enviar = async (ev) => {
    ev.preventDefault()
    const ok = await run(() => q(sb.from('cribado').insert({
      dni_atleta: atleta.dni_atleta, dni_profesional: rev, id_encuesta: enc.id_encuesta, nombre_cuestionario: enc.nombre,
      estado: 'pendiente', fecha_asignacion: hoy(), fecha_limite: limite || null,
    })), `Encuesta enviada a ${atleta.nombre.split(' ')[0]}`)
    if (ok) onGuardado()
  }
  if (!activas.length) return <Modal titulo="Asignar encuesta" onClose={onCerrar} ancho={480}><Empty icon={FileHeart} titulo="No hay encuestas activas">Créalas en el menú «Encuestas».</Empty></Modal>
  return (
    <Modal titulo={`Asignar encuesta a ${atleta.nombre}`} onClose={onCerrar} ancho={560}>
      <form className="stack" onSubmit={enviar}>
        <Field label="Encuesta" req>
          <select required value={id} onChange={(e) => { setId(e.target.value); setRev(porDefecto(activas.find((x) => String(x.id_encuesta) === e.target.value))) }}>
            {activas.map((e) => <option key={e.id_encuesta} value={e.id_encuesta}>{e.nombre} · {TIPOS_ENCUESTA[e.tipo]}</option>)}
          </select>
        </Field>
        {enc && <p className="aviso" style={{ margin: 0 }}>{enc.encuesta_pregunta.length} preguntas.{enc.descripcion ? ` ${enc.descripcion}` : ''}</p>}
        <div className="form">
          <Field label="Responder antes del" hint="Opcional"><input type="date" min={hoy()} value={limite} onChange={(e) => setLimite(e.target.value)} /></Field>
          <Field label="La revisará" req><Select required opciones={opcionesPro(pros)} value={rev} onChange={(e) => setRev(e.target.value)} /></Field>
        </div>
        <p className="small mute" style={{ margin: 0 }}>El atleta la verá en su pantalla «Hoy». Nunca verá la puntuación, tu revisión ni las alertas.</p>
        <div className="acciones"><Btn type="button" v="sec" onClick={onCerrar}>Cancelar</Btn><Btn disabled={ocupado} icon={Send}>Enviar al atleta</Btn></div>
      </form>
    </Modal>
  )
}

function Revisar({ cribado, encuesta, pros, yo, onCerrar, onGuardado }) {
  const c = useCarga(async () => {
    const [resp, alertas] = await Promise.all([
      q(sb.from('cribado_respuesta').select('*').eq('clave_cribado', cribado.clave_cribado)),
      q(sb.from('alerta').select('*').eq('clave_cribado', cribado.clave_cribado).order('clave_alerta')),
    ])
    return { resp, alertas }
  }, [cribado.clave_cribado])
  const [v, setV] = useState({ resultado: cribado.resultado || '', observaciones: cribado.observaciones || '', dni_profesional: cribado.dni_profesional || yo.dni_profesional })
  const [alerta, setAlerta] = useState(false)
  const [al, setAl] = useState({ gravedad: 'media', descripcion: `Revisión de «${cribado.nombre_cuestionario}»: requiere seguimiento.` })
  const [run, ocupado] = useAccion()
  const preguntas = encuesta?.encuesta_pregunta || []
  const [mn, mx] = encuesta ? rango(encuesta) : [0, 0]
  const pasa = encuesta?.umbral_alerta != null && cribado.puntuacion != null &&
    (encuesta.alerta_si === 'mayor_igual' ? cribado.puntuacion >= encuesta.umbral_alerta : cribado.puntuacion <= encuesta.umbral_alerta)

  const enviar = async (e) => {
    e.preventDefault()
    const ok = await run(async () => {
      await q(sb.from('cribado').update({ resultado: v.resultado.trim(), observaciones: v.observaciones.trim() || null, dni_profesional: v.dni_profesional, estado: 'revisado' }).eq('clave_cribado', cribado.clave_cribado))
      if (alerta) { const { error } = await sb.rpc('crear_alerta_cribado', { p_clave_cribado: cribado.clave_cribado, p_gravedad: al.gravedad, p_descripcion: al.descripcion.trim() }); if (error) throw error }
    }, alerta ? 'Revisión guardada y alerta creada' : 'Revisión guardada')
    if (ok) onGuardado()
  }
  return (
    <Modal titulo={`Revisar · ${cribado.nombre_cuestionario}`} onClose={onCerrar} ancho={760}>
      <Estado c={c}>
        {c.data && (
          <form className="stack" onSubmit={enviar}>
            <div className="grid g3" style={{ gap: 10 }}>
              <div className="stat" style={{ '--s': pasa ? 'var(--rojo)' : 'var(--descarga)' }}><ClipboardCheck size={22} /><b>{cribado.puntuacion ?? '—'}</b><span>puntos (de {mn} a {mx})</span></div>
              <div className="stat" style={{ '--s': 'var(--azul)' }}><FileHeart size={22} /><b style={{ fontSize: 20 }}>{fMedia(cribado.fecha_realizacion)}</b><span>respondida</span></div>
              <div className="stat" style={{ '--s': c.data.alertas.length ? 'var(--rojo)' : 'var(--pordef)' }}><BellRing size={22} /><b>{c.data.alertas.length}</b><span>{c.data.alertas.length === 1 ? 'alerta' : 'alertas'}</span></div>
            </div>
            {encuesta?.umbral_alerta != null && <p className="small" style={{ margin: 0 }}>Umbral de alerta: {encuesta.alerta_si === 'mayor_igual' ? '≥' : '≤'} {encuesta.umbral_alerta}. {pasa ? <b style={{ color: 'var(--rojo)' }}>La puntuación lo ha superado.</b> : 'No lo ha superado.'}</p>}

            <div>
              <h3 style={{ marginBottom: 6 }}>Respuestas del atleta</h3>
              {!encuesta ? <p className="mute small">La plantilla de esta encuesta se eliminó; solo queda la puntuación.</p> : (
                <ol style={{ margin: 0, paddingLeft: 22 }}>
                  {preguntas.map((p) => {
                    const r = c.data.resp.find((x) => x.id_pregunta === p.id_pregunta)
                    const n = r?.valor_num
                    let txt = '—'
                    if (p.tipo_respuesta === 'texto') txt = r?.valor_texto || 'Sin respuesta'
                    else if (p.tipo_respuesta === 'si_no') txt = n == null ? '—' : n ? 'Sí' : 'No'
                    else if (n != null) txt = `${n}${n === p.escala_min && p.etiqueta_min ? ` · ${p.etiqueta_min}` : n === p.escala_max && p.etiqueta_max ? ` · ${p.etiqueta_max}` : ''} (de ${p.escala_min} a ${p.escala_max})`
                    const alto = p.tipo_respuesta === 'escala' && n != null && (p.invertida ? n <= p.escala_min : n >= p.escala_max)
                    return <li key={p.id_pregunta} style={{ padding: '6px 0', borderBottom: '1px solid var(--linea)' }}><div>{p.texto}</div><b style={{ color: alto ? 'var(--rojo)' : undefined }}>{txt}</b></li>
                  })}
                </ol>
              )}
            </div>

            <div className="form">
              <Field label="Tu reflexión / resultado" req full><textarea required value={v.resultado} onChange={(e) => setV({ ...v, resultado: e.target.value })} placeholder="Conclusión de la revisión" /></Field>
              <Field label="Observaciones" full><textarea value={v.observaciones} onChange={(e) => setV({ ...v, observaciones: e.target.value })} placeholder="Próximos pasos, derivación…" /></Field>
              <Field label="Revisado por" req><Select required opciones={opcionesPro(pros)} value={v.dni_profesional} onChange={(e) => setV({ ...v, dni_profesional: e.target.value })} /></Field>
            </div>

            <div className="card" style={{ padding: 14, background: alerta ? '#fff4f6' : undefined }}>
              <label className="row" style={{ fontWeight: 600 }}><input type="checkbox" checked={alerta} onChange={(e) => setAlerta(e.target.checked)} style={{ width: 22, minHeight: 22 }} /> Activar una alerta para el equipo</label>
              {alerta && <div className="form" style={{ marginTop: 10 }}>
                <Field label="Gravedad" req><Select opciones={GRAVEDAD} value={al.gravedad} onChange={(e) => setAl({ ...al, gravedad: e.target.value })} /></Field>
                <Field label="Descripción" req full><input required value={al.descripcion} onChange={(e) => setAl({ ...al, descripcion: e.target.value })} /></Field>
              </div>}
            </div>
            <div className="acciones"><Btn type="button" v="sec" onClick={onCerrar}>Cerrar</Btn><Btn disabled={ocupado} icon={Save}>{cribado.estado === 'revisado' ? 'Guardar cambios' : 'Guardar revisión'}</Btn></div>
          </form>
        )}
      </Estado>
    </Modal>
  )
}

export default function CribadosAtleta({ atleta, pros, yo, onCambio }) {
  const [modal, setModal] = useState(null)
  const [run] = useAccion()
  const c = useCarga(async () => {
    const [cribados, encuestas] = await Promise.all([
      q(sb.from('cribado').select('*').eq('dni_atleta', atleta.dni_atleta).order('clave_cribado', { ascending: false })),
      cargarEncuestas(),
    ])
    return { cribados, encuestas }
  }, [atleta.dni_atleta])
  const listo = () => { setModal(null); c.recargar(); onCambio?.() }
  const pro = (x) => pros.find((p) => p.dni_profesional === x)
  const orden = { completado: 0, pendiente: 1, revisado: 2 }
  return (
    <Card>
      <header>
        <h3>Cribados TCA y encuestas</h3>
        <div className="row">
          <Btn v="sec" icon={Plus} onClick={() => setModal('externo')}>Registrar resultado externo</Btn>
          <Btn icon={Send} onClick={() => setModal('asignar')}>Asignar encuesta</Btn>
        </div>
      </header>
      <p className="aviso" style={{ marginTop: 0 }}>El atleta responde las encuestas desde su app. Las puntuaciones, tus revisiones y las alertas solo las ven los profesionales.</p>
      <Estado c={c}>
        {c.data && (!c.data.cribados.length ? <Empty icon={FileHeart} titulo="Sin cribados">Asígnale una encuesta para que la responda desde su app.</Empty> : (
          <ul className="lista">
            {[...c.data.cribados].sort((a, b) => orden[a.estado] - orden[b.estado]).map((x) => {
              const st = ESTADO_CRIBADO[x.estado]
              const vencida = x.estado === 'pendiente' && x.fecha_limite && x.fecha_limite < hoy()
              return (
                <li key={x.clave_cribado}>
                  <div className="grow">
                    <div className="row" style={{ gap: 8 }}><b>{x.nombre_cuestionario}</b><Badge c={vencida ? 'var(--rojo)' : st.c}>{vencida ? 'Fuera de plazo' : st.t}</Badge>{x.puntuacion != null && <span className="small"><b>{x.puntuacion}</b> puntos</span>}</div>
                    <small className="mute">
                      {x.estado === 'pendiente' ? `Enviada el ${fMedia(x.fecha_asignacion)}${x.fecha_limite ? ` · responder antes del ${fMedia(x.fecha_limite)}` : ''}` : `Realizada el ${fMedia(x.fecha_realizacion)}`}
                      {' · '}revisa {pro(x.dni_profesional)?.nombre || '—'}
                    </small>
                    {x.estado === 'revisado' && x.resultado && <div className="small" style={{ marginTop: 4 }}>{x.resultado}{x.observaciones ? <span className="mute"> · {x.observaciones}</span> : ''}</div>}
                  </div>
                  <div className="acts">
                    {x.estado === 'completado' && <Btn v="acc" className="mini" icon={Eye} onClick={() => setModal({ revisar: x })}>Revisar</Btn>}
                    {x.estado === 'revisado' && (x.id_encuesta || x.puntuacion != null
                      ? <Btn v="sec" className="mini" icon={Eye} onClick={() => setModal({ revisar: x })}>Ver</Btn>
                      : <button className="icon" aria-label="Editar" onClick={() => setModal({ editarExterno: x })}><Pencil size={17} /></button>)}
                    <button className="icon" aria-label={x.estado === 'pendiente' ? 'Cancelar encuesta' : 'Eliminar'} onClick={() => setModal({ borrar: x })}><Trash2 size={17} /></button>
                  </div>
                </li>
              )
            })}
          </ul>
        ))}
      </Estado>
      {modal === 'asignar' && c.data && <Asignar atleta={atleta} encuestas={c.data.encuestas} pros={pros} yo={yo} onCerrar={() => setModal(null)} onGuardado={listo} />}
      {modal === 'externo' && <FormCribado dniAtleta={atleta.dni_atleta} yo={yo} profesionales={pros} onCerrar={() => setModal(null)} onGuardado={listo} />}
      {modal?.editarExterno && <FormCribado dniAtleta={atleta.dni_atleta} inicial={modal.editarExterno} yo={yo} profesionales={pros} onCerrar={() => setModal(null)} onGuardado={listo} />}
      {modal?.revisar && <Revisar cribado={modal.revisar} encuesta={c.data.encuestas.find((e) => e.id_encuesta === modal.revisar.id_encuesta)} pros={pros} yo={yo} onCerrar={() => setModal(null)} onGuardado={listo} />}
      {modal?.borrar && <Confirmar texto={modal.borrar.estado === 'pendiente' ? 'Se cancelará esta encuesta y el atleta dejará de verla.' : 'Se eliminará este cribado con sus respuestas y sus alertas.'}
        si={modal.borrar.estado === 'pendiente' ? 'Cancelar encuesta' : 'Eliminar'} onNo={() => setModal(null)}
        onSi={async () => { if (await run(() => q(sb.from('cribado').delete().eq('clave_cribado', modal.borrar.clave_cribado)), 'Hecho')) listo() }} />}
    </Card>
  )
}
