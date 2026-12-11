// Valores permitidos (los mismos que comprueba la base de datos) con su texto para mostrar
export const ESPECIALIDADES = { entrenador: 'Entrenador/a', psicologo: 'Psicólogo/a', nutricionista: 'Nutricionista' }
export const SEXOS = { mujer: 'Mujer', hombre: 'Hombre', otro: 'Otro' }
export const TIPOS_CARRERA = { asfalto: 'Asfalto', trail: 'Trail', pista: 'Pista', cross: 'Cross', 'montaña': 'Montaña', otro: 'Otro' }
export const TIPOS_DIA = {
  carga: { t: 'Carga', c: 'var(--carga)' },
  descarga: { t: 'Descarga', c: 'var(--descarga)' },
  descanso: { t: 'Descanso', c: 'var(--descanso)' },
  competicion: { t: 'Competición', c: 'var(--competi)' },
  'por definir': { t: 'Por definir', c: 'var(--pordef)' },
}
export const MODALIDADES = { carrera: 'Carrera', bici: 'Bici', natacion: 'Natación', eliptica: 'Elíptica', remo: 'Remo', otro: 'Otro' }
export const TIPOS_APOYO = { entrenamiento: 'Entrenamiento', psicologico: 'Psicológico', nutricional: 'Nutricional', medico: 'Médico', otro: 'Otro' }
export const GRAVEDAD = { alta: { t: 'Alta', c: 'var(--rojo)' }, media: { t: 'Media', c: 'var(--naranja)' }, baja: { t: 'Baja', c: 'var(--amarillo)' } }
export const ANIMO = ['', 'Muy mal', 'Mal', 'Normal', 'Bien', 'Muy bien']
export const TIPOS_ENCUESTA = { tca: 'Cribado TCA', bienestar: 'Bienestar', otro: 'Otra' }
export const TIPOS_RESPUESTA = { escala: 'Escala de puntos', si_no: 'Sí / No', texto: 'Texto libre' }
export const ESTADO_CRIBADO = {
  pendiente: { t: 'Esperando al atleta', c: 'var(--amarillo)' },
  completado: { t: 'Por revisar', c: 'var(--naranja)' },
  revisado: { t: 'Revisado', c: 'var(--descarga)' },
}
