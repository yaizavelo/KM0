import { useState } from 'react'
import { Plus, Trash2, Save, Dumbbell, Footprints } from 'lucide-react'
import { sb, q } from '../lib/supabase'
import { ESPECIALIDADES, SEXOS, TIPOS_CARRERA, TIPOS_DIA, MODALIDADES, TIPOS_APOYO } from '../lib/catalogos'
import { hoy, sumarDias, fMedia, diasEntre } from '../lib/fechas'
import { Btn, Field, Modal, Select, useAccion, useForm, limpiar } from '../ui/ui'

const Acciones = ({ onCerrar, ocupado, txt = 'Guardar' }) => (
  <div className="acciones"><Btn type="button" v="sec" onClick={onCerrar}>Cancelar</Btn><Btn disabled={ocupado} icon={Save}>{ocupado ? 'Guardando…' : txt}</Btn></div>
)
const opcionesPro = (pros, filtro) => Object.fromEntries(pros.filter((p) => !filtro || p.especialidad === filtro).map((p) => [p.dni_profesional, `${p.nombre} · ${ESPECIALIDADES[p.especialidad]}`]))

// ───── ATLETA ─────
export function FormAtleta({ inicial, profesionales, yo, onGuardado, onCerrar }) {
  const editando = !!inicial
  const [v, set] = useForm({
    dni_atleta: '', nombre: '', email: '', telefono: '', fecha_nacimiento: '', sexo: '', altura_cm: '', peso_kg: '', deporte: '',
    dni_profesional: profesionales.some((p) => p.dni_profesional === yo.dni_profesional && p.especialidad === 'entrenador') ? yo.dni_profesional : (profesionales.find((p) => p.especialidad === 'entrenador') || profesionales[0])?.dni_profesional || '',
    ...Object.fromEntries(Object.entries(inicial || {}).map(([k, x]) => [k, x ?? ''])),
  })
  const [run, ocupado] = useAccion()
  const enviar = async (e) => {
    e.preventDefault()
    const { user_id, creado_en, ...resto } = v
    const datos = limpiar(resto, ['altura_cm', 'peso_kg'])
    datos.dni_atleta = datos.dni_atleta.toUpperCase()
    const ok = await run(() => editando
      ? q(sb.from('atleta').update(datos).eq('dni_atleta', inicial.dni_atleta))
      : q(sb.from('atleta').insert(datos)), editando ? 'Atleta actualizado' : 'Atleta dado de alta')
    if (ok) onGuardado(datos.dni_atleta)
  }
  return (
    <Modal titulo={editando ? 'Editar atleta' : 'Nuevo atleta'} onClose={onCerrar} ancho={720}>
      <form className="form" onSubmit={enviar}>
        <Field label="DNI" req><input required minLength={5} maxLength={20} readOnly={editando} value={v.dni_atleta} onChange={set('dni_atleta')} /></Field>
        <Field label="Nombre completo" req><input required value={v.nombre} onChange={set('nombre')} /></Field>
        <Field label="Email" hint="Con este email el atleta crea su cuenta y ve su plan"><input type="email" value={v.email} onChange={set('email')} /></Field>
        <Field label="Teléfono"><input type="tel" value={v.telefono} onChange={set('telefono')} /></Field>
        <Field label="Fecha de nacimiento"><input type="date" max={hoy()} value={v.fecha_nacimiento} onChange={set('fecha_nacimiento')} /></Field>
        <Field label="Sexo"><Select vacio="—" opciones={SEXOS} value={v.sexo} onChange={set('sexo')} /></Field>
        <Field label="Altura (cm)"><input type="number" inputMode="decimal" min={50} max={260} step="0.1" value={v.altura_cm} onChange={set('altura_cm')} /></Field>
        <Field label="Peso (kg)"><input type="number" inputMode="decimal" min={20} max={300} step="0.1" value={v.peso_kg} onChange={set('peso_kg')} /></Field>
        <Field label="Deporte"><input list="deportes" value={v.deporte} onChange={set('deporte')} /><datalist id="deportes"><option>Running</option><option>Trail running</option><option>Triatlón</option><option>Ciclismo</option><option>Atletismo</option></datalist></Field>
        <Field label="Le supervisa" req hint="Profesional responsable (supervisa)"><Select required opciones={opcionesPro(profesionales)} value={v.dni_profesional} onChange={set('dni_profesional')} /></Field>
        <Acciones onCerrar={onCerrar} ocupado={ocupado} txt={editando ? 'Guardar cambios' : 'Dar de alta'} />
      </form>
    </Modal>
  )
}

