// Pruebas del sorteo con la lista real de la ronda. Se corren con: pnpm test
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PARTICIPANTS, simplify } from '../lib/participants.ts'
import { drawSecretSanta } from '../lib/server/draw.ts'

const ids = PARTICIPANTS.map((person) => person.id)
const nameOf = (id) => PARTICIPANTS.find((person) => person.id === id).name
const ROUNDS = 10_000

test('la lista tiene 16 personas sin nombres repetidos', () => {
  assert.equal(PARTICIPANTS.length, 16)
  assert.equal(new Set(PARTICIPANTS.map((person) => simplify(person.name))).size, 16, 'hay un nombre repetido')
  assert.equal(new Set(ids).size, 16, 'hay un id repetido')
  assert.equal(PARTICIPANTS.filter((person) => person.isOrganizer).length, 1, 'debe haber una sola persona organizadora')
})

test(`en ${ROUNDS.toLocaleString('es-CO')} sorteos nadie se repite ni se saca a sí mismo`, () => {
  for (let round = 0; round < ROUNDS; round += 1) {
    const pairs = drawSecretSanta(ids)
    const givers = Object.keys(pairs)
    const receivers = Object.values(pairs)
    assert.deepEqual([...givers].sort(), [...ids].sort(), 'todos deben regalar exactamente una vez')
    assert.deepEqual([...receivers].sort(), [...ids].sort(), 'todos deben recibir exactamente una vez (nadie repetido)')
    for (const giver of givers) assert.notEqual(pairs[giver], giver, `${nameOf(giver)} se sacó a sí mismo`)
  }
})

test('el sorteo es variado: a cada persona le puede tocar cualquiera de las otras 15', () => {
  const seen = new Map(ids.map((id) => [id, new Set()]))
  for (let round = 0; round < 3000; round += 1) {
    const pairs = drawSecretSanta(ids)
    for (const giver of ids) seen.get(giver).add(pairs[giver])
  }
  for (const id of ids) assert.equal(seen.get(id).size, 15, `a ${nameOf(id)} no le salieron todas las opciones`)
})

test('ejemplo de un sorteo completo', (context) => {
  const pairs = drawSecretSanta(ids)
  for (const giver of ids) context.diagnostic(`${nameOf(giver)} → ${nameOf(pairs[giver])}`)
})
