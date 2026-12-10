import { useState } from 'react'
import { Moon, Activity, HeartPulse, Save, CheckCircle2 } from 'lucide-react'
import { sb, q } from '../lib/supabase'
import { ir } from '../lib/ruta'
import { hoy, fLarga, fMedia, sumarDias, ahoraHora } from '../lib/fechas'
import { ANIMO } from '../lib/catalogos'
import { Btn, Card, Field, Titulo, useAccion } from '../ui/ui'

export default function Checkin({ d, recargar }) {
  const h = hoy()
  const dia = d.dias.find((x) => x.fecha === h)
  const previo = d.chk[h]
  const [v, setV] = useState({
    horas_sueno: previo?.horas_sueno ?? 7.5, dolor_muscular: previo?.dolor_muscular ?? 2, estado_animo: previo?.estado_animo ?? null,
    fc_reposo: previo?.fc_reposo ?? '', comentarios: previo?.comentarios ?? '',
  })
  const [run, ocupado] = useAccion()
  const set = (k, x) => setV((p) => ({ ...p, [k]: x }))

  if (!dia) return <><Titulo>Check-in</Titulo><Card><p style={{ margin: 0 }}>Hoy no forma parte de tu plan, así que no hay check-in que hacer.</p></Card></>

  const enviar = async (e) => {
    e.preventDefault()
    const datos = {
      horas_sueno: Number(v.horas_sueno), dolor_muscular: Number(v.dolor_muscular), estado_animo: v.estado_animo,
      fc_reposo: v.fc_reposo === '' ? null : Number(v.fc_reposo), comentarios: v.comentarios.trim() || null,
    }
    const ok = await run(() => previo
      ? q(sb.from('checkin').update(datos).eq('clave_plan', dia.clave_plan).eq('fecha_checkin', h))
      : q(sb.from('checkin').insert({ ...datos, clave_plan: dia.clave_plan, fecha_checkin: h, hora_checkin: ahoraHora() })), previo ? 'Check-in actualizado' : '¡Check-in guardado! Gracias')
    if (ok) { recargar(); ir('hoy') }
  }
  const semana = Array.from({ length: 7 }, (_, i) => sumarDias(h, i - 6)).filter((f) => d.dias.some((x) => x.fecha === f))
  const colorDolor = v.dolor_muscular >= 7 ? 'var(--rojo)' : v.dolor_muscular >= 5 ? 'var(--naranja)' : 'var(--verde)'

  return (
    <>
      <Titulo sub={fLarga(h)}>{previo ? 'Tu check-in de hoy' : '¿Cómo estás hoy?'}</Titulo>
      <form onSubmit={enviar} className="stack" style={{ maxWidth: 640 }}>
        <Card>
          <Field label={<><Moon size={16} style={{ verticalAlign: -3 }} /> ¿Cuántas horas has dormido?</>} req>
            <div className="rango"><input type="range" min={0} max={12} step={0.5} value={v.horas_sueno} onChange={(e) => set('horas_sueno', e.target.value)} aria-label="Horas de sueño" /><output>{v.horas_sueno} h</output></div>
          </Field>
        </Card>
        <Card>
          <Field label={<><Activity size={16} style={{ verticalAlign: -3 }} /> Dolor muscular (0 = nada, 10 = máximo)</>} req>
            <div className="rango"><input type="range" min={0} max={10} step={1} value={v.dolor_muscular} onChange={(e) => set('dolor_muscular', e.target.value)} aria-label="Dolor muscular" /><output style={{ color: colorDolor }}>{v.dolor_muscular}/10</output></div>
          </Field>
        </Card>
        <Card>
          <Field label="Estado de ánimo" req>
            <div className="escala" role="radiogroup" aria-label="Estado de ánimo">
              {[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} role="radio" aria-checked={v.estado_animo === n} className={v.estado_animo === n ? 'on' : ''} onClick={() => set('estado_animo', n)}><b>{n}</b>{ANIMO[n]}</button>)}
            </div>
          </Field>
        </Card>
        <Card>
          <div className="form">
            <Field label={<><HeartPulse size={16} style={{ verticalAlign: -3 }} /> Pulso en reposo (ppm)</>} hint="Al despertar, antes de levantarte"><input type="number" inputMode="numeric" min={25} max={220} value={v.fc_reposo} onChange={(e) => set('fc_reposo', e.target.value)} /></Field>
            <Field label="Comentarios" full><textarea value={v.comentarios} onChange={(e) => set('comentarios', e.target.value)} placeholder="¿Algo que tu equipo deba saber?" /></Field>
          </div>
        </Card>
        {!v.estado_animo && <p className="mute small" style={{ margin: 0 }}>Elige tu estado de ánimo para poder guardar.</p>}
        <Btn className="big" icon={Save} disabled={ocupado || !v.estado_animo}>{previo ? 'Guardar cambios' : 'Enviar check-in'}</Btn>
      </form>
      <Card style={{ maxWidth: 640, marginTop: 16 }}>
        <h3>Esta semana</h3>
        <div className="row" style={{ gap: 6 }}>{semana.map((f) => (
          <div key={f} style={{ textAlign: 'center', flex: 1 }}>
            {d.chk[f] ? <CheckCircle2 color="var(--descarga)" /> : <span style={{ display: 'inline-block', width: 24, height: 24, border: '2px dashed var(--pordef)', borderRadius: '50%' }} />}
            <div className="small mute">{fMedia(f).split(' ')[0]}</div>
          </div>
        ))}</div>
      </Card>
    </>
  )
}
