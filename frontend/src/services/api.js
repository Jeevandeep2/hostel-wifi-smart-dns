import axios from 'axios';

export const api = axios.create({
    // Empty means same-origin in production and the Vite proxy in development.
    baseURL: import.meta.env.VITE_API_URL || '',
    timeout: 60000
});

let adminCredentials = null;
let onSignedOut = () => {};

export function setSignOutHandler(handler) {
    onSignedOut = handler;
}

// Checks the credentials against the API and keeps them in memory until reload.
export async function signIn(username, password) {
    await api.get('/api/health', { auth: { username, password } });
    adminCredentials = { username, password };
}

api.interceptors.request.use((config) => {
    if (adminCredentials && !config.auth) config.auth = adminCredentials;
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 && adminCredentials) {
            adminCredentials = null;
            onSignedOut();
        }
        return Promise.reject(error);
    }
);
