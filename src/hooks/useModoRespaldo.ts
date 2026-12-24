import { useSyncExternalStore } from 'react'
import { suscribirRespaldo, usandoRespaldo } from '../services'

// Entrada: nada · Proceso: escucha al repositorio para saber si la base no respondió
// Salida: true cuando la sesión trabaja con datos de demostración de este dispositivo.
export function useModoRespaldo(): boolean {
  return useSyncExternalStore(suscribirRespaldo, usandoRespaldo, usandoRespaldo)
}
