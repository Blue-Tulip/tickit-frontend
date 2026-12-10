import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';

import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { csrfInterceptor } from './core/interceptors/csrf.interceptor';

import { routes } from './app.routes';

// Application-wide configuration.
// Providers registered here are available throughout the application.
export const appConfig: ApplicationConfig = {
  providers: [
    // Registers global error listeners to handle uncaught application errors.
    provideBrowserGlobalErrorListeners(),

    // Configures Angular Router using the routes defined in app.routes.ts.
    // This allows navigation between different pages of the application.
    provideRouter(routes),

    // Registers Angular's HttpClient service.
    // This allows services to send HTTP requests to the backend API.
    provideHttpClient(withInterceptors([csrfInterceptor])),
  ],
};
