// Centered Fetch API wrapper
const API_BASE_URL = 'http://localhost:5000/api';

class ApiService {
  constructor() {
    this.baseUrl = API_BASE_URL;
  }

  getHeaders(isMultipart = false) {
    const headers = {};
    if (!isMultipart) {
      headers['Content-Type'] = 'application/json';
    }
    const token = localStorage.getItem('pixora_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  async handleResponse(response) {
    const contentType = response.headers.get('content-type');
    let data = null;
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = { message: await response.text() };
    }

    if (!response.ok) {
      if (response.status === 401) {
        // Token expired/invalid, logout user
        localStorage.removeItem('pixora_token');
        localStorage.removeItem('pixora_user');
        window.location.href = 'index.html';
      }
      throw new Error(data.message || 'Request failed');
    }
    return data;
  }

  async get(endpoint) {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'GET',
      headers: this.getHeaders()
    });
    return this.handleResponse(response);
  }

  async post(endpoint, body = {}, isMultipart = false) {
    const options = {
      method: 'POST',
      headers: this.getHeaders(isMultipart)
    };
    if (isMultipart) {
      options.body = body;
    } else {
      options.body = JSON.stringify(body);
    }
    const response = await fetch(`${this.baseUrl}${endpoint}`, options);
    return this.handleResponse(response);
  }

  async put(endpoint, body = {}, isMultipart = false) {
    const options = {
      method: 'PUT',
      headers: this.getHeaders(isMultipart)
    };
    if (isMultipart) {
      options.body = body;
    } else {
      options.body = JSON.stringify(body);
    }
    const response = await fetch(`${this.baseUrl}${endpoint}`, options);
    return this.handleResponse(response);
  }

  async delete(endpoint) {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'DELETE',
      headers: this.getHeaders()
    });
    return this.handleResponse(response);
  }
}

export const api = new ApiService();
export const API_ROOT = 'http://localhost:5000';
