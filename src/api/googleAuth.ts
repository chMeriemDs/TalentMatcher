export const loginWithGoogle = () => {
  window.location.href = 'http://127.0.0.1:8000/auth/complete/google-oauth2/';
};

export const loginWithLinkedin = () => {
  window.location.href = 'http://127.0.0.1:8000/auth/complete/linkedin-oauth2/';
};