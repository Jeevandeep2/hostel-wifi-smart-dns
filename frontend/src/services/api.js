import axios from 'axios';

export const api = axios.create({
    // Empty means same-origin in production and the Vite proxy in development.
    baseURL: import.meta.env.VITE_API_URL || '',
    timeout: 60000
});

let adminCredentials = null;

api.interceptors.request.use((config) => {
    if (!adminCredentials) {
        const username = window.prompt('Administrator username');
        if (username === null) return Promise.reject(new Error('Administrator sign-in cancelled'));
        const password = window.prompt('Administrator password');
        if (password === null) return Promise.reject(new Error('Administrator sign-in cancelled'));
        adminCredentials = { username, password };
    }
    config.auth = adminCredentials;
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            adminCredentials = null;
        }
        return Promise.reject(error);
    }
);
