import { useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, Trash2, Utensils } from 'lucide-react'
import { sb, q } from '../lib/supabase'
import { hoy, sumarDias, fLarga, hora, ahoraHora } from '../lib/fechas'
import { Barra, Btn, Card, Empty, Field, Titulo, useAccion } from '../ui/ui'
import { Macros } from '../pro/PlanDetalle'

export default function Comidas({ d, yo, recargar }) {
  const h = hoy()
  const enPlan = (f) => d.dias.some((x) => x.fecha === f)
  const [f, setF] = useState(enPlan(h) ? h : (d.dias.filter((x) => x.fecha <= h).at(-1)?.fecha || d.dias[0]?.fecha))
  const [v, setV] = useState({ hora: ahoraHora(), kcal: '', descripcion: '' })
  const [run, ocupado] = useAccion()
  const reg = d.reg[f] || [], pau = d.pau[f]
  const total = reg.reduce((s, r) => s + r.kcal, 0)
  const puedeAtras = enPlan(sumarDias(f, -1)), puedeAdelante = enPlan(sumarDias(f, 1)) && sumarDias(f, 1) <= h

  const añadir = async (e) => {
    e.preventDefault()
    const ok = await run(() => q(sb.from('registro_nutricional').insert({ dni_atleta: yo.dni_atleta, clave_plan: d.plan.clave_plan, fecha_registro: f, hora_registro: v.hora, kcal: Number(v.kcal), descripcion: v.descripcion.trim() || null })), 'Comida registrada')
    if (ok) { setV({ hora: ahoraHora(), kcal: '', descripcion: '' }); recargar() }
  }
  const borrar = async (r) => { if (await run(() => q(sb.from('registro_nutricional').delete().eq('dni_atleta', r.dni_atleta).eq('fecha_registro', r.fecha_registro).eq('hora_registro', r.hora_registro)), 'Comida eliminada')) recargar() }

  if (!f) return <><Titulo>Comidas</Titulo><Card><p>Tu plan aún no tiene días.</p></Card></>
  return (
    <div style={{ maxWidth: 680 }}>
      <Titulo>Comidas</Titulo>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
        <button className="icon" disabled={!puedeAtras} onClick={() => setF(sumarDias(f, -1))} aria-label="Día anterior"><ChevronLeft /></button>
        <b>{f === h ? 'Hoy · ' : ''}{fLarga(f)}</b>
        <button className="icon" disabled={!puedeAdelante} onClick={() => setF(sumarDias(f, 1))} aria-label="Día siguiente"><ChevronRight /></button>
      </div>
      <div className="stack">
        <Card>
          <div><b style={{ font: "700 34px 'Barlow Condensed'" }}>{total}</b> <span className="mute">{pau ? `/ ${pau.kcal} kcal de tu pauta` : 'kcal (sin pauta este día)'}</span></div>
          {pau && <><div style={{ margin: '8px 0 12px' }}><Barra valor={total} objetivo={pau.kcal} /></div><Macros p={pau} /></>}
        </Card>
        {f <= h && (
          <Card>
            <h3>Añadir comida</h3>
            <form className="form" onSubmit={añadir}>
              <Field label="Qué has comido" full><input value={v.descripcion} onChange={(e) => setV({ ...v, descripcion: e.target.value })} placeholder="Desayuno: avena con plátano" /></Field>
              <Field label="Kcal" req><input type="number" inputMode="numeric" required min={0} max={10000} value={v.kcal} onChange={(e) => setV({ ...v, kcal: e.target.value })} /></Field>
              <Field label="Hora" req><input type="time" required value={v.hora} onChange={(e) => setV({ ...v, hora: e.target.value })} /></Field>
              <div className="acciones" style={{ marginTop: 4 }}><Btn icon={Plus} disabled={ocupado}>Añadir</Btn></div>
            </form>
          </Card>
        )}
        <Card>
          <h3>Registradas</h3>
          {!reg.length ? <Empty icon={Utensils} titulo="Nada registrado este día" /> : (
            <ul className="lista">{reg.map((r) => (
              <li key={r.hora_registro}><b style={{ width: 52 }}>{hora(r.hora_registro)}</b><span className="grow">{r.descripcion || 'Comida'}</span><b>{r.kcal} kcal</b>
                <button className="icon" aria-label="Eliminar comida" onClick={() => borrar(r)}><Trash2 size={17} /></button></li>
            ))}</ul>
          )}
        </Card>
      </div>
    </div>
  )
}
