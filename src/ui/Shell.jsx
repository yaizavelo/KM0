import { LogOut } from 'lucide-react'
import { ir } from '../lib/ruta'

// Marco común: menú lateral en ordenador, barra inferior en móvil
export default function Shell({ items, actual, nombre, rol, onSalir, children }) {
  return (
    <div className="app">
      <aside className="side">
        <div className="marca"><img src="/km0.svg" alt="" /><div>KM0<small>{rol}</small></div></div>
        {items.map(([id, txt, Icon, cnt]) => (
          <button key={id} className={`nav ${actual === id ? 'on' : ''}`} onClick={() => ir(id)} aria-current={actual === id ? 'page' : undefined}>
            <Icon size={20} aria-hidden />{txt}{cnt ? <span className="cnt">{cnt}</span> : null}
          </button>
        ))}
        <div className="yo"><b>{nombre}</b><button onClick={onSalir}><LogOut size={15} aria-hidden />Salir</button></div>
      </aside>
      <main className="main">
        <div className="topm"><img src="/km0.svg" alt="" />KM0<button onClick={onSalir}><LogOut size={16} aria-hidden />Salir</button></div>
        {children}
      </main>
      <nav className="bottom" aria-label="Menú">
        {items.map(([id, txt, Icon, cnt]) => (
          <button key={id} className={actual === id ? 'on' : ''} onClick={() => ir(id)} aria-current={actual === id ? 'page' : undefined}>
            <Icon size={22} aria-hidden />{txt}{cnt ? <span className="cnt">{cnt}</span> : null}
          </button>
        ))}
      </nav>
    </div>
  )
}
