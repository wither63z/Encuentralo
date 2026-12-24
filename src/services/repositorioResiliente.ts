import type { RepositorioObjetos } from './RepositorioObjetos'

// Fuente de datos de la sesión: se decide UNA vez, con la primera lectura.
type Fuente = 'pendiente' | 'principal' | 'respaldo'

export interface RepositorioConRespaldo {
  repositorio: RepositorioObjetos
  /** true cuando la sesión trabaja con los datos de demostración de este dispositivo. */
  usandoRespaldo: () => boolean
  /** Avisa cada vez que cambia la fuente; devuelve la función para dejar de escuchar. */
  suscribir: (alCambiar: () => void) => () => void
}

// Entrada: repositorio principal (Supabase) y de respaldo (mock local)
// Proceso: si la PRIMERA lectura falla, toda la sesión usa el respaldo; si el principal ya
// respondió, un fallo posterior se informa como error y NUNCA mezcla las dos fuentes
// Salida: repositorio con el mismo contrato + estado observable del respaldo.
export function crearRepositorioConRespaldo(
  principal: RepositorioObjetos,
  respaldo: RepositorioObjetos,
): RepositorioConRespaldo {
  let fuente: Fuente = 'pendiente'
  const oyentes = new Set<() => void>()
  // Se lee con una función porque otra lectura puede cambiar la fuente mientras esta espera.
  const fuenteActual = (): Fuente => fuente
  const actual = (): RepositorioObjetos => (fuenteActual() === 'respaldo' ? respaldo : principal)

  function fijar(nueva: Fuente): void {
    if (fuente !== 'pendiente') return
    fuente = nueva
    if (nueva === 'respaldo') oyentes.forEach((avisar) => avisar())
  }

  // Entrada: una lectura · Proceso: la primera que termina decide la fuente; si otra lectura
  // simultánea ya eligió, se respeta esa elección · Salida: datos de UNA sola fuente o error.
  async function leer<T>(operacion: (repo: RepositorioObjetos) => Promise<T>): Promise<T> {
    if (fuente !== 'pendiente') return operacion(actual())
    try {
      const resultado = await operacion(principal)
      if (fuenteActual() === 'respaldo') return operacion(respaldo)
      fijar('principal')
      return resultado
    } catch (error) {
      if (fuenteActual() === 'principal') throw error
      fijar('respaldo')
      return operacion(respaldo)
    }
  }

  const repositorio: RepositorioObjetos = {
    listar: () => leer((r) => r.listar()),
    obtener: (id) => leer((r) => r.obtener(id)),
    // listarReclamos nunca lanza error (devuelve [] si falla), así que no puede decidir la fuente.
    // Tampoco las escrituras: van a la fuente ya elegida (o al principal).
    listarReclamos: () => actual().listarReclamos(),
    crearReclamo: (id, datos) => actual().crearReclamo(id, datos),
    marcarEntregado: (id) => actual().marcarEntregado(id),
    reportarObjeto: (datos) => actual().reportarObjeto(datos),
  }

  return {
    repositorio,
    usandoRespaldo: () => fuente === 'respaldo',
    suscribir: (alCambiar) => {
      oyentes.add(alCambiar)
      return () => oyentes.delete(alCambiar)
    },
  }
}
