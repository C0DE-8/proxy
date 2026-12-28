import { requestJson } from './http.client.js'

export function getWorkers() {
  return requestJson('/admin/workers')
}

export function createWorker(username, password) {
  return requestJson('/admin/workers', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
}

export function updateWorker(id, { username, password, disabled }) {
  return requestJson(`/admin/workers/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ username, password, disabled }),
  })
}

export function deleteWorker(id) {
  return requestJson(`/admin/workers/${id}`, { method: 'DELETE' })
}
