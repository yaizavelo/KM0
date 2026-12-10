import { Hourglass, RefreshCw, LogOut } from 'lucide-react'
import { Btn, Card } from '../ui/ui'

export default function SinAlta({ email, onReintentar, onSalir }) {
  return (
    <div className="main" style={{ maxWidth: 560 }}>
      <Card style={{ textAlign: 'center' }}>
        <Hourglass size={40} color="var(--naranja)" />
        <h2 style={{ margin: '12px 0 8px' }}>Tu cuenta aún no está dada de alta</h2>
        <p className="mute">Pide a tu entrenador/a o a otro profesional de KM0 que te dé de alta con este email:</p>
        <p style={{ fontWeight: 700, fontSize: 18 }}>{email}</p>
        <p className="mute small">Cuando lo haga, pulsa «Ya me han dado de alta» y entrarás directamente.</p>
        <div className="row" style={{ justifyContent: 'center', marginTop: 16 }}>
          <Btn icon={RefreshCw} onClick={onReintentar}>Ya me han dado de alta</Btn>
          <Btn v="sec" icon={LogOut} onClick={onSalir}>Salir</Btn>
        </div>
      </Card>
    </div>
  )
}
