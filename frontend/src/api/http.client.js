// Vite proxies development requests to the local backend.
const apiOrigin = import.meta.env.PROD ? (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '') : ''

export async function requestJson(path, options = {}) {
  try {
    const response = await fetch(`${apiOrigin}/api${path}`, {
      credentials: 'include',
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })

    if (response.status === 401 && !['/login', '/me'].includes(path)) {
      window.dispatchEvent(new Event('session-ended'))
    }
    const data = await response.json().catch(() => null)
    if (!data) throw new Error('Service unavailable. Please try again.')

    if (!response.ok) {
      throw new Error(data.error || 'Request failed.')
    }

    return data
  } catch (error) {
    if (error instanceof Error && error.message !== 'Failed to fetch') {
      throw error
    }
    throw new Error('Unable to connect. Try again.', { cause: error })
  }
}
