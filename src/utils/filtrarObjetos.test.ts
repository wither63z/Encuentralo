import { describe, expect, it } from 'vitest'
import type { Objeto } from '../types'
import { FILTROS_INICIALES, filtrarObjetos } from './filtrarObjetos'

// Escenarios inventados (no son datos de alumnos).
const objeto = (id: number, nombre: string, lugar: string, descripcion: string): Objeto => ({
  id, nombre, lugar, descripcion, categoria: 'Ropa', fecha: '2026-11-20', estado: 'Disponible',
})
const lista = [
  objeto(1, 'Chompa azul con capucha', 'Cancha de básquet', 'Talla M con cierre plateado'),
  objeto(2, 'Gorra negra', 'Patio central', 'Visera plana con logotipo bordado'),
]
const buscar = (texto: string) => filtrarObjetos(lista, { ...FILTROS_INICIALES, texto }).map((o) => o.id)

describe('Regla 6 y recuperación: filtrarObjetos por texto', () => {
  it('encuentra con las palabras en otro orden o con espacios de más', () => {
    expect(buscar('azul chompa')).toEqual([1])
    expect(buscar('  chompa   azul ')).toEqual([1])
    expect(buscar('chompa, azul.')).toEqual([1])
  })
  it('ignora tildes y mayúsculas, y busca también en lugar y descripción', () => {
    expect(buscar('BASQUET')).toEqual([1])
    expect(buscar('gorra patio')).toEqual([2])
  })
  it('exige todas las palabras y sin texto devuelve todo', () => {
    expect(buscar('chompa negra')).toEqual([])
    expect(buscar('')).toEqual([1, 2])
  })
})
