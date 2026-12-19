import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseApiCategories } from '@/api/categories'
import { apiRequest, conectarLocal, desvincular, paths, vincular } from '@/api/client'

test('converte categorias do banco para IDs e tipos do app', () => {
  assert.deepEqual(
    parseApiCategories([
      { id: 'salario', nome: 'Salário', tipo: 'entrada' },
      { id: 'alimentacao', nome: 'Alimentação', tipo: 'saida' },
    ]),
    [
      { id: 'salary', label: 'Salário', type: 'income' },
      { id: 'food', label: 'Alimentação', type: 'expense' },
    ],
  )
})

test('rejeita uma categoria conhecida com tipo incompatível', () => {
  assert.throws(
    () => parseApiCategories([{ id: 'salario', nome: 'Salário', tipo: 'saida' }]),
    /categoria "salario" retornada pela API é inválida/,
  )
})

test('envia a sessão só em rotas privadas e descarta o token mesmo se o logout falhar', async () => {
  const request: typeof fetch = async (url, init) => {
    const auth = new Headers(init?.headers).get('authorization')
    const path = new URL(String(url)).pathname
    assert.ok(init?.signal)
    if (path === paths.vincular) {
      assert.equal(auth, null)
      assert.deepEqual(JSON.parse(String(init?.body)), { codigo: 'codigo-teste' })
      return Response.json({ accessToken: 'token-teste', expiresIn: 1800 })
    }
    if (path === paths.categorias) assert.equal(auth, null)
    else assert.equal(auth, 'Bearer token-teste')
    if (path === paths.logout) throw new Error('offline')
    return Response.json([])
  }
  await assert.rejects(apiRequest(paths.perfis, {}, request), /Conecte/)
  await vincular('codigo-teste', request)
  await apiRequest(paths.perfis, {}, request)
  await apiRequest(paths.categorias, {}, request)
  await assert.rejects(desvincular(request), /offline/)
  await assert.rejects(apiRequest(paths.perfis, {}, request), /Conecte/)
})

test('conecta automaticamente sem código e usa a sessão nas rotas privadas', async () => {
  const calls: string[] = []
  const request: typeof fetch = async (url, init) => {
    const path = new URL(String(url)).pathname
    calls.push(path)
    if (path === paths.vincularLocal)
      return Response.json({ accessToken: 'token-local', expiresIn: 1800 })
    if (path === paths.logout) return new Response(null, { status: 204 })
    assert.equal(new Headers(init?.headers).get('authorization'), 'Bearer token-local')
    return Response.json([])
  }

  await conectarLocal(request)
  await apiRequest(paths.perfis, {}, request)
  await desvincular(request)

  assert.deepEqual(calls, [paths.vincularLocal, paths.perfis, paths.logout])
})
