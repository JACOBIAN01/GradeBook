export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }

  get isUnauthorized() {
    return this.status === 401;
  }
}

/**
 * Facade over fetch: the only place in the client that talks to the server.
 * The JWT lives in an httpOnly cookie, so the browser sends it automatically.
 */
export class ApiClient {
  constructor(baseUrl = '/api') {
    this.baseUrl = baseUrl;
  }

  login(email, password) {
    return this.request('POST', '/login', { email, password });
  }

  logout() {
    return this.request('POST', '/logout');
  }

  getMyMarks() {
    return this.request('GET', '/me/marks');
  }

  submitGrievance(category, text) {
    return this.request('POST', '/grievances', { category, text });
  }

  getMyGrievances() {
    return this.request('GET', '/me/grievances');
  }

  setGrievanceStatus(id, status) {
    return this.request('PATCH', `/grievances/${encodeURIComponent(id)}/status`, { status });
  }

  getAisdComponents() {
    return this.request('GET', '/me/components/aisd');
  }

  async request(method, path, body) {
    let res;
    try {
      res = await fetch(this.baseUrl + path, {
        method,
        credentials: 'same-origin',
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new ApiError(0, 'Can’t reach the server. Check your connection and try again.');
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError(res.status, data.error || 'Something went wrong. Try again.');
    return data;
  }
}

export const api = new ApiClient();
