import { useState } from 'react'
import { ChevronLeft, ChevronRight, Flag, MapPin, Users, Plus, CalendarDays } from 'lucide-react'
import { ir } from '../lib/ruta'
import { hoy, iso, fLarga, diasEntre } from '../lib/fechas'
import { TIPOS_CARRERA } from '../lib/catalogos'
import { Badge, Btn, Modal } from '../ui/ui'
import { FormCarrera } from './formularios'

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const CORTO = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

// Calendario anual de carreras que se recorre mes a mes
export default function CalendarioCarreras({ carreras, planes, atletas, onCambio }) {
  const h = hoy()
  const [y0, m0] = h.split('-').map(Number)
  const [anio, setAnio] = useState(y0)
  const [mes, setMes] = useState(m0 - 1)
  const [sel, setSel] = useState(null)
  const [nueva, setNueva] = useState(null)

  const mover = (n) => { let m = mes + n, a = anio; if (m < 0) { m = 11; a-- } if (m > 11) { m = 0; a++ } setMes(m); setAnio(a) }
  const irHoy = () => { setAnio(y0); setMes(m0 - 1) }
  const clave = (a, m) => `${a}-${String(m + 1).padStart(2, '0')}`
  const delMes = carreras.filter((r) => r.fecha_carrera.startsWith(clave(anio, mes))).sort((a, b) => a.fecha_carrera.localeCompare(b.fecha_carrera))
  const porDia = delMes.reduce((m, r) => ((m[r.fecha_carrera] ||= []).push(r), m), {})
  const cuentaMes = (m) => carreras.filter((r) => r.fecha_carrera.startsWith(clave(anio, m))).length
  const delAnio = carreras.filter((r) => r.fecha_carrera.startsWith(`${anio}-`)).length

  const quienes = (r) => planes.filter((p) => p.nombre_carrera === r.nombre_carrera && p.fecha_carrera === r.fecha_carrera)
    .map((p) => atletas.find((a) => a.dni_atleta === p.dni_atleta)).filter(Boolean)

  // Celdas: huecos hasta el lunes y luego los días del mes
  const primero = new Date(anio, mes, 1)
  const hueco = (primero.getDay() + 6) % 7
  const dias = new Date(anio, mes + 1, 0).getDate()
  const celdas = [...Array(hueco).fill(null), ...Array.from({ length: dias }, (_, i) => iso(new Date(anio, mes, i + 1)))]
  while (celdas.length % 7) celdas.push(null)

  const cuando = (f) => { const n = diasEntre(h, f); return n === 0 ? '¡Hoy!' : n > 0 ? `en ${n} ${n === 1 ? 'día' : 'días'}` : `hace ${-n} ${n === -1 ? 'día' : 'días'}` }

  return (
    <div className="cc">
      <div className="cc-cab">
        <button className="icon" onClick={() => mover(-1)} aria-label="Mes anterior"><ChevronLeft /></button>
        <h3 aria-live="polite">{MESES[mes]} <span className="mute">{anio}</span></h3>
        <button className="icon" onClick={() => mover(1)} aria-label="Mes siguiente"><ChevronRight /></button>
        <div className="row" style={{ marginLeft: 'auto', gap: 6 }}>
          {(anio !== y0 || mes !== m0 - 1) && <Btn v="sec" className="mini" icon={CalendarDays} onClick={irHoy}>Hoy</Btn>}
          <Btn className="mini" icon={Plus} onClick={() => setNueva({ fecha_carrera: iso(new Date(anio, mes, 1)) })}>Nueva carrera</Btn>
        </div>
      </div>

      <div className="cc-meses" role="tablist" aria-label={`Meses de ${anio}`}>
        <button className="icon" onClick={() => setAnio(anio - 1)} aria-label="Año anterior"><ChevronLeft size={16} /></button>
        {CORTO.map((t, i) => {
          const n = cuentaMes(i)
          return (
            <button key={t} role="tab" aria-selected={i === mes} className={`cc-mes ${i === mes ? 'on' : ''} ${anio === y0 && i === m0 - 1 ? 'actual' : ''}`} onClick={() => setMes(i)}>
              {t}{n > 0 && <i className="cc-n">{n}</i>}
            </button>
          )
        })}
        <button className="icon" onClick={() => setAnio(anio + 1)} aria-label="Año siguiente"><ChevronRight size={16} /></button>
      </div>
      <p className="small mute" style={{ margin: '0 0 10px' }}>{delAnio ? `${delAnio} ${delAnio === 1 ? 'carrera' : 'carreras'} en ${anio}` : `Ninguna carrera en ${anio}`}</p>

      <div className="cc-grid">
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((x) => <div key={x} className="dow">{x}</div>)}
        {celdas.map((f, i) => f ? (
          <div key={f} className={`cc-dia ${f === h ? 'hoy' : ''} ${f < h ? 'pasado' : ''} ${porDia[f] ? 'con' : ''}`}
            onClick={() => (porDia[f] ? setSel(porDia[f][0]) : setNueva({ fecha_carrera: f }))}
            title={porDia[f] ? porDia[f].map((r) => r.nombre_carrera).join(', ') : 'Añadir carrera este día'}>
            <span className="n">{Number(f.slice(8))}</span>
            {(porDia[f] || []).map((r) => (
              <button key={r.nombre_carrera} className="cc-ev" onClick={(e) => { e.stopPropagation(); setSel(r) }}>
                <Flag size={12} aria-hidden /><span>{r.nombre_carrera}</span>
              </button>
            ))}
          </div>
        ) : <div key={'v' + i} className="cc-dia vacio" aria-hidden />)}
      </div>

      <div className="cc-lista">
        <b>{delMes.length ? `Carreras de ${MESES[mes].toLowerCase()}` : `Sin carreras en ${MESES[mes].toLowerCase()}`}</b>
        {delMes.length === 0 && <p className="small mute" style={{ margin: '4px 0 0' }}>Toca un día del calendario para añadir una.</p>}
        <ul className="lista">
          {delMes.map((r) => {
            const at = quienes(r)
            return (
              <li key={r.nombre_carrera + r.fecha_carrera} style={{ cursor: 'pointer' }} onClick={() => setSel(r)}>
                <span className="cc-fecha"><b>{Number(r.fecha_carrera.slice(8))}</b>{CORTO[mes]}</span>
                <div className="grow">
                  <div className="row" style={{ gap: 8 }}><b>{r.nombre_carrera}</b>{r.tipo_carrera && <Badge c="var(--competi)">{TIPOS_CARRERA[r.tipo_carrera]}</Badge>}</div>
                  <small className="mute">{[r.distancia_km && `${r.distancia_km} km`, r.lugar, at.length ? `${at.length} ${at.length === 1 ? 'atleta' : 'atletas'}` : 'sin atletas'].filter(Boolean).join(' · ')}</small>
                </div>
                <b className="small" style={{ whiteSpace: 'nowrap', color: r.fecha_carrera >= h ? 'var(--verde)' : 'var(--mute)' }}>{cuando(r.fecha_carrera)}</b>
              </li>
            )
          })}
        </ul>
      </div>

      {sel && (() => {
        const at = quienes(sel)
        return (
          <Modal titulo={sel.nombre_carrera} onClose={() => setSel(null)} ancho={480}>
            <div className="stack">
              <div className="row" style={{ gap: 8 }}>
                <Badge c="var(--competi)">{cuando(sel.fecha_carrera)}</Badge>
                {sel.tipo_carrera && <Badge c="var(--verde)">{TIPOS_CARRERA[sel.tipo_carrera]}</Badge>}
              </div>
              <table className="tabla"><tbody>
                <tr><td className="mute">Fecha</td><td>{fLarga(sel.fecha_carrera)}</td></tr>
                <tr><td className="mute">Distancia</td><td>{sel.distancia_km ? `${sel.distancia_km} km` : '—'}</td></tr>
                <tr><td className="mute"><MapPin size={14} style={{ verticalAlign: -2 }} /> Lugar</td><td>{sel.lugar || '—'}</td></tr>
              </tbody></table>
              <div>
                <b><Users size={16} style={{ verticalAlign: -3 }} /> Atletas que la preparan</b>
                {!at.length ? <p className="mute small" style={{ margin: '6px 0 0' }}>Ningún plan apunta a esta carrera todavía.</p> : (
                  <ul className="lista">{at.map((a) => (
                    <li key={a.dni_atleta} style={{ cursor: 'pointer' }} onClick={() => ir(`atleta/${encodeURIComponent(a.dni_atleta)}`)}>
                      <span className="grow">{a.nombre}</span><ChevronRight size={16} color="var(--mute)" />
                    </li>
                  ))}</ul>
                )}
              </div>
              <div className="acciones" style={{ marginTop: 0 }}>
                <Btn v="sec" onClick={() => ir('carreras')}>Gestionar carreras</Btn>
                <Btn onClick={() => setSel(null)}>Cerrar</Btn>
              </div>
            </div>
          </Modal>
        )
      })()}

      {nueva && <FormCarrera inicial={null} fechaInicial={nueva.fecha_carrera} onCerrar={() => setNueva(null)} onGuardado={(c) => { setNueva(null); const [a, m] = c.fecha_carrera.split('-').map(Number); setAnio(a); setMes(m - 1); onCambio() }} />}
    </div>
  )
}
