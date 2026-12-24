import { describe, expect, it } from 'vitest'
import type { Objeto } from '../types'
import type { RepositorioObjetos } from './RepositorioObjetos'
import { crearRepositorioConRespaldo } from './repositorioResiliente'

// Repositorio falso: `caido` simula la base pausada o sin internet; registra cada reclamo.
function repoFalso(nombre: string, objetos: Objeto[]) {
  const estado = { caido: false, reclamos: [] as number[] }
  const fallar = () => { if (estado.caido) throw new Error(`${nombre} sin conexión`) }
  const repo: RepositorioObjetos = {
    listar: async () => { fallar(); return objetos.map((o) => ({ ...o })) },
    obtener: async (id) => { fallar(); return objetos.find((o) => o.id === id) ?? null },
    listarReclamos: async () => { fallar(); return [] },
    crearReclamo: async (id) => {
      if (estado.caido) return { ok: false, mensaje: 'sin red' }
      estado.reclamos.push(id)
      return { ok: true }
    },
    marcarEntregado: async () => ({ ok: true }),
    reportarObjeto: async () => ({ ok: true, id: 99 }),
  }
  return { repo, estado }
}

const objeto = (id: number, nombre: string): Objeto => ({
  id, nombre, categoria: 'Otros', lugar: 'Patio', fecha: '2026-11-20', estado: 'Disponible', descripcion: 'Dato ficticio',
})
const datos = { nombre: 'Ana Prueba', curso: '2do BGU A', sena: 'Etiqueta con mi nombre' }

describe('crearRepositorioConRespaldo', () => {
  it('si la base no responde al abrir, toda la sesión usa el respaldo y lo avisa', async () => {
    const base = repoFalso('base', [objeto(1, 'Real')])
    const local = repoFalso('local', [objeto(1, 'Demo')])
    base.estado.caido = true
    const r = crearRepositorioConRespaldo(base.repo, local.repo)
    let avisos = 0
    r.suscribir(() => { avisos += 1 })
    expect((await r.repositorio.listar())[0]?.nombre).toBe('Demo')
    expect(r.usandoRespaldo()).toBe(true)
    expect(avisos).toBe(1)
    expect(await r.repositorio.crearReclamo(1, datos)).toEqual({ ok: true })
    expect(local.estado.reclamos).toEqual([1])
  })

  it('si la base ya respondió, un fallo posterior es un error y no cambia a datos locales', async () => {
    const base = repoFalso('base', [objeto(26, 'Mochila real')])
    const local = repoFalso('local', [objeto(26, 'Otro objeto demo')])
    const r = crearRepositorioConRespaldo(base.repo, local.repo)
    expect((await r.repositorio.listar())[0]?.nombre).toBe('Mochila real')
    base.estado.caido = true
    await expect(r.repositorio.obtener(26)).rejects.toThrow()
    expect(r.usandoRespaldo()).toBe(false)
    expect((await r.repositorio.crearReclamo(26, datos)).ok).toBe(false)
    expect(local.estado.reclamos).toEqual([])
  })

  it('una escritura antes de cualquier lectura va a la base y no decide la fuente', async () => {
    const base = repoFalso('base', [objeto(1, 'Real')])
    const local = repoFalso('local', [objeto(1, 'Demo')])
    const r = crearRepositorioConRespaldo(base.repo, local.repo)
    expect(await r.repositorio.crearReclamo(1, datos)).toEqual({ ok: true })
    expect(base.estado.reclamos).toEqual([1])
    expect(r.usandoRespaldo()).toBe(false)
  })

  it('dos lecturas a la vez: si una falla y elige el respaldo, la lenta no devuelve datos de la base', async () => {
    const base = repoFalso('base', [objeto(1, 'Real')])
    const local = repoFalso('local', [objeto(1, 'Demo')])
    let soltarLenta: () => void = () => {}
    const lenta = new Promise<void>((r) => { soltarLenta = r })
    const listarBase = base.repo.listar
    base.repo.listar = async () => { await lenta; return listarBase() }
    base.repo.obtener = async () => { throw new Error('sin conexión') }
    const r = crearRepositorioConRespaldo(base.repo, local.repo)
    const lista = r.repositorio.listar()
    expect((await r.repositorio.obtener(1))?.nombre).toBe('Demo')
    soltarLenta()
    expect((await lista)[0]?.nombre).toBe('Demo')
    expect(await r.repositorio.crearReclamo(1, datos)).toEqual({ ok: true })
    expect(base.estado.reclamos).toEqual([])
  })

  it('inspector sin red: listarReclamos (que nunca falla) no bloquea el respaldo de listar', async () => {
    const base = repoFalso('base', [objeto(1, 'Real')])
    const local = repoFalso('local', [objeto(1, 'Demo')])
    base.estado.caido = true
    base.repo.listarReclamos = async () => []
    const r = crearRepositorioConRespaldo(base.repo, local.repo)
    const [objetos, reclamos] = await Promise.all([r.repositorio.listarReclamos(), r.repositorio.listar()])
      .then(([rec, obj]) => [obj, rec] as const)
    expect(objetos[0]?.nombre).toBe('Demo')
    expect(reclamos).toEqual([])
    expect(r.usandoRespaldo()).toBe(true)
  })
})
