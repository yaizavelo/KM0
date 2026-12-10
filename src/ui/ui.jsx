import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { X, Loader2, AlertTriangle } from 'lucide-react'
import { msgError } from '../lib/supabase'

// ───── Avisos flotantes ─────
const ToastCtx = createContext(() => {})
export function ToastProvider({ children }) {
  const [t, setT] = useState(null)
  const timer = useRef()
  const show = useCallback((msg, tipo = 'ok') => {
    setT({ msg, tipo }); clearTimeout(timer.current)
    timer.current = setTimeout(() => setT(null), tipo === 'error' ? 6000 : 2800)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className={`toast ${t ? 'on' : ''} ${t?.tipo || ''}`} role="status" aria-live="polite">{t?.msg}</div>
    </ToastCtx.Provider>
  )
}
export const useToast = () => useContext(ToastCtx)

// ───── Cargar datos con estado de carga/error y recarga ─────
export function useCarga(fn, deps = []) {
  const [s, setS] = useState({ data: null, loading: true, error: null })
  const [n, setN] = useState(0)
  useEffect(() => {
    let vivo = true
    setS((p) => ({ ...p, loading: true, error: null }))
    fn().then((data) => vivo && setS({ data, loading: false, error: null }))
      .catch((error) => vivo && setS({ data: null, loading: false, error }))
    return () => { vivo = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n])
  return { ...s, recargar: () => setN((x) => x + 1) }
}

// Ejecuta una acción mostrando aviso de éxito o error
export function useAccion() {
  const toast = useToast()
  const [ocupado, setOcupado] = useState(false)
  const run = async (fn, ok) => {
    setOcupado(true)
    try { const r = await fn(); if (ok) toast(ok); return r ?? true }
    catch (e) { toast(msgError(e), 'error'); return false }
    finally { setOcupado(false) }
  }
  return [run, ocupado]
}

// ───── Piezas básicas ─────
export const Btn = ({ v = 'pri', icon: Icon, children, className = '', ...p }) => (
  <button className={`btn ${v} ${className}`} {...p}>{Icon && <Icon size={18} aria-hidden />}{children && <span>{children}</span>}</button>
)
export const Card = ({ children, className = '', ...p }) => <section className={`card ${className}`} {...p}>{children}</section>
export const Badge = ({ c, children }) => <span className="badge" style={{ '--b': c }}>{children}</span>
export const Spinner = ({ texto = 'Cargando…' }) => <div className="spin"><Loader2 size={22} className="rot" aria-hidden />{texto}</div>
export const ErrorBox = ({ error, onRetry }) => (
  <div className="errbox"><AlertTriangle size={20} aria-hidden /><div><b>No se pudo cargar.</b> {msgError(error)}</div>{onRetry && <Btn v="sec" onClick={onRetry}>Reintentar</Btn>}</div>
)
export const Empty = ({ icon: Icon, titulo, children }) => (
  <div className="empty">{Icon && <Icon size={34} aria-hidden />}<b>{titulo}</b>{children && <div>{children}</div>}</div>
)
export function Estado({ c, children }) {
  if (c.loading && !c.data) return <Spinner />
  if (c.error) return <ErrorBox error={c.error} onRetry={c.recargar} />
  return children
}
export const Stat = ({ icon: Icon, valor, label, c }) => (
  <div className="stat" style={{ '--s': c }}>{Icon && <Icon size={22} aria-hidden />}<b>{valor}</b><span>{label}</span></div>
)
export const Titulo = ({ children, sub, accion }) => (
  <div className="titulo"><div><h1>{children}</h1>{sub && <p>{sub}</p>}</div>{accion}</div>
)

// ───── Pestañas ─────
export function Tabs({ tabs, actual, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map(([id, txt, Icon]) => (
        <button key={id} role="tab" aria-selected={actual === id} className={actual === id ? 'on' : ''} onClick={() => onChange(id)}>
          {Icon && <Icon size={16} aria-hidden />}{txt}
        </button>
      ))}
    </div>
  )
}

// ───── Ventana modal ─────
export function Modal({ titulo, onClose, children, ancho }) {
  const ref = useRef()
  useEffect(() => {
    const d = ref.current; d.showModal()
    const esc = (e) => { e.preventDefault(); onClose() }
    d.addEventListener('cancel', esc)
    return () => d.removeEventListener('cancel', esc)
  }, [onClose])
  return (
    <dialog ref={ref} className="modal" style={ancho ? { width: `min(${ancho}px, 96vw)` } : undefined} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="mhead"><h2>{titulo}</h2><button className="icon" onClick={onClose} aria-label="Cerrar"><X size={20} /></button></div>
      <div className="mbody">{children}</div>
    </dialog>
  )
}

// ───── Formularios ─────
export const Field = ({ label, req, hint, children, full }) => (
  <label className={`field ${full ? 'full' : ''}`}>
    <span>{label}{req && <i className="req" aria-label="obligatorio"> *</i>}</span>
    {children}
    {hint && <small>{hint}</small>}
  </label>
)
export function Select({ opciones, vacio, ...p }) {
  return (
    <select {...p}>
      {vacio !== undefined && <option value="">{vacio}</option>}
      {Object.entries(opciones).map(([k, v]) => <option key={k} value={k}>{typeof v === 'string' ? v : v.t}</option>)}
    </select>
  )
}

// Formulario genérico: valores en un objeto, envío con validación nativa
export function useForm(inicial) {
  const [v, setV] = useState(inicial)
  const set = (k) => (e) => setV((p) => ({ ...p, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e }))
  return [v, set, setV]
}
// Convierte '' en null y números en número
export const limpiar = (o, numeros = []) => Object.fromEntries(Object.entries(o).map(([k, x]) => {
  if (x === '' || x === undefined) return [k, null]
  if (numeros.includes(k)) return [k, Number(String(x).replace(',', '.'))]
  return [k, typeof x === 'string' ? x.trim() : x]
}))

export function Confirmar({ texto, onSi, onNo, peligro = true, si = 'Eliminar' }) {
  return (
    <Modal titulo="¿Seguro?" onClose={onNo} ancho={420}>
      <p style={{ marginTop: 0 }}>{texto}</p>
      <div className="acciones"><Btn v="sec" onClick={onNo}>Cancelar</Btn><Btn v={peligro ? 'danger' : 'pri'} onClick={onSi}>{si}</Btn></div>
    </Modal>
  )
}

// Mini gráfica de líneas para tendencias
export function Linea({ puntos, max, min = 0, color = 'var(--verde)', alto = 48 }) {
  const vals = puntos.filter((p) => p != null)
  if (vals.length < 2) return <div className="linea vacia">Sin datos suficientes</div>
  const W = 100, H = alto, M = max ?? Math.max(...vals), m = min
  const xy = puntos.map((p, i) => (p == null ? null : [(i / (puntos.length - 1)) * W, H - ((p - m) / (M - m || 1)) * (H - 6) - 3]))
  const d = xy.filter(Boolean).map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('')
  const ult = xy.filter(Boolean).at(-1)
  return (
    <svg className="linea" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
      <path d={d} fill="none" stroke={color} strokeWidth="2.2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      <circle cx={ult[0]} cy={ult[1]} r="3" fill={color} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export const Barra = ({ valor, objetivo, color = 'var(--verde)' }) => {
  const pct = objetivo ? Math.min(100, Math.round((valor / objetivo) * 100)) : 0
  const pasado = objetivo && valor > objetivo * 1.1
  return <div className="barra" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%`, background: pasado ? 'var(--naranja)' : color }} /></div>
}
