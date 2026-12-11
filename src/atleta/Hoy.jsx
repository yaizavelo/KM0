import { ClipboardCheck, Dumbbell, Footprints, CheckCircle2, Circle, Utensils, ChevronRight, LifeBuoy, Pill, Droplets } from 'lucide-react'
import { sb } from '../lib/supabase'
import { ir } from '../lib/ruta'
import { hoy, fLarga, diasEntre, hora } from '../lib/fechas'
import { TIPOS_DIA, ANIMO, TIPOS_APOYO } from '../lib/catalogos'
import { Badge, Barra, Btn, Card, useAccion } from '../ui/ui'
import { DetalleSesion, Macros } from '../pro/PlanDetalle'
import { TarjetaMensaje } from '../ui/Motivacion'
import { AvisoEncuestas } from './Encuesta'

export default function Hoy({ d, yo, recargar, firma }) {
  const h = hoy()
  const [run, ocupado] = useAccion()
  const dia = d.dias.find((x) => x.fecha === h)
  const ses = d.ses[h] || [], pau = d.pau[h], reg = d.reg[h] || [], chk = d.chk[h]
  const consumido = reg.reduce((s, r) => s + r.kcal, 0)
  const faltan = diasEntre(h, d.plan.fecha_carrera)
  const apoyos = d.activas.filter((v) => d.alertas.some((a) => a.clave_alerta === v.clave_alerta)).map((v) => v.apoyo)
  const marcar = async (s) => { if (await run(async () => { const { error } = await sb.rpc('marcar_sesion', { p_clave_sesion: s.clave_sesion, p_completada: !s.completada }); if (error) throw error }, s.completada ? 'Sesión desmarcada' : '¡Sesión hecha!')) recargar() }

  return (
    <div className="stack">
      <div className="hero">
        <div className="km"><b>{faltan >= 0 ? faltan : '✓'}</b>{faltan > 0 ? 'días' : faltan === 0 ? 'HOY' : 'hecha'}</div>
        <p style={{ margin: 0 }}>{fLarga(h)}</p>
        <h1 style={{ margin: '6px 0 0', paddingRight: 80 }}>Hola, {yo.nombre.split(' ')[0]}</h1>
        <p>{d.plan.objetivo} · {d.plan.nombre_carrera}</p>
        {dia && <div style={{ marginTop: 12 }}><Badge c={TIPOS_DIA[dia.tipo_dia].c}>Hoy: {TIPOS_DIA[dia.tipo_dia].t}</Badge></div>}
        {dia?.observaciones && <p style={{ marginTop: 8 }}>{dia.observaciones}</p>}
      </div>

      <TarjetaMensaje m={d.mensaje} firma={firma} />
      <AvisoEncuestas pendientes={d.pendientes} />

      {!dia ? (
        <Card><p style={{ margin: 0 }}>Hoy no forma parte de tu plan ({d.plan.fecha_inicio > h ? 'empieza más adelante' : 'ya terminó'}). Puedes verlo entero en <b>Mi plan</b>.</p></Card>
      ) : (
        <>
          {chk ? (
            <Card className="row" style={{ cursor: 'pointer' }} onClick={() => ir('checkin')}>
              <CheckCircle2 color="var(--descarga)" size={28} />
              <div style={{ flex: 1 }}><b>Check-in hecho</b><br /><small className="mute">Sueño {chk.horas_sueno} h · Dolor {chk.dolor_muscular}/10 · Ánimo {ANIMO[chk.estado_animo].toLowerCase()}</small></div>
              <ChevronRight color="var(--mute)" />
            </Card>
          ) : (
            <button className="cta" onClick={() => ir('checkin')}>
              <ClipboardCheck size={32} />
              <div style={{ flex: 1 }}><b style={{ fontSize: 18 }}>Haz tu check-in de hoy</b><br /><span className="mute">1 minuto: sueño, dolor, ánimo y pulso. Así tu equipo sabe cómo estás.</span></div>
              <ChevronRight />
            </button>
          )}

          <Card>
            <h3>Entrenamiento de hoy</h3>
            {!ses.length ? <p className="mute" style={{ margin: 0 }}>{dia.tipo_dia === 'descanso' ? 'Día de descanso. ¡A recuperar!' : 'No hay sesiones para hoy.'}</p> : ses.map((s) => (
              <div key={s.clave_sesion} style={{ marginBottom: 16 }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <div className="row">{s.tipo === 'fuerza' ? <Dumbbell size={20} /> : <Footprints size={20} />}<b>{s.tipo === 'fuerza' ? 'Fuerza' : 'Resistencia'}</b>{s.hora_inicio && <span className="mute small">{hora(s.hora_inicio)}{s.hora_fin ? `–${hora(s.hora_fin)}` : ''}</span>}</div>
                  <Btn v={s.completada ? 'sec' : 'pri'} className="mini" disabled={ocupado} icon={s.completada ? CheckCircle2 : Circle} onClick={() => marcar(s)}>{s.completada ? 'Hecha' : 'Marcar como hecha'}</Btn>
                </div>
                <DetalleSesion s={s} />
              </div>
            ))}
          </Card>

          <Card>
            <header><h3>Nutrición de hoy</h3><Btn className="mini" icon={Utensils} onClick={() => ir('comidas')}>Registrar comida</Btn></header>
            {pau ? <>
              <div><b style={{ font: "700 30px 'Barlow Condensed'" }}>{consumido}</b> <span className="mute">/ {pau.kcal} kcal</span></div>
              <div style={{ margin: '8px 0 12px' }}><Barra valor={consumido} objetivo={pau.kcal} /></div>
              <Macros p={pau} />
              {pau.suplementacion && <p className="small" style={{ margin: '10px 0 0' }}><Pill size={14} style={{ verticalAlign: -2 }} /> {pau.suplementacion}</p>}
              {pau.hidratacion_l && <p className="small" style={{ margin: '4px 0 0' }}><Droplets size={14} style={{ verticalAlign: -2 }} /> Bebe {pau.hidratacion_l} L de agua</p>}
              {pau.observaciones && <p className="small mute" style={{ margin: '6px 0 0' }}>{pau.observaciones}</p>}
            </> : <p className="mute" style={{ margin: 0 }}>Hoy no tienes pauta. Puedes registrar igualmente lo que comas ({consumido} kcal hasta ahora).</p>}
          </Card>
        </>
      )}

      {apoyos.length > 0 && (
        <Card>
          <h3>Tu equipo te acompaña</h3>
          <ul className="lista">{apoyos.slice(0, 3).map((p) => <li key={p.clave_apoyo}><LifeBuoy color="var(--azul)" /><div className="grow"><b>Apoyo {TIPOS_APOYO[p.tipo_apoyo].toLowerCase()}</b><br /><span className="small">{p.descripcion}</span><br /><small className="mute">{d.pros.find((x) => x.dni_profesional === p.dni_profesional)?.nombre}</small></div></li>)}</ul>
        </Card>
      )}
    </div>
  )
}
