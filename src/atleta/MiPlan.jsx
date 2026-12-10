import { useState } from 'react'
import { Flag, Dumbbell, Footprints, Pill } from 'lucide-react'
import { fLarga, fMedia, fCorta, hora, hoy } from '../lib/fechas'
import { TIPOS_DIA, ANIMO, ESPECIALIDADES } from '../lib/catalogos'
import { Badge, Card, Modal, Titulo } from '../ui/ui'
import { Calendario, DetalleSesion, Macros } from '../pro/PlanDetalle'

export default function MiPlan({ d }) {
  const [sel, setSel] = useState(null)
  const p = d.plan
  const pro = d.pros.find((x) => x.dni_profesional === p.dni_profesional)
  const f = sel?.fecha
  return (
    <>
      <Titulo sub={<><Flag size={15} style={{ verticalAlign: -2 }} /> {p.nombre_carrera} · {fMedia(p.fecha_carrera)} · {fCorta(p.fecha_inicio)} → {fCorta(p.fecha_fin)}</>}>{p.objetivo}</Titulo>
      {p.descripcion_objetivo && <p style={{ marginTop: -8 }}>{p.descripcion_objetivo}</p>}
      <p className="mute small">Plan de {pro?.nombre} ({ESPECIALIDADES[pro?.especialidad]}){pro?.email ? ` · ${pro.email}` : ''}{pro?.telefono ? ` · ${pro.telefono}` : ''}</p>
      <Card><Calendario d={d} onDia={setSel} /></Card>
      {sel && (
        <Modal titulo={fLarga(f)} onClose={() => setSel(null)} ancho={640}>
          <div className="stack">
            <div><Badge c={TIPOS_DIA[sel.tipo_dia].c}>{TIPOS_DIA[sel.tipo_dia].t}</Badge>{sel.observaciones && <p style={{ margin: '8px 0 0' }}>{sel.observaciones}</p>}</div>
            <div>
              <h3>Entrenamiento</h3>
              {!(d.ses[f] || []).length ? <p className="mute">Sin sesiones.</p> : d.ses[f].map((s) => (
                <div key={s.clave_sesion} style={{ marginTop: 8 }}>
                  <div className="row">{s.tipo === 'fuerza' ? <Dumbbell size={18} /> : <Footprints size={18} />}<b>{s.tipo === 'fuerza' ? 'Fuerza' : 'Resistencia'}</b>{s.hora_inicio && <span className="mute small">{hora(s.hora_inicio)}</span>}{s.completada && <Badge c="var(--descarga)">Hecha</Badge>}</div>
                  <DetalleSesion s={s} />
                </div>
              ))}
            </div>
            <div>
              <h3>Pauta nutricional</h3>
              {d.pau[f] ? <><p style={{ margin: '6px 0' }}><b>{d.pau[f].kcal} kcal</b></p><Macros p={d.pau[f]} />{d.pau[f].suplementacion && <p className="small"><Pill size={14} style={{ verticalAlign: -2 }} /> {d.pau[f].suplementacion}</p>}{d.pau[f].observaciones && <p className="small mute">{d.pau[f].observaciones}</p>}</> : <p className="mute">Sin pauta.</p>}
            </div>
            {f <= hoy() && <div>
              <h3>Tu check-in</h3>
              {d.chk[f] ? <p className="small">Sueño {d.chk[f].horas_sueno} h · Dolor {d.chk[f].dolor_muscular}/10 · Ánimo {ANIMO[d.chk[f].estado_animo].toLowerCase()}{d.chk[f].fc_reposo ? ` · ${d.chk[f].fc_reposo} ppm` : ''}</p> : <p className="mute">No hiciste check-in.</p>}
            </div>}
          </div>
        </Modal>
      )}
    </>
  )
}