// ───── PROFESIONAL ─────
export function FormProfesional({ inicial, onGuardado, onCerrar }) {
  const editando = !!inicial
  const [v, set] = useForm({ dni_profesional: '', nombre: '', especialidad: 'entrenador', email: '', telefono: '', ...Object.fromEntries(Object.entries(inicial || {}).map(([k, x]) => [k, x ?? ''])) })
  const [run, ocupado] = useAccion()
  const enviar = async (e) => {
    e.preventDefault()
    const { user_id, creado_en, ...resto } = v
    const datos = limpiar(resto); datos.dni_profesional = datos.dni_profesional.toUpperCase()
    const ok = await run(() => editando
      ? q(sb.from('profesional').update(datos).eq('dni_profesional', inicial.dni_profesional))
      : q(sb.from('profesional').insert(datos)), editando ? 'Profesional actualizado' : 'Profesional dado de alta')
    if (ok) onGuardado()
  }
  return (
    <Modal titulo={editando ? 'Editar profesional' : 'Nuevo profesional'} onClose={onCerrar}>
      <form className="form" onSubmit={enviar}>
        <Field label="DNI" req><input required minLength={5} maxLength={20} readOnly={editando} value={v.dni_profesional} onChange={set('dni_profesional')} /></Field>
        <Field label="Nombre completo" req><input required value={v.nombre} onChange={set('nombre')} /></Field>
        <Field label="Especialidad" req><Select opciones={ESPECIALIDADES} value={v.especialidad} onChange={set('especialidad')} /></Field>
        <Field label="Teléfono"><input type="tel" value={v.telefono} onChange={set('telefono')} /></Field>
        <Field label="Email" req full hint="Con este email creará su cuenta para entrar en KM0"><input type="email" required value={v.email} onChange={set('email')} /></Field>
        <Acciones onCerrar={onCerrar} ocupado={ocupado} txt={editando ? 'Guardar cambios' : 'Dar de alta'} />
      </form>
    </Modal>
  )
}

// ───── CARRERA ─────
export function FormCarrera({ inicial, fechaInicial, onGuardado, onCerrar }) {
  const editando = !!inicial
  const [v, set] = useForm({ nombre_carrera: '', fecha_carrera: fechaInicial || '', distancia_km: '', lugar: '', tipo_carrera: 'asfalto', ...Object.fromEntries(Object.entries(inicial || {}).map(([k, x]) => [k, x ?? ''])) })
  const [run, ocupado] = useAccion()
  const enviar = async (e) => {
    e.preventDefault()
    const datos = limpiar(v, ['distancia_km'])
    const ok = await run(() => editando
      ? q(sb.from('carrera').update(datos).eq('nombre_carrera', inicial.nombre_carrera).eq('fecha_carrera', inicial.fecha_carrera))
      : q(sb.from('carrera').insert(datos)), editando ? 'Carrera actualizada' : 'Carrera creada')
    if (ok) onGuardado(datos)
  }
  return (
    <Modal titulo={editando ? 'Editar carrera' : 'Nueva carrera'} onClose={onCerrar}>
      <form className="form" onSubmit={enviar}>
        <Field label="Nombre de la carrera" req full><input required value={v.nombre_carrera} onChange={set('nombre_carrera')} placeholder="Maratón de Valencia" /></Field>
        <Field label="Fecha" req><input type="date" required value={v.fecha_carrera} onChange={set('fecha_carrera')} /></Field>
        <Field label="Distancia (km)"><input type="number" inputMode="decimal" min="0.1" step="0.01" value={v.distancia_km} onChange={set('distancia_km')} /></Field>
        <Field label="Lugar"><input value={v.lugar} onChange={set('lugar')} /></Field>
        <Field label="Tipo de carrera"><Select opciones={TIPOS_CARRERA} value={v.tipo_carrera} onChange={set('tipo_carrera')} /></Field>
        <Acciones onCerrar={onCerrar} ocupado={ocupado} />
      </form>
    </Modal>
  )
}

