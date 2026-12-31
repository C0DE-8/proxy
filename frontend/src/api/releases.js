import { requestJson } from './http.client.js'

export const naira = value => '₦' + Number(value).toLocaleString('en-NG')
export const saveRelease = (path, body, method = 'PUT') =>
  requestJson('/releases' + path, { method, body: JSON.stringify(body) })
