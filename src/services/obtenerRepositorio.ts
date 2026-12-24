import { USAR_MOCK } from '../config'
import type { RepositorioObjetos } from './RepositorioObjetos'
import { repositorioMock } from './repositorioMock'
import { crearRepositorioConRespaldo } from './repositorioResiliente'
import { repositorioSupabase } from './repositorioSupabase'

// Supabase con red de seguridad: si no responde al abrir (sin internet o base pausada), la
// sesión entera usa los datos de demostración; si ya respondió, nunca se mezclan fuentes.
const conRespaldo = crearRepositorioConRespaldo(repositorioSupabase, repositorioMock)

// Entrada: nada · Proceso: indica si la sesión usa el respaldo offline · Salida: true/false.
export function usandoRespaldo(): boolean {
  return !USAR_MOCK && conRespaldo.usandoRespaldo()
}

// Entrada: función a llamar · Proceso: la registra para cuando se active el respaldo
// Salida: función para dejar de escuchar.
export function suscribirRespaldo(alCambiar: () => void): () => void {
  return conRespaldo.suscribir(alCambiar)
}

// Entrada: VITE_USE_MOCK · Proceso: Factory que elige el adapter
// Salida: mock (por defecto) o Supabase con respaldo offline automático.
export function obtenerRepositorio(): RepositorioObjetos {
  return USAR_MOCK ? repositorioMock : conRespaldo.repositorio
}
