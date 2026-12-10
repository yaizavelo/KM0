import { useEffect, useState } from 'react'

// Navegación por #ruta/param (funciona en cualquier hosting estático)
export function useRuta() {
  const leer = () => (location.hash.replace(/^#\/?/, '') || '').split('/')
  const [r, setR] = useState(leer)
  useEffect(() => {
    const f = () => { setR(leer()); window.scrollTo(0, 0) }
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  return r
}
export const ir = (ruta) => { location.hash = '/' + ruta }
