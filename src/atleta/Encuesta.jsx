import { useState } from 'react'
import { ArrowLeft, ArrowRight, Send, HeartHandshake, ClipboardList, ChevronRight } from 'lucide-react'
import { sb } from '../lib/supabase'
import { ir } from '../lib/ruta'
import { fMedia } from '../lib/fechas'
import { Barra, Btn, Card, Empty, useAccion } from '../ui/ui'

// Aviso en «Hoy» con las encuestas pendientes
export function AvisoEncuestas({ pendientes }) {
  if (!pendientes?.length) return null
  return pendientes.map((e) => (
    <button key={e.clave_cribado} className="cta" onClick={() => ir(`encuesta/${e.clave_cribado}`)}>
      <ClipboardList size={32} />
      <div style={{ flex: 1 }}>
        <b style={{ fontSize: 18 }}>Tienes una encuesta: {e.nombre}</b><br />
        <span className="mute">{e.preguntas.length} preguntas · 2-3 minutos{e.fecha_limite ? ` · antes del ${fMedia(e.fecha_limite)}` : ''}</span>
      </div>
      <ChevronRight />
    </button>
  ))
}

export default function ResponderEncuesta({ encuesta, onHecho }) {
  const [paso, setPaso] = useState(-1) // -1 = portada
  const [resp, setResp] = useState({})
  const [hecho, setHecho] = useState(false)
  const [run, ocupado] = useAccion()

  if (hecho) return (
    <Card style={{ maxWidth: 560, margin: '0 auto', textAlign: 'center' }}>
      <HeartHandshake size={44} color="var(--verde)" />
      <h2 style={{ margin: '10px 0 6px' }}>¡Gracias por responder!</h2>
      <p className="mute">Tu equipo revisará tus respuestas. Si necesitas hablar con alguien antes, escribe a tu profesional.</p>
      <Btn onClick={() => ir('hoy')}>Volver a Hoy</Btn>
    </Card>
  )
  if (!encuesta) return <Card><Empty icon={ClipboardList} titulo="No hay ninguna encuesta pendiente">Puede que ya la hayas respondido.<div style={{ marginTop: 12 }}><Btn onClick={() => ir('hoy')}>Volver a Hoy</Btn></div></Empty></Card>

  const P = encuesta.preguntas
  const p = P[paso]
  const valor = p ? resp[p.id_pregunta] : undefined
  const respondida = (q) => q.tipo_respuesta === 'texto' || resp[q.id_pregunta] !== undefined
  const set = (x) => setResp({ ...resp, [p.id_pregunta]: x })
  const siguiente = () => setPaso(paso + 1)
  const enviar = async () => {
    const faltan = P.filter((q) => !respondida(q))
    if (faltan.length) { setPaso(P.indexOf(faltan[0])); return }
    const ok = await run(async () => { const { error } = await sb.rpc('responder_encuesta', { p_clave_cribado: encuesta.clave_cribado, p_respuestas: resp }); if (error) throw error })
    if (ok) { setHecho(true); onHecho() }
  }

  if (paso === -1) return (
    <Card style={{ maxWidth: 640, margin: '0 auto' }}>
      <ClipboardList size={34} color="var(--verde)" />
      <h1 style={{ margin: '10px 0 8px' }}>{encuesta.nombre}</h1>
      {encuesta.descripcion && <p>{encuesta.descripcion}</p>}
      <p className="mute">{P.length} preguntas. No hay respuestas buenas ni malas: contesta con sinceridad. Solo las verá tu equipo de profesionales.</p>
      <div className="row" style={{ justifyContent: 'space-between', marginTop: 16 }}>
        <Btn v="ghost" icon={ArrowLeft} onClick={() => ir('hoy')}>Ahora no</Btn>
        <Btn icon={ArrowRight} onClick={siguiente}>Empezar</Btn>
      </div>
    </Card>
  )

  const ultima = paso === P.length - 1
  const opciones = p.tipo_respuesta === 'si_no' ? [[1, 'Sí'], [0, 'No']] : Array.from({ length: p.escala_max - p.escala_min + 1 }, (_, i) => [p.escala_min + i, ''])
  return (
    <div style={{ maxWidth: 640, margin: '0 auto' }}>
      <div className="row small mute" style={{ justifyContent: 'space-between', marginBottom: 6 }}><span>{encuesta.nombre}</span><span>{paso + 1} de {P.length}</span></div>
      <Barra valor={paso + 1} objetivo={P.length} />
      <Card style={{ marginTop: 14 }}>
        <h2 style={{ fontSize: 26, marginBottom: 18 }}>{p.texto}</h2>
        {p.tipo_respuesta === 'texto' ? (
          <textarea value={valor ?? ''} onChange={(e) => set(e.target.value)} placeholder="Escribe aquí (opcional)" style={{ minHeight: 120 }} autoFocus />
        ) : (
          <>
            <div className={p.tipo_respuesta === 'si_no' ? 'escala dos' : 'escala'} role="radiogroup" style={p.tipo_respuesta === 'escala' ? { gridTemplateColumns: `repeat(${opciones.length}, minmax(0, 1fr))` } : undefined}>
              {opciones.map(([n, t]) => (
                <button type="button" key={n} role="radio" aria-checked={valor === n} className={valor === n ? 'on' : ''} onClick={() => set(n)}>
                  <b>{t || n}</b>
                  {p.tipo_respuesta === 'escala' && n === p.escala_min && p.etiqueta_min && <span>{p.etiqueta_min}</span>}
                  {p.tipo_respuesta === 'escala' && n === p.escala_max && p.etiqueta_max && <span>{p.etiqueta_max}</span>}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="row" style={{ justifyContent: 'space-between', marginTop: 20 }}>
          <Btn v="ghost" icon={ArrowLeft} onClick={() => setPaso(paso - 1)}>Anterior</Btn>
          {ultima
            ? <Btn v="acc" icon={Send} disabled={ocupado || !respondida(p)} onClick={enviar}>{ocupado ? 'Enviando…' : 'Enviar respuestas'}</Btn>
            : <Btn icon={ArrowRight} disabled={!respondida(p)} onClick={siguiente}>Siguiente</Btn>}
        </div>
      </Card>
    </div>
  )
}