// ───── PLAN DE PREPARACIÓN ─────
export function FormPlan({ dniAtleta, inicial, profesionales, carreras, yo, onGuardado, onCerrar }) {
  const editando = !!inicial
  const [lista, setLista] = useState(carreras)
  const [nuevaCarrera, setNuevaCarrera] = useState(false)
  const [v, set, setV] = useForm({
    dni_profesional: inicial?.dni_profesional || (yo.especialidad === 'entrenador' ? yo.dni_profesional : profesionales.find((p) => p.especialidad === 'entrenador')?.dni_profesional || yo.dni_profesional),
    fecha_inicio: inicial?.fecha_inicio || hoy(), fecha_fin: inicial?.fecha_fin || '',
    objetivo: inicial?.objetivo || '', descripcion_objetivo: inicial?.descripcion_objetivo || '',
    carrera: inicial ? `${inicial.nombre_carrera}|${inicial.fecha_carrera}` : '',
  })
  const [run, ocupado] = useAccion()
  const elegirCarrera = (e) => {
    const val = e.target.value; const fecha = val.split('|')[1]
    setV((p) => ({ ...p, carrera: val, fecha_fin: p.fecha_fin || fecha || '' }))
  }
  const acorta = editando && (v.fecha_inicio > inicial.fecha_inicio || v.fecha_fin < inicial.fecha_fin)
  const enviar = async (e) => {
    e.preventDefault()
    const [nombre_carrera, fecha_carrera] = v.carrera.split('|')
    const datos = limpiar({ dni_profesional: v.dni_profesional, fecha_inicio: v.fecha_inicio, fecha_fin: v.fecha_fin, objetivo: v.objetivo, descripcion_objetivo: v.descripcion_objetivo, nombre_carrera, fecha_carrera })
    const r = await run(async () => editando
      ? (await q(sb.from('plan_preparacion').update(datos).eq('clave_plan', inicial.clave_plan).select().single()))
      : (await q(sb.from('plan_preparacion').insert({ ...datos, dni_atleta: dniAtleta }).select().single())), editando ? 'Plan actualizado' : 'Plan creado con todos sus días')
    if (r) onGuardado(r.clave_plan)
  }
  const dias = v.fecha_inicio && v.fecha_fin && v.fecha_fin >= v.fecha_inicio ? diasEntre(v.fecha_inicio, v.fecha_fin) + 1 : null
  return (
    <Modal titulo={editando ? 'Editar plan' : 'Nuevo plan de preparación'} onClose={onCerrar} ancho={700}>
      <form className="form" onSubmit={enviar}>
        <Field label="Carrera que prepara" req full hint={lista.length ? undefined : 'Aún no hay carreras: crea una con el botón.'}>
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <select required value={v.carrera} onChange={elegirCarrera} style={{ flex: 1 }}>
              <option value="">Elige carrera…</option>
              {lista.map((c) => <option key={c.nombre_carrera + c.fecha_carrera} value={`${c.nombre_carrera}|${c.fecha_carrera}`}>{c.nombre_carrera} · {fMedia(c.fecha_carrera)}</option>)}
            </select>
            <Btn type="button" v="sec" icon={Plus} onClick={() => setNuevaCarrera(true)}>Nueva</Btn>
          </div>
        </Field>
        <Field label="Objetivo" req full><input required value={v.objetivo} onChange={set('objetivo')} placeholder="Bajar de 3 h 30 min" /></Field>
        <Field label="Descripción del objetivo" full><textarea value={v.descripcion_objetivo} onChange={set('descripcion_objetivo')} /></Field>
        <Field label="Fecha de inicio" req><input type="date" required value={v.fecha_inicio} onChange={set('fecha_inicio')} /></Field>
        <Field label="Fecha de fin" req hint={dias ? `${dias} días · se crean automáticamente` : undefined}><input type="date" required min={v.fecha_inicio} value={v.fecha_fin} onChange={set('fecha_fin')} /></Field>
        <Field label="Prescrito por" req full><Select required opciones={opcionesPro(profesionales)} value={v.dni_profesional} onChange={set('dni_profesional')} /></Field>
        {acorta && <p className="errbox full" style={{ gridColumn: '1/-1', margin: 0 }}>Al acortar las fechas se borrarán los días que queden fuera, con sus sesiones, pautas, comidas y check-ins.</p>}
        <Acciones onCerrar={onCerrar} ocupado={ocupado} txt={editando ? 'Guardar cambios' : 'Crear plan'} />
      </form>
      {nuevaCarrera && <FormCarrera onCerrar={() => setNuevaCarrera(false)} onGuardado={(c) => { setLista((l) => [...l, c].sort((a, b) => a.fecha_carrera.localeCompare(b.fecha_carrera))); setV((p) => ({ ...p, carrera: `${c.nombre_carrera}|${c.fecha_carrera}`, fecha_fin: p.fecha_fin || c.fecha_carrera })); setNuevaCarrera(false) }} />}
    </Modal>
  )
}

