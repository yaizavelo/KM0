import { useRef, useState } from 'react'
import { Sparkles, Pencil, ImagePlus, Trash2, Save, X } from 'lucide-react'
import { sb, q } from '../lib/supabase'
import { Btn, Card, Field, Modal, useAccion, useCarga } from './ui'

// Carga el mensaje de un atleta y una dirección temporal para ver su foto (la carpeta es privada)
export async function cargarMensaje(dni) {
  const m = await q(sb.from('mensaje_motivador').select('*').eq('dni_atleta', dni).maybeSingle())
  let url = null
  if (m?.foto_path) {
    const { data } = await sb.storage.from('motivacion').createSignedUrl(m.foto_path, 60 * 60)
    url = data?.signedUrl || null
  }
  return m ? { ...m, url } : null
}

// Tarjeta tal y como la ve el atleta
export function TarjetaMensaje({ m, firma }) {
  if (!m) return null
  return (
    <div className={`motiv ${m.url ? 'con-foto' : ''}`}>
      {m.url && <img src={m.url} alt="" />}
      <div className="motiv-txt">
        <Sparkles size={18} aria-hidden />
        <blockquote>{m.texto}</blockquote>
        {(m.autor || firma) && <cite>— {m.autor || firma}</cite>}
      </div>
    </div>
  )
}

function Editor({ atleta, yo, m, onCerrar, onGuardado }) {
  const [v, setV] = useState({ texto: m?.texto || '', autor: m?.autor || '' })
  const [archivo, setArchivo] = useState(null)
  const [vista, setVista] = useState(m?.url || null)
  const [quitar, setQuitar] = useState(false)
  const [run, ocupado] = useAccion()
  const input = useRef()
  const elegir = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.size > 5 * 1024 * 1024) { alertaTam(); return }
    setArchivo(f); setQuitar(false); setVista(URL.createObjectURL(f))
  }
  const [aviso, setAviso] = useState('')
  const alertaTam = () => setAviso('La foto pesa más de 5 MB. Elige una más pequeña.')
  const enviar = async (e) => {
    e.preventDefault()
    const ok = await run(async () => {
      let foto_path = quitar ? null : m?.foto_path || null
      if (archivo) {
        const ext = (archivo.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '')
        foto_path = `${atleta.dni_atleta}/${Date.now()}.${ext}`
        const { error } = await sb.storage.from('motivacion').upload(foto_path, archivo, { contentType: archivo.type, upsert: false })
        if (error) throw error
      }
      await q(sb.from('mensaje_motivador').upsert({ dni_atleta: atleta.dni_atleta, texto: v.texto.trim(), autor: v.autor.trim() || null, foto_path, dni_profesional: yo.dni_profesional, actualizado_en: new Date().toISOString() }))
      if (m?.foto_path && m.foto_path !== foto_path) await sb.storage.from('motivacion').remove([m.foto_path])
    }, 'Mensaje enviado al atleta')
    if (ok) onGuardado()
  }
  const previa = { texto: v.texto || 'Tu frase aparecerá aquí', autor: v.autor, url: quitar ? null : vista }
  return (
    <Modal titulo={`Mensaje para ${atleta.nombre.split(' ')[0]}`} onClose={onCerrar} ancho={640}>
      <form className="stack" onSubmit={enviar}>
        <Field label="Frase o mensaje" req hint={`${v.texto.length}/400`}><textarea required maxLength={400} value={v.texto} onChange={(e) => setV({ ...v, texto: e.target.value })} placeholder="¡Este domingo es tuyo! Confía en todo lo que has entrenado." /></Field>
        <Field label="Autor" hint="Déjalo vacío si es tuyo. Si es de un famoso, comprueba que la frase es suya de verdad."><input value={v.autor} onChange={(e) => setV({ ...v, autor: e.target.value })} placeholder={yo.nombre} /></Field>
        <Field label="Foto (opcional)" hint="JPG, PNG o WebP de hasta 5 MB. Solo la ve este atleta.">
          <div className="row">
            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={elegir} hidden />
            <Btn type="button" v="sec" icon={ImagePlus} onClick={() => input.current.click()}>{vista && !quitar ? 'Cambiar foto' : 'Subir foto'}</Btn>
            {vista && !quitar && <Btn type="button" v="ghost" icon={X} onClick={() => { setQuitar(true); setArchivo(null) }}>Quitar foto</Btn>}
          </div>
        </Field>
        {aviso && <div className="errbox">{aviso}</div>}
        <div><small className="mute">Así lo verá el atleta:</small><div style={{ marginTop: 6 }}><TarjetaMensaje m={previa} firma={yo.nombre} /></div></div>
        <div className="acciones"><Btn type="button" v="sec" onClick={onCerrar}>Cancelar</Btn><Btn disabled={ocupado} icon={Save}>{ocupado ? 'Guardando…' : 'Guardar mensaje'}</Btn></div>
      </form>
    </Modal>
  )
}

// Tarjeta para la ficha del atleta (lado profesional)
export function MensajeAtleta({ atleta, yo, pros }) {
  const [editar, setEditar] = useState(false)
  const [run] = useAccion()
  const c = useCarga(() => cargarMensaje(atleta.dni_atleta), [atleta.dni_atleta])
  const m = c.data
  const autorPro = pros?.find((p) => p.dni_profesional === m?.dni_profesional)?.nombre
  const borrar = async () => {
    if (await run(async () => { await q(sb.from('mensaje_motivador').delete().eq('dni_atleta', atleta.dni_atleta)); if (m.foto_path) await sb.storage.from('motivacion').remove([m.foto_path]) }, 'Mensaje quitado')) c.recargar()
  }
  return (
    <Card>
      <header>
        <h3>Mensaje motivador</h3>
        <div className="row" style={{ gap: 0 }}>
          {m && <button className="icon" aria-label="Quitar mensaje" onClick={borrar}><Trash2 size={17} /></button>}
          <Btn v={m ? 'sec' : 'pri'} className="mini" icon={m ? Pencil : Sparkles} onClick={() => setEditar(true)}>{m ? 'Cambiar' : 'Escribir mensaje'}</Btn>
        </div>
      </header>
      {c.loading && !m ? <p className="mute small">Cargando…</p> : m ? <>
        <TarjetaMensaje m={m} firma={autorPro} />
        <p className="small mute" style={{ margin: '8px 0 0' }}>Lo ve en su pantalla «Hoy». Puesto por {autorPro || '—'}.</p>
      </> : <p className="mute small" style={{ margin: 0 }}>Escríbele una frase que le motive (y, si quieres, una foto). La verá cada día al abrir la app.</p>}
      {editar && <Editor atleta={atleta} yo={yo} m={m} onCerrar={() => setEditar(false)} onGuardado={() => { setEditar(false); c.recargar() }} />}
    </Card>
  )
}
