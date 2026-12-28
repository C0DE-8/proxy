import { requestJson } from './http.client.js'

export function getProfile() {
  return requestJson('/profile')
}

export function updateProfile({ username, currentPassword, newPassword }) {
  return requestJson('/profile', {
    method: 'PUT',
    body: JSON.stringify({ username, currentPassword, newPassword }),
  })
}