// ───── CRIBADO TCA / ENCUESTA ─────
export function FormCribado({ dniAtleta, inicial, profesionales, yo, onGuardado, onCerrar }) {
  const editando = !!inicial
  const [v, set] = useForm({
    fecha_realizacion: inicial?.fecha_realizacion || hoy(), nombre_cuestionario: inicial?.nombre_cuestionario || '', resultado: inicial?.resultado || '', observaciones: inicial?.observaciones || '',
    dni_profesional: inicial?.dni_profesional || (yo.especialidad === 'psicologo' ? yo.dni_profesional : profesionales.find((p) => p.especialidad === 'psicologo')?.dni_profesional || yo.dni_profesional),
  })
  const [run, ocupado] = useAccion()
  const enviar = async (e) => {
    e.preventDefault()
    const datos = limpiar(v)
    const ok = await run(() => editando
      ? q(sb.from('cribado').update(datos).eq('clave_cribado', inicial.clave_cribado))
      : q(sb.from('cribado').insert({ ...datos, dni_atleta: dniAtleta })), 'Cribado guardado')
    if (ok) onGuardado()
  }
  return (
    <Modal titulo={editando ? 'Editar cribado' : 'Nuevo cribado / encuesta'} onClose={onCerrar}>
      <form className="form" onSubmit={enviar}>
        <Field label="Cuestionario" req><input required list="cuest" value={v.nombre_cuestionario} onChange={set('nombre_cuestionario')} /><datalist id="cuest"><option>EAT-26</option><option>SCOFF</option><option>LEAF-Q</option><option>BEDA-Q</option><option>Encuesta de bienestar</option></datalist></Field>
        <Field label="Fecha de realización" req><input type="date" required max={hoy()} value={v.fecha_realizacion} onChange={set('fecha_realizacion')} /></Field>
        <Field label="Resultado" req full><input required value={v.resultado} onChange={set('resultado')} placeholder="Puntuación o conclusión" /></Field>
        <Field label="Observaciones" full><textarea value={v.observaciones} onChange={set('observaciones')} /></Field>
        <Field label="Revisado por" req full><Select required opciones={opcionesPro(profesionales)} value={v.dni_profesional} onChange={set('dni_profesional')} /></Field>
        <Acciones onCerrar={onCerrar} ocupado={ocupado} />
      </form>
    </Modal>
  )
}

// ───── DÍA DEL PLAN ─────
export function FormDia({ dia, onGuardado, onCerrar }) {
  const [v, set, setV] = useForm({ tipo_dia: dia.tipo_dia, observaciones: dia.observaciones || '' })
  const [run, ocupado] = useAccion()
  const enviar = async (e) => {
    e.preventDefault()
    const ok = await run(() => q(sb.from('dia_plan').update(limpiar(v)).eq('clave_plan', dia.clave_plan).eq('fecha', dia.fecha)), 'Día actualizado')
    if (ok) onGuardado()
  }
  return (
    <Modal titulo={`Día · ${fMedia(dia.fecha)}`} onClose={onCerrar} ancho={520}>
      <form onSubmit={enviar} className="stack">
        <Field label="Tipo de día" req>
          <div className="chips">{Object.entries(TIPOS_DIA).map(([k, x]) => <button type="button" key={k} className={`chip ${v.tipo_dia === k ? 'on' : ''}`} onClick={() => setV((p) => ({ ...p, tipo_dia: k }))}>{x.t}</button>)}</div>
        </Field>
        <Field label="Observaciones"><textarea value={v.observaciones} onChange={set('observaciones')} /></Field>
        <Acciones onCerrar={onCerrar} ocupado={ocupado} />
      </form>
    </Modal>
  )
}

