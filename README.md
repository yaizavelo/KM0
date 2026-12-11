# KM0

App web para el seguimiento de atletas. La usan los atletas y su equipo de profesionales (entrenamiento, psicología y nutrición). Está construida a partir del modelo entidad-correspondencia del proyecto.

- **Base de datos y cuentas:** Supabase (proyecto `KM0`, ref. `phocmxoqglbyruspjiih`, región París).
- **Código:** este repositorio (React + Vite).
- **Publicación:** Cloudflare Pages, conectado a este repositorio. Cada cambio que se sube a `main` se publica solo.

## Quién hace qué

| Profesional | Atleta |
|---|---|
| Da de alta atletas, profesionales y carreras | Ve su día: tipo de día, sesiones y pauta |
| Crea planes (los días se generan solos) | Hace su check-in diario |
| Define cada día: tipo, sesiones de fuerza/resistencia y pauta nutricional | Registra lo que come |
| Ve check-ins, comidas, tendencias y cribados | Marca sus sesiones como hechas |
| Asigna encuestas, revisa las respuestas y activa alertas | Responde las encuestas desde su app |
| Escribe un mensaje motivador (con foto) a cada atleta | Ve su mensaje cada día en «Hoy» |
| Atiende alertas y activa apoyos | Ve su plan completo y los apoyos activados |

## Cómo se entra por primera vez

1. La primera persona que crea una cuenta configura KM0 como profesional.
2. Esa persona da de alta al resto del equipo y a los atletas, cada uno con su email.
3. Cada persona crea su cuenta con ese mismo email y queda vinculada sola a su ficha.

Si alguien crea una cuenta con un email que nadie ha dado de alta, no ve nada.

## Reglas del modelo E-R que aplica la base de datos

- **Claves primarias y foráneas** según el modelo. Los cambios de DNI o de carrera se propagan en cascada.
- **Obligatoriedades:**
  - Todo atleta tiene un profesional que le supervisa.
  - Todo plan tiene atleta, profesional y carrera.
  - Todo día pertenece a un plan, y todo plan tiene días: se crean automáticamente.
  - Toda sesión, pauta, comida y check-in pertenece a un día del plan.
  - Toda alerta sale de un check-in.
  - Todo apoyo se activa desde una alerta.
- **tiene (1:1):** un solo check-in por día.
- **Alertas automáticas** al guardar un check-in:
  - Sueño por debajo de 6 h.
  - Dolor de 7/10 o más.
  - Ánimo de 2/5 o menos.
  - Pulso en reposo un 10 % por encima de su media reciente.
- **Seguridad por filas (RLS):**
  - Cada atleta solo ve sus datos.
  - Los cribados TCA solo los ven los profesionales.
  - Quien no está dado de alta no ve nada.

El esquema completo está en `supabase/migrations/`.

## Desarrollo local

```bash
npm install
npm run dev
```
