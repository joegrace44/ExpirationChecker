// the front-end's only way to talk to the REST API. adds the Cognito token to
// every request and turns error responses into ApiError, with the field
// messages from the API's Joi validation

export class ApiError extends Error {
  constructor(status, code, message, fields = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

function query(params = {}) {
  const entries = Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '');
  return entries.length ? `?${new URLSearchParams(entries)}` : '';
}

export function createApiClient({ baseUrl = '/api', getToken = async () => null, onUnauthorized, fetchImpl }) {
  const doFetch = fetchImpl ?? ((...args) => fetch(...args));

  async function request(method, path, body) {
    const token = await getToken();
    const headers = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;

    let response;
    try {
      response = await doFetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError(0, 'network_error', 'Can’t reach the server. Check your connection and try again.');
    }
    if (response.status === 204) return null;
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      if (response.status === 401) onUnauthorized?.();
      const error = data?.error ?? {};
      throw new ApiError(
        response.status,
        error.code ?? 'error',
        error.message ?? `The server returned an error (${response.status}).`,
        error.fields ?? {},
      );
    }
    return data;
  }

  return {
    health: () => request('GET', '/health'),
    listItems: (filters) => request('GET', `/items${query(filters)}`),
    getItem: (id) => request('GET', `/items/${id}`),
    createItem: (item) => request('POST', '/items', item),
    updateItem: (id, item) => request('PUT', `/items/${id}`, item),
    deleteItem: (id) => request('DELETE', `/items/${id}`),
    dashboard: () => request('GET', '/dashboard'),
    suggestExpiry: (params) => request('GET', `/suggestions/expiry${query(params)}`),
    alertSettings: () => request('GET', '/alerts/settings'),
    setAlerts: (enabled) => request('PUT', '/alerts/settings', { enabled }),
    sendAlertNow: () => request('POST', '/alerts/send-now'),
  };
}
