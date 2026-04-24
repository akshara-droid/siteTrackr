const API_BASE = 'http://localhost:5000/api';

const getToken = () => localStorage.getItem('token');

const api = {
    async request(method, endpoint, body = null) {
        const headers = { 'Content-Type': 'application/json' };
        const token = getToken();
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const options = { method, headers };
        if (body) options.body = JSON.stringify(body);

        const response = await fetch(`${API_BASE}${endpoint}`, options);
        const data = await response.json();

        if (!response.ok) throw new Error(data.error || 'Something went wrong');
        return data;
    },

    get: (endpoint) => api.request('GET', endpoint),
    post: (endpoint, body) => api.request('POST', endpoint, body),
    patch: (endpoint, body) => api.request('PATCH', endpoint, body),
    delete: (endpoint) => api.request('DELETE', endpoint),
};
