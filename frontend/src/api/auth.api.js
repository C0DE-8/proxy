import { requestJson } from './http.client.js'

export function login(username, password) {
  return requestJson('/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
}

export function getMe() {
  return requestJson('/me')
}

export function logout() {
  return requestJson('/logout', { method: 'POST' })
}