// ───── SESIÓN (con ejercicios de fuerza o entrenamientos de resistencia) ─────
const filaFuerza = () => ({ nombre_ejercicio: '', series: 3, repeticiones: 10, carga_kg: '', descanso_min: '', rir: '' })
const filaRes = () => ({ modalidad: 'carrera', distancia_km: '', zonas_fc: '' })
export function FormSesion({ clavePlan, fecha, inicial, onGuardado, onCerrar }) {
  const editando = !!inicial
  const [tipo, setTipo] = useState(inicial?.tipo || 'fuerza')
  const [h, setH] = useState({ hora_inicio: inicial?.hora_inicio?.slice(0, 5) || '', hora_fin: inicial?.hora_fin?.slice(0, 5) || '' })
  const [fu, setFu] = useState(inicial?.ejercicio_fuerza?.length ? inicial.ejercicio_fuerza.map((x) => ({ ...x, carga_kg: x.carga_kg ?? '', descanso_min: x.descanso_min ?? '', rir: x.rir ?? '' })) : [filaFuerza()])
  const [re, setRe] = useState(inicial?.entrenamiento_resistencia?.length ? inicial.entrenamiento_resistencia.map((x) => ({ ...x, distancia_km: x.distancia_km ?? '', zonas_fc: x.zonas_fc ?? '' })) : [filaRes()])
  const [run, ocupado] = useAccion()
  const cambia = (lista, setLista, i, k) => (e) => setLista(lista.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))
  const enviar = async (e) => {
    e.preventDefault()
    const ok = await run(async () => {
      const cab = limpiar({ tipo, ...h })
      let clave = inicial?.clave_sesion
      if (editando) await q(sb.from('sesion').update(cab).eq('clave_sesion', clave))
      else clave = (await q(sb.from('sesion').insert({ ...cab, clave_plan: clavePlan, fecha }).select('clave_sesion').single())).clave_sesion
      // Se reemplazan los detalles por los del formulario
      await q(sb.from('ejercicio_fuerza').delete().eq('clave_sesion', clave))
      await q(sb.from('entrenamiento_resistencia').delete().eq('clave_sesion', clave))
      if (tipo === 'fuerza') await q(sb.from('ejercicio_fuerza').insert(fu.map(({ id_ejercicio, dni_atleta, clave_sesion, ...x }, i) => ({ ...limpiar(x, ['series', 'repeticiones', 'carga_kg', 'descanso_min', 'rir']), orden: i + 1, clave_sesion: clave }))))
      else await q(sb.from('entrenamiento_resistencia').insert(re.map(({ id_resistencia, dni_atleta, clave_sesion, ...x }) => ({ ...limpiar(x, ['distancia_km']), clave_sesion: clave }))))
    }, editando ? 'Sesión actualizada' : 'Sesión creada')
    if (ok) onGuardado()
  }
  return (
    <Modal titulo={`${editando ? 'Editar' : 'Nueva'} sesión · ${fMedia(fecha)}`} onClose={onCerrar} ancho={860}>
      <form onSubmit={enviar} className="stack">
        <div className="form">
          <Field label="Tipo de sesión" req full>
            <div className="chips">
              <button type="button" className={`chip ${tipo === 'fuerza' ? 'on' : ''}`} onClick={() => setTipo('fuerza')}><Dumbbell size={16} style={{ verticalAlign: -3 }} /> Fuerza</button>
              <button type="button" className={`chip ${tipo === 'resistencia' ? 'on' : ''}`} onClick={() => setTipo('resistencia')}><Footprints size={16} style={{ verticalAlign: -3 }} /> Resistencia</button>
            </div>
          </Field>
          <Field label="Hora de inicio"><input type="time" value={h.hora_inicio} onChange={(e) => setH({ ...h, hora_inicio: e.target.value })} /></Field>
          <Field label="Hora de finalización"><input type="time" min={h.hora_inicio || undefined} value={h.hora_fin} onChange={(e) => setH({ ...h, hora_fin: e.target.value })} /></Field>
        </div>
        {tipo === 'fuerza' ? (
          <div>
            <h3 style={{ marginBottom: 8 }}>Ejercicios de fuerza</h3>
            {fu.map((x, i) => (
              <div key={i} className="card" style={{ padding: 12, marginBottom: 10 }}>
                <div className="form" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))' }}>
                  <Field label="Ejercicio" req full><input required value={x.nombre_ejercicio} onChange={cambia(fu, setFu, i, 'nombre_ejercicio')} placeholder="Sentadilla" /></Field>
                  <Field label="Series" req><input type="number" required min={1} max={50} value={x.series} onChange={cambia(fu, setFu, i, 'series')} /></Field>
                  <Field label="Repeticiones" req><input type="number" required min={1} max={500} value={x.repeticiones} onChange={cambia(fu, setFu, i, 'repeticiones')} /></Field>
                  <Field label="Carga (kg)"><input type="number" min={0} step="0.5" value={x.carga_kg} onChange={cambia(fu, setFu, i, 'carga_kg')} /></Field>
                  <Field label="Descanso (min)"><input type="number" min={0} step="0.5" value={x.descanso_min} onChange={cambia(fu, setFu, i, 'descanso_min')} /></Field>
                  <Field label="RIR"><input type="number" min={0} max={10} value={x.rir} onChange={cambia(fu, setFu, i, 'rir')} /></Field>
                </div>
                {fu.length > 1 && <Btn type="button" v="ghost" className="mini" icon={Trash2} onClick={() => setFu(fu.filter((_, j) => j !== i))}>Quitar</Btn>}
              </div>
            ))}
            <Btn type="button" v="sec" icon={Plus} onClick={() => setFu([...fu, filaFuerza()])}>Añadir ejercicio</Btn>
          </div>
        ) : (
          <div>
            <h3 style={{ marginBottom: 8 }}>Entrenamiento de resistencia</h3>
            {re.map((x, i) => (
              <div key={i} className="card" style={{ padding: 12, marginBottom: 10 }}>
                <div className="form" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
                  <Field label="Modalidad" req><Select opciones={MODALIDADES} value={x.modalidad} onChange={cambia(re, setRe, i, 'modalidad')} /></Field>
                  <Field label="Distancia (km)"><input type="number" min="0.1" step="0.1" value={x.distancia_km} onChange={cambia(re, setRe, i, 'distancia_km')} /></Field>
                  <Field label="Zonas de frecuencia cardiaca"><input value={x.zonas_fc} onChange={cambia(re, setRe, i, 'zonas_fc')} placeholder="Z2 · 40 min, Z4 · 3×5 min" /></Field>
                </div>
                {re.length > 1 && <Btn type="button" v="ghost" className="mini" icon={Trash2} onClick={() => setRe(re.filter((_, j) => j !== i))}>Quitar</Btn>}
              </div>
            ))}
            <Btn type="button" v="sec" icon={Plus} onClick={() => setRe([...re, filaRes()])}>Añadir bloque</Btn>
          </div>
        )}
        <Acciones onCerrar={onCerrar} ocupado={ocupado} />
      </form>
    </Modal>
  )
}

