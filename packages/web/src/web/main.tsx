import { authClient } from './lib/auth';

if (window.location.hash) {
  try {
    const result=await authClient.managedAuth.handleRedirect();
    if (result && window.name!=='runable-managed-auth' && sessionStorage.getItem('atelier-login')==='1') {
      sessionStorage.removeItem('atelier-login');
      if(result.error) sessionStorage.setItem('atelier-login-error','Accesso Google non riuscito. Riprova o usa email e password.');
      history.replaceState(null,'','/admin');
    }
  } catch {
    if(sessionStorage.getItem('atelier-login')==='1') {
      sessionStorage.removeItem('atelier-login');
      sessionStorage.setItem('atelier-login-error','Accesso Google non riuscito. Riprova.');
      history.replaceState(null,'','/admin');
    }
  }
}
await import('./__main');
