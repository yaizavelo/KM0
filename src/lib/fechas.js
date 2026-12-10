// Fechas en formato 'AAAA-MM-DD' usando la hora local (nunca toISOString, que es UTC)
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const hoy = () => iso(new Date())
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const sumarDias = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d) }
export const diasEntre = (a, b) => Math.round((parse(b) - parse(a)) / 86400000)
export const ahoraHora = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }

const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const fCorta = (s) => { if (!s) return '—'; const d = parse(s); return `${d.getDate()} ${MESES[d.getMonth()]}` }
export const fMedia = (s) => { if (!s) return '—'; const d = parse(s); return `${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}` }
export const fLarga = (s) => { if (!s) return '—'; const d = parse(s); return `${d.getDate()} de ${MESES_L[d.getMonth()]} de ${d.getFullYear()}` }
export const diaSemana = (s) => DIAS[parse(s).getDay()]
export const mesAnio = (s) => { const d = parse(s); return `${MESES_L[d.getMonth()]} ${d.getFullYear()}` }
export const hora = (t) => (t ? t.slice(0, 5) : '—')
export const edad = (s) => { if (!s) return null; const n = new Date(), d = parse(s); let e = n.getFullYear() - d.getFullYear(); if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) e--; return e }