// ───── PAUTA NUTRICIONAL DIARIA ─────
export function FormPauta({ clavePlan, fecha, finPlan, inicial, profesionales, yo, onGuardado, onCerrar }) {
  const [v, set] = useForm({
    dni_profesional: inicial?.dni_profesional || (yo.especialidad === 'nutricionista' ? yo.dni_profesional : profesionales.find((p) => p.especialidad === 'nutricionista')?.dni_profesional || yo.dni_profesional),
    kcal: inicial?.kcal ?? '', proteinas_g: inicial?.proteinas_g ?? '', carbohidratos_g: inicial?.carbohidratos_g ?? '', grasas_g: inicial?.grasas_g ?? '',
    hidratacion_l: inicial?.hidratacion_l ?? '', suplementacion: inicial?.suplementacion ?? '', observaciones: inicial?.observaciones ?? '',
  })
  const [copiar, setCopiar] = useState(0)
  const [run, ocupado] = useAccion()
  const maxCopia = Math.max(0, Math.min(30, diasEntre(fecha, finPlan)))
  const enviar = async (e) => {
    e.preventDefault()
    const base = limpiar(v, ['kcal', 'proteinas_g', 'carbohidratos_g', 'grasas_g', 'hidratacion_l'])
    const filas = [0, ...Array.from({ length: copiar }, (_, i) => i + 1)].map((n) => ({ ...base, clave_plan: clavePlan, fecha_pauta: sumarDias(fecha, n) }))
    const ok = await run(() => q(sb.from('pauta_nutricional').upsert(filas, { onConflict: 'clave_plan,fecha_pauta' })), copiar ? `Pauta guardada en ${filas.length} días` : 'Pauta guardada')
    if (ok) onGuardado()
  }
  return (
    <Modal titulo={`Pauta nutricional · ${fMedia(fecha)}`} onClose={onCerrar} ancho={680}>
      <form className="form" onSubmit={enviar}>
        <Field label="Kcal del día" req><input type="number" required min={500} max={10000} value={v.kcal} onChange={set('kcal')} /></Field>
        <Field label="Hidratación (litros)"><input type="number" min={0} max={15} step="0.1" value={v.hidratacion_l} onChange={set('hidratacion_l')} /></Field>
        <Field label="Proteínas (g)"><input type="number" min={0} step="1" value={v.proteinas_g} onChange={set('proteinas_g')} /></Field>
        <Field label="Hidratos de carbono (g)"><input type="number" min={0} step="1" value={v.carbohidratos_g} onChange={set('carbohidratos_g')} /></Field>
        <Field label="Grasas (g)"><input type="number" min={0} step="1" value={v.grasas_g} onChange={set('grasas_g')} /></Field>
        <Field label="Suplementación"><input value={v.suplementacion} onChange={set('suplementacion')} placeholder="Hierro, vitamina D…" /></Field>
        <Field label="Observaciones" full><textarea value={v.observaciones} onChange={set('observaciones')} /></Field>
        <Field label="Diseñada por" req><Select required opciones={opcionesPro(profesionales)} value={v.dni_profesional} onChange={set('dni_profesional')} /></Field>
        {maxCopia > 0 && <Field label="Copiar también a los días siguientes" hint={copiar ? `Hasta el ${fMedia(sumarDias(fecha, copiar))}` : 'Solo este día'}>
          <input type="number" min={0} max={maxCopia} value={copiar} onChange={(e) => setCopiar(Math.max(0, Math.min(maxCopia, Number(e.target.value) || 0)))} />
        </Field>}
        <Acciones onCerrar={onCerrar} ocupado={ocupado} />
      </form>
    </Modal>
  )
}

