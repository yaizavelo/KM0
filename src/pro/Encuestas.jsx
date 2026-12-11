import { useState } from 'react'
import { Plus, ClipboardList, Pencil, Trash2, ArrowUp, ArrowDown, Save, Copy } from 'lucide-react'
import { sb, q } from '../lib/supabase'
import { TIPOS_ENCUESTA, TIPOS_RESPUESTA } from '../lib/catalogos'
import { Badge, Btn, Card, Confirmar, Empty, Estado, Field, Modal, Select, Titulo, useAccion, useCarga } from '../ui/ui'

const nuevaPregunta = () => ({ texto: '', tipo_respuesta: 'escala', escala_min: 0, escala_max: 3, etiqueta_min: 'Nunca', etiqueta_max: 'Siempre', invertida: false })

export function rango(e) {
  let min = 0, max = 0
  for (const p of e.encuesta_pregunta || []) {
    if (p.tipo_respuesta === 'escala') { min += p.escala_min; max += p.escala_max }
    if (p.tipo_respuesta === 'si_no') max += 1
  }
  return [min, max]
}

function FormEncuesta({ inicial, yo, onCerrar, onGuardado }) {
  const editando = !!inicial?.id_encuesta
  const [v, setV] = useState({
    nombre: inicial?.nombre || '', descripcion: inicial?.descripcion || '', tipo: inicial?.tipo || 'otro',
    alerta_si: inicial?.alerta_si || 'mayor_igual', umbral_alerta: inicial?.umbral_alerta ?? '', activa: inicial?.activa ?? true,
  })
  const [preg, setPreg] = useState(inicial?.encuesta_pregunta?.length ? [...inicial.encuesta_pregunta].sort((a, b) => a.orden - b.orden).map((p) => ({ ...p, etiqueta_min: p.etiqueta_min || '', etiqueta_max: p.etiqueta_max || '' })) : [nuevaPregunta()])
  const [run, ocupado] = useAccion()
  const set = (k) => (e) => setV({ ...v, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const setP = (i, k, val) => setPreg(preg.map((p, j) => (j === i ? { ...p, [k]: val } : p)))
  const mover = (i, d) => { const j = i + d; if (j < 0 || j >= preg.length) return; const c = [...preg];[c[i], c[j]] = [c[j], c[i]]; setPreg(c) }
  const [mn, mx] = rango({ encuesta_pregunta: preg.map((p) => ({ ...p, escala_min: Number(p.escala_min), escala_max: Number(p.escala_max) })) })

  const enviar = async (e) => {
    e.preventDefault()
    const cab = { nombre: v.nombre.trim(), descripcion: v.descripcion.trim() || null, tipo: v.tipo, alerta_si: v.alerta_si, umbral_alerta: v.umbral_alerta === '' ? null : Number(v.umbral_alerta), activa: v.activa }
    const ok = await run(async () => {
      let id = inicial?.id_encuesta
      if (editando) await q(sb.from('encuesta').update(cab).eq('id_encuesta', id))
      else id = (await q(sb.from('encuesta').insert({ ...cab, dni_profesional: yo.dni_profesional }).select('id_encuesta').single())).id_encuesta
      // Las preguntas que ya tienen respuestas se conservan; se actualizan o se añaden las del formulario
      const ids = preg.filter((p) => p.id_pregunta).map((p) => p.id_pregunta)
      const viejas = (inicial?.encuesta_pregunta || []).filter((p) => !ids.includes(p.id_pregunta)).map((p) => p.id_pregunta)
      if (viejas.length) await q(sb.from('encuesta_pregunta').delete().in('id_pregunta', viejas))
      for (const [i, p] of preg.entries()) {
        const fila = { id_encuesta: id, orden: i + 1, texto: p.texto.trim(), tipo_respuesta: p.tipo_respuesta, escala_min: Number(p.escala_min), escala_max: Number(p.escala_max), etiqueta_min: p.etiqueta_min.trim() || null, etiqueta_max: p.etiqueta_max.trim() || null, invertida: !!p.invertida }
        if (p.tipo_respuesta !== 'escala') { fila.escala_min = 0; fila.escala_max = 1 }
        if (p.id_pregunta) await q(sb.from('encuesta_pregunta').update(fila).eq('id_pregunta', p.id_pregunta))
        else await q(sb.from('encuesta_pregunta').insert(fila))
      }
    }, editando ? 'Encuesta guardada' : 'Encuesta creada')
    if (ok) onGuardado()
  }

  return (
    <Modal titulo={editando ? 'Editar encuesta' : 'Nueva encuesta'} onClose={onCerrar} ancho={860}>
      <form onSubmit={enviar} className="stack">
        <div className="form">
          <Field label="Nombre" req full><input required value={v.nombre} onChange={set('nombre')} placeholder="Bienestar semanal" /></Field>
          <Field label="Descripción" full hint="La ve el atleta antes de empezar"><textarea value={v.descripcion} onChange={set('descripcion')} /></Field>
          <Field label="Tipo" req><Select opciones={TIPOS_ENCUESTA} value={v.tipo} onChange={set('tipo')} /></Field>
          <Field label="Disponible para asignar"><label className="row" style={{ fontWeight: 500, minHeight: 46 }}><input type="checkbox" checked={v.activa} onChange={set('activa')} style={{ width: 22, minHeight: 22 }} /> Activa</label></Field>
          <Field label="Crear alerta automática si la puntuación es…" hint={`Puntuación posible: de ${mn} a ${mx}. Déjalo vacío para no crear alertas automáticas.`}>
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <select value={v.alerta_si} onChange={set('alerta_si')} style={{ flex: 1 }}><option value="mayor_igual">mayor o igual que</option><option value="menor_igual">menor o igual que</option></select>
              <input type="number" value={v.umbral_alerta} onChange={set('umbral_alerta')} style={{ width: 100 }} aria-label="Umbral" />
            </div>
          </Field>
        </div>

        <div>
          <h3 style={{ marginBottom: 8 }}>Preguntas ({preg.length})</h3>
          {preg.map((p, i) => (
            <div key={p.id_pregunta || `n${i}`} className="card" style={{ padding: 12, marginBottom: 10 }}>
              <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                <b style={{ paddingTop: 12, minWidth: 22 }}>{i + 1}.</b>
                <div className="form" style={{ flex: 1, gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
                  <Field label="Pregunta" req full><input required value={p.texto} onChange={(e) => setP(i, 'texto', e.target.value)} /></Field>
                  <Field label="Tipo de respuesta"><Select opciones={TIPOS_RESPUESTA} value={p.tipo_respuesta} onChange={(e) => setP(i, 'tipo_respuesta', e.target.value)} /></Field>
                  {p.tipo_respuesta === 'escala' && <>
                    <Field label="Desde"><input type="number" value={p.escala_min} onChange={(e) => setP(i, 'escala_min', e.target.value)} /></Field>
                    <Field label="Hasta"><input type="number" min={Number(p.escala_min) + 1} value={p.escala_max} onChange={(e) => setP(i, 'escala_max', e.target.value)} /></Field>
                    <Field label="Texto del mínimo"><input value={p.etiqueta_min} onChange={(e) => setP(i, 'etiqueta_min', e.target.value)} placeholder="Nunca" /></Field>
                    <Field label="Texto del máximo"><input value={p.etiqueta_max} onChange={(e) => setP(i, 'etiqueta_max', e.target.value)} placeholder="Siempre" /></Field>
                  </>}
                  {p.tipo_respuesta !== 'texto' && <Field label="Puntuación invertida" full hint="Márcalo si una respuesta alta debe sumar pocos puntos (p. ej. «estrés» en una encuesta de bienestar)">
                    <label className="row" style={{ fontWeight: 500 }}><input type="checkbox" checked={!!p.invertida} onChange={(e) => setP(i, 'invertida', e.target.checked)} style={{ width: 22, minHeight: 22 }} /> Invertir</label>
                  </Field>}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <button type="button" className="icon" aria-label="Subir" onClick={() => mover(i, -1)}><ArrowUp size={17} /></button>
                  <button type="button" className="icon" aria-label="Bajar" onClick={() => mover(i, 1)}><ArrowDown size={17} /></button>
                  {preg.length > 1 && <button type="button" className="icon" aria-label="Quitar pregunta" onClick={() => setPreg(preg.filter((_, j) => j !== i))}><Trash2 size={17} /></button>}
                </div>
              </div>
            </div>
          ))}
          <Btn type="button" v="sec" icon={Plus} onClick={() => setPreg([...preg, nuevaPregunta()])}>Añadir pregunta</Btn>
        </div>
        <div className="acciones"><Btn type="button" v="sec" onClick={onCerrar}>Cancelar</Btn><Btn disabled={ocupado} icon={Save}>{ocupado ? 'Guardando…' : 'Guardar encuesta'}</Btn></div>
      </form>
    </Modal>
  )
}

export async function cargarEncuestas() {
  const e = await q(sb.from('encuesta').select('*, encuesta_pregunta(*)').order('nombre'))
  e.forEach((x) => x.encuesta_pregunta.sort((a, b) => a.orden - b.orden))
  return e
}

export default function Encuestas({ yo }) {
  const [modal, setModal] = useState(null)
  const [run] = useAccion()
  const c = useCarga(async () => {
    const [enc, usos] = await Promise.all([cargarEncuestas(), q(sb.from('cribado').select('id_encuesta,estado').not('id_encuesta', 'is', null))])
    return enc.map((e) => ({ ...e, usos: usos.filter((u) => u.id_encuesta === e.id_encuesta) }))
  }, [])
  const listo = () => { setModal(null); c.recargar() }
  return (
    <>
      <Titulo sub="Cuestionarios que puedes asignar a tus atletas desde su ficha (pestaña Cribados). El atleta los responde en su app y tú revisas las respuestas."
        accion={<Btn icon={Plus} onClick={() => setModal({ nueva: true })}>Nueva encuesta</Btn>}>Encuestas</Titulo>
      <Estado c={c}>
        {c.data && (!c.data.length ? <Card><Empty icon={ClipboardList} titulo="Aún no hay encuestas"><Btn icon={Plus} onClick={() => setModal({ nueva: true })}>Crear la primera</Btn></Empty></Card> : (
          <div className="grid gauto">
            {c.data.map((e) => {
              const [mn, mx] = rango(e)
              const pend = e.usos.filter((u) => u.estado !== 'revisado').length
              return (
                <Card key={e.id_encuesta} style={{ opacity: e.activa ? 1 : .6 }}>
                  <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                    <div>
                      <div className="row" style={{ gap: 6, marginBottom: 6 }}><Badge c={e.tipo === 'tca' ? 'var(--competi)' : e.tipo === 'bienestar' ? 'var(--descarga)' : 'var(--azul)'}>{TIPOS_ENCUESTA[e.tipo]}</Badge>{!e.activa && <Badge c="var(--pordef)">Desactivada</Badge>}</div>
                      <h3>{e.nombre}</h3>
                    </div>
                    <div className="row" style={{ gap: 0, flexWrap: 'nowrap' }}>
                      <button className="icon" aria-label="Duplicar" title="Duplicar" onClick={() => setModal({ editar: { ...e, id_encuesta: undefined, nombre: `${e.nombre} (copia)`, encuesta_pregunta: e.encuesta_pregunta.map(({ id_pregunta, ...p }) => p) } })}><Copy size={17} /></button>
                      <button className="icon" aria-label="Editar" onClick={() => setModal({ editar: e })}><Pencil size={17} /></button>
                      <button className="icon" aria-label="Eliminar" onClick={() => setModal({ borrar: e })}><Trash2 size={17} /></button>
                    </div>
                  </div>
                  {e.descripcion && <p className="small mute" style={{ margin: '8px 0' }}>{e.descripcion}</p>}
                  <div className="small" style={{ display: 'grid', gap: 3, marginTop: 8 }}>
                    <span><b>{e.encuesta_pregunta.length}</b> preguntas · puntuación de {mn} a {mx}</span>
                    <span>{e.umbral_alerta != null ? <>Alerta si la puntuación es <b>{e.alerta_si === 'mayor_igual' ? '≥' : '≤'} {e.umbral_alerta}</b></> : 'Sin alerta automática'}</span>
                    <span className="mute">Asignada {e.usos.length} {e.usos.length === 1 ? 'vez' : 'veces'}{pend ? ` · ${pend} en curso` : ''}</span>
                  </div>
                </Card>
              )
            })}
          </div>
        ))}
      </Estado>
      {modal?.nueva && <FormEncuesta yo={yo} onCerrar={() => setModal(null)} onGuardado={listo} />}
      {modal?.editar && <FormEncuesta yo={yo} inicial={modal.editar} onCerrar={() => setModal(null)} onGuardado={listo} />}
      {modal?.borrar && <Confirmar texto={modal.borrar.usos.length ? `«${modal.borrar.nombre}» ya se ha asignado ${modal.borrar.usos.length} veces. Si la eliminas se perderán las respuestas de esas encuestas. Si solo quieres dejar de usarla, edítala y desmarca «Activa».` : `Se eliminará la encuesta «${modal.borrar.nombre}».`}
        onNo={() => setModal(null)} onSi={async () => { if (await run(() => q(sb.from('encuesta').delete().eq('id_encuesta', modal.borrar.id_encuesta)), 'Encuesta eliminada')) listo() }} />}
    </>
  )
}
