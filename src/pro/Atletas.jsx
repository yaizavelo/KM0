import { useState } from 'react'
import { Plus, Search, Users, BellRing, Link2, Link2Off } from 'lucide-react'
import { sb, q } from '../lib/supabase'
import { ir } from '../lib/ruta'
import { hoy, sumarDias, fCorta, edad } from '../lib/fechas'
import { Btn, Card, Empty, Estado, Titulo, useCarga } from '../ui/ui'
import { FormAtleta } from './formularios'

export const iniciales = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase()

// Semáforo del último check-in: verde bien, ámbar regular, rojo mal, gris sin datos recientes
export function semaforo(ch) {
  if (!ch || ch.fecha_checkin < sumarDias(hoy(), -3)) return { c: 'var(--pordef)', t: 'Sin check-in reciente' }
  const malo = ch.horas_sueno < 6 || ch.dolor_muscular >= 7 || ch.estado_animo <= 2
  const regular = ch.horas_sueno < 7 || ch.dolor_muscular >= 5 || ch.estado_animo === 3
  return malo ? { c: 'var(--rojo)', t: 'Necesita atención' } : regular ? { c: 'var(--amarillo)', t: 'Regular' } : { c: 'var(--descarga)', t: 'Bien' }
}

export default function Atletas({ yo }) {
  const [busca, setBusca] = useState('')
  const [nuevo, setNuevo] = useState(false)
  const c = useCarga(async () => {
    const [atletas, pros, checkins, alertas] = await Promise.all([
      q(sb.from('atleta').select('*').order('nombre')),
      q(sb.from('profesional').select('dni_profesional,nombre,especialidad').order('nombre')),
      q(sb.from('checkin').select('dni_atleta,fecha_checkin,horas_sueno,dolor_muscular,estado_animo').gte('fecha_checkin', sumarDias(hoy(), -3)).order('fecha_checkin', { ascending: false })),
      q(sb.from('alerta').select('dni_atleta').eq('estado', 'pendiente')),
    ])
    return { atletas, pros, checkins, alertas }
  }, [])
  const d = c.data
  const filtrados = d?.atletas.filter((a) => (a.nombre + a.dni_atleta + (a.deporte || '')).toLowerCase().includes(busca.toLowerCase())) || []

  return (
    <>
      <Titulo sub="Toca un atleta para ver su plan, check-ins, nutrición y cribados." accion={<Btn icon={Plus} onClick={() => setNuevo(true)}>Nuevo atleta</Btn>}>Atletas</Titulo>
      <Estado c={c}>
        {d && (
          <>
            {d.atletas.length > 4 && <div style={{ position: 'relative', marginBottom: 16, maxWidth: 420 }}>
              <Search size={18} style={{ position: 'absolute', left: 12, top: 14, color: 'var(--mute)' }} aria-hidden />
              <input aria-label="Buscar atleta" placeholder="Buscar por nombre, DNI o deporte" value={busca} onChange={(e) => setBusca(e.target.value)} style={{ paddingLeft: 40 }} />
            </div>}
            {!d.atletas.length ? (
              <Card><Empty icon={Users} titulo="Aún no hay atletas">Da de alta al primero con su email: así podrá crear su cuenta y ver su plan.<div style={{ marginTop: 12 }}><Btn icon={Plus} onClick={() => setNuevo(true)}>Nuevo atleta</Btn></div></Empty></Card>
            ) : (
              <div className="grid gauto">
                {filtrados.map((a) => {
                  const ch = d.checkins.find((x) => x.dni_atleta === a.dni_atleta)
                  const s = semaforo(ch)
                  const al = d.alertas.filter((x) => x.dni_atleta === a.dni_atleta).length
                  const sup = d.pros.find((p) => p.dni_profesional === a.dni_profesional)
                  return (
                    <button key={a.dni_atleta} className="card atl" onClick={() => ir(`atleta/${encodeURIComponent(a.dni_atleta)}`)}>
                      <span className="avatar">{iniciales(a.nombre)}</span>
                      <span style={{ flex: 1 }}>
                        <b style={{ display: 'block' }}>{a.nombre}</b>
                        <small className="mute">{[a.deporte, edad(a.fecha_nacimiento) && `${edad(a.fecha_nacimiento)} años`].filter(Boolean).join(' · ') || a.dni_atleta}</small><br />
                        <small className="mute">Supervisa: {sup?.nombre || '—'}</small>
                        <span className="row small" style={{ gap: 10, marginTop: 6 }}>
                          <span className="row" style={{ gap: 5 }}><i className="semaforo" style={{ background: s.c }} />{ch ? `${s.t} · ${fCorta(ch.fecha_checkin)}` : s.t}</span>
                          {al > 0 && <span className="row" style={{ gap: 4, color: 'var(--rojo)', fontWeight: 600 }}><BellRing size={14} />{al}</span>}
                          <span title={a.user_id ? 'Tiene cuenta en KM0' : 'Aún no ha creado su cuenta'} style={{ color: a.user_id ? 'var(--descarga)' : 'var(--pordef)' }}>{a.user_id ? <Link2 size={15} /> : <Link2Off size={15} />}</span>
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
            {nuevo && <FormAtleta yo={yo} profesionales={d.pros} onCerrar={() => setNuevo(false)} onGuardado={(dni) => { setNuevo(false); ir(`atleta/${encodeURIComponent(dni)}`) }} />}
          </>
        )}
      </Estado>
    </>
  )
}