// ───── APOYO (siempre activado por una alerta) ─────
export function FormApoyo({ alerta, onGuardado, onCerrar }) {
  const sugerido = { 'ánimo': 'psicologico', dolor: 'entrenamiento', 'sueño': 'psicologico', 'frecuencia cardiaca': 'medico', cribado: 'psicologico' }[alerta.tipo_alerta] || 'otro'
  const [v, set] = useForm({ tipo: sugerido, descripcion: '' })
  const [run, ocupado] = useAccion()
  const enviar = async (e) => {
    e.preventDefault()
    const ok = await run(async () => { const { error } = await sb.rpc('crear_apoyo', { p_clave_alerta: alerta.clave_alerta, p_tipo: v.tipo, p_descripcion: v.descripcion.trim() }); if (error) throw error }, 'Apoyo activado y alerta atendida')
    if (ok) onGuardado()
  }
  return (
    <Modal titulo="Activar apoyo" onClose={onCerrar} ancho={560}>
      <p className="aviso" style={{ marginTop: 0 }}><b>{alerta.atleta?.nombre}</b> · {alerta.descripcion}</p>
      <form className="form" onSubmit={enviar}>
        <Field label="Tipo de apoyo" req full><Select opciones={TIPOS_APOYO} value={v.tipo} onChange={set('tipo')} /></Field>
        <Field label="Qué se va a hacer" req full><textarea required value={v.descripcion} onChange={set('descripcion')} placeholder="Ej.: sesión con psicología el jueves; bajar la carga 2 días" /></Field>
        <Acciones onCerrar={onCerrar} ocupado={ocupado} txt="Activar apoyo" />
      </form>
    </Modal>
  )
}
