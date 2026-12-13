import { request } from './client.js';

export const registerOwner = (details) =>
  request('/api/auth/register', { method: 'POST', body: details });

export const loginOwner = (credentials) =>
  request('/api/auth/login', { method: 'POST', body: credentials });

export const getMe = (token, options) => request('/api/auth/me', { token, ...options });

// Ends this owner's login on every device (lost phone, shared computer).
export const logoutEverywhere = (token) =>
  request('/api/auth/logout-all', { method: 'POST', token });

// Ends every other login and answers with a new session for this device.
export const changePassword = (token, passwords) =>
  request('/api/auth/change-password', { method: 'POST', body: passwords, token });

// Forgot password: emails a 6-digit code if the email has an account (same answer either way).
export const requestPasswordReset = (email) =>
  request('/api/auth/forgot-password', { method: 'POST', body: { email } });

// The code from the email and a new password; answers with a session (logged in).
export const resetPassword = ({ email, code, newPassword }) =>
  request('/api/auth/reset-password', { method: 'POST', body: { email, code, newPassword } });
