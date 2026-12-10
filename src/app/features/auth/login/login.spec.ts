import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { Login } from './login';
import { AuthService, AuthResponse, LoginRequest } from '../../../core/services/auth.service';

/**
 * Tests unitaires du composant Login.
 *
 * Objectif :
 * Vérifier le fonctionnement du formulaire sans avoir besoin
 * de démarrer le backend Spring Boot.
 */
describe('Login', () => {
  // Instance du composant Angular.
  let component: Login;

  // Fixture : permet de manipuler le composant et son template HTML
  // pendant les tests.
  let fixture: ComponentFixture<Login>;

  // Faux AuthService utilisé à la place du véritable service.
  // vi.fn() est une fonction simulée fournie par Vitest.
  let authServiceMock: {
    login: ReturnType<typeof vi.fn>;
  };

  // Identifiants utilisés dans les tests.
  const validCredentials: LoginRequest = {
    email: 'test@tickit.com',
    password: 'password123',
  };

  // Réponse simulée du backend après une connexion réussie.
  const successfulResponse: AuthResponse = {
    accessToken: 'test-access-token',
    tokenType: 'Bearer',
    expiresIn: 3600,
  };

  /**
   * beforeEach s'exécute avant chaque test.
   *
   * On recrée le composant et son environnement à chaque fois
   * pour éviter qu'un test influence les suivants.
   */
  beforeEach(async () => {
    // Création du faux service.
    // On pourra contrôler manuellement ce que retourne login().
    authServiceMock = {
      login: vi.fn(),
    };

    // Configuration de l'environnement de test Angular.
    await TestBed.configureTestingModule({
      imports: [Login],

      providers: [
        {
          provide: AuthService,

          // Angular utilisera notre faux service
          // au lieu du véritable AuthService.
          useValue: authServiceMock,
        },
      ],
    }).compileComponents();

    // Création du composant.
    fixture = TestBed.createComponent(Login);

    // Récupération de l'instance TypeScript.
    component = fixture.componentInstance;

    // Déclenche la détection des changements Angular.
    // Le template HTML est alors initialisé.
    fixture.detectChanges();
  });

  // ----------------------------------------------------------------
  // HELPERS : fonctions réutilisées dans plusieurs tests
  // ----------------------------------------------------------------

  /**
   * Modifie la valeur d'un champ HTML.
   *
   * On simule une véritable saisie utilisateur :
   * - modification de la valeur ;
   * - déclenchement de l'événement input ;
   * - mise à jour du formulaire Angular.
   */
  function setInputValue(selector: string, value: string): void {
    const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;

    input.value = value;
    input.dispatchEvent(new Event('input'));

    fixture.detectChanges();
  }

  /**
   * Remplit le formulaire avec des identifiants valides.
   */
  function fillValidForm(): void {
    setInputValue('#email', validCredentials.email);
    setInputValue('#password', validCredentials.password);
  }

  /**
   * Simule la soumission du formulaire.
   */
  function submitForm(): void {
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;

    form.dispatchEvent(
      new Event('submit', {
        bubbles: true,
        cancelable: true,
      }),
    );

    fixture.detectChanges();
  }

  // ----------------------------------------------------------------
  // 1. INITIALISATION DU COMPOSANT
  // ----------------------------------------------------------------

  describe('Component initialization', () => {
    // Vérifie que le composant Angular est correctement créé.
    it('should create the component', () => {
      expect(component).toBeTruthy();
    });

    // Vérifie que le formulaire est présent dans le HTML.
    it('should display the login form', () => {
      const form = fixture.nativeElement.querySelector('form');

      expect(form).toBeTruthy();
    });

    // Vérifie la présence des champs email et password.
    it('should display the email and password fields', () => {
      const emailInput = fixture.nativeElement.querySelector('#email');
      const passwordInput = fixture.nativeElement.querySelector('#password');

      expect(emailInput).toBeTruthy();
      expect(passwordInput).toBeTruthy();
    });

    // Vérifie la présence du bouton de connexion.
    it('should display the login button', () => {
      const button = fixture.nativeElement.querySelector('button[type="submit"]');

      expect(button).toBeTruthy();
      expect(button.textContent).toContain('Log in');
    });

    // Le formulaire doit être invalide au démarrage
    // puisque les deux champs sont initialement vides.
    it('should initialize the form as invalid', () => {
      expect(component['loginForm'].invalid).toBe(true);
    });
  });

  // ----------------------------------------------------------------
  // 2. VALIDATION DU FORMULAIRE === TESTS
  // ----------------------------------------------------------------

  describe('Form validation', () => {
    // Vérifie que l'adresse email est obligatoire.
    it('should require an email address', () => {
      setInputValue('#password', validCredentials.password);

      submitForm();

      expect(component['loginForm'].controls.email.hasError('required')).toBe(true);
    });

    // Vérifie que le validateur email refuse une adresse incorrecte.
    it('should reject an invalid email address', () => {
      setInputValue('#email', 'invalid-email');
      setInputValue('#password', validCredentials.password);

      submitForm();

      expect(component['loginForm'].controls.email.hasError('email')).toBe(true);
    });

    // Vérifie que le mot de passe est obligatoire.
    it('should require a password', () => {
      setInputValue('#email', validCredentials.email);

      submitForm();

      expect(component['loginForm'].controls.password.hasError('required')).toBe(true);
    });

    // Vérifie que tous les champs sont marqués comme touchés
    // après une tentative de soumission invalide.
    it('should mark all fields as touched when submitting an invalid form', () => {
      submitForm();

      expect(component['loginForm'].controls.email.touched).toBe(true);
      expect(component['loginForm'].controls.password.touched).toBe(true);
    });

    // Vérifie que les messages de validation apparaissent dans le HTML.
    it('should display validation messages for invalid fields', () => {
      submitForm();

      const errorMessages = fixture.nativeElement.querySelectorAll('.text-red-600');

      expect(errorMessages.length).toBeGreaterThan(0);
    });

    // Un formulaire invalide ne doit jamais déclencher un appel API.
    it('should not call AuthService when the form is invalid', () => {
      submitForm();

      expect(authServiceMock.login).not.toHaveBeenCalled();
    });

    // Vérifie que les identifiants valides permettent de valider le formulaire.
    it('should accept valid credentials', () => {
      fillValidForm();

      expect(component['loginForm'].valid).toBe(true);
    });
  });

  // ----------------------------------------------------------------
  // 3. SOUMISSION ET AUTHENTIFICATION
  // ----------------------------------------------------------------

  describe('Login submission', () => {
    /**
     * of() est une fonction RxJS.
     *
     * Elle crée un Observable qui émet immédiatement
     * une valeur puis se termine.
     *
     * Ici, on simule une réponse positive du backend.
     */

    // Vérifie que les identifiants sont transmis au service.
    it('should call AuthService with the entered credentials', () => {
      authServiceMock.login.mockReturnValue(of(successfulResponse));

      fillValidForm();
      submitForm();

      expect(authServiceMock.login).toHaveBeenCalledOnce();
      expect(authServiceMock.login).toHaveBeenCalledWith(validCredentials);
    });

    // Vérifie le comportement du composant après une connexion réussie.
    it('should handle a successful login', () => {
      authServiceMock.login.mockReturnValue(of(successfulResponse));

      fillValidForm();
      submitForm();

      expect(authServiceMock.login).toHaveBeenCalledOnce();

      // Aucune erreur ne doit être affichée.
      expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    });

    /**
     * throwError() simule une erreur retournée par l'Observable.
     *
     * On peut ainsi tester les différents codes HTTP
     * sans contacter réellement le backend.
     */

    // Vérifie le message affiché lorsque les identifiants sont incorrects.
    it('should display an error for invalid credentials (401)', () => {
      authServiceMock.login.mockReturnValue(throwError(() => ({ status: 401 })));

      fillValidForm();
      submitForm();

      const errorMessage = fixture.nativeElement.querySelector('[role="alert"]');

      expect(errorMessage).toBeTruthy();
      expect(errorMessage.textContent).toContain('Email ou mot de passe incorrect.');
    });

    // Vérifie le message affiché en cas de problème réseau.
    it('should display a network error message', () => {
      authServiceMock.login.mockReturnValue(throwError(() => ({ status: 0 })));

      fillValidForm();
      submitForm();

      const errorMessage = fixture.nativeElement.querySelector('[role="alert"]');

      expect(errorMessage).toBeTruthy();
      expect(errorMessage.textContent).toContain('Impossible de contacter le serveur.');
    });

    // Vérifie le message générique pour les autres erreurs HTTP.
    it('should display a generic error for server errors', () => {
      authServiceMock.login.mockReturnValue(throwError(() => ({ status: 500 })));

      fillValidForm();
      submitForm();

      const errorMessage = fixture.nativeElement.querySelector('[role="alert"]');

      expect(errorMessage).toBeTruthy();
      expect(errorMessage.textContent).toContain('Une erreur est survenue.');
    });

    // Vérifie qu'une ancienne erreur disparaît lors d'une nouvelle tentative.
    it('should clear the previous error when submitting again', () => {
      authServiceMock.login
        .mockReturnValueOnce(throwError(() => ({ status: 401 })))
        .mockReturnValueOnce(of(successfulResponse));

      fillValidForm();

      // Première tentative : erreur 401.
      submitForm();

      expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeTruthy();

      // Deuxième tentative : connexion réussie.
      submitForm();

      expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    });
  });

  // ----------------------------------------------------------------
  // 4. ÉTAT DE CHARGEMENT
  // ----------------------------------------------------------------

  describe('Loading state', () => {
    /**
     * Subject permet de contrôler manuellement le moment
     * où une réponse Observable est envoyée.
     *
     * Contrairement à of(), la réponse n'est pas immédiate.
     * Cela permet de tester l'état de chargement.
     */

    // Vérifie que le bouton est désactivé pendant la requête.
    it('should disable the login button while the request is pending', () => {
      const requestSubject = new Subject<AuthResponse>();

      authServiceMock.login.mockReturnValue(requestSubject.asObservable());

      fillValidForm();
      submitForm();

      const button = fixture.nativeElement.querySelector(
        'button[type="submit"]',
      ) as HTMLButtonElement;

      // La requête est toujours en cours.
      expect(button.disabled).toBe(true);
      expect(button.textContent).toContain('Logging in');

      // On simule la réponse positive du backend.
      requestSubject.next(successfulResponse);
      requestSubject.complete();

      fixture.detectChanges();

      // La requête est terminée : le bouton est réactivé.
      expect(button.disabled).toBe(false);
    });

    // Vérifie qu'une double soumission ne provoque pas deux appels API.
    it('should prevent multiple submissions while loading', () => {
      const requestSubject = new Subject<AuthResponse>();

      authServiceMock.login.mockReturnValue(requestSubject.asObservable());

      fillValidForm();

      submitForm();
      submitForm();

      expect(authServiceMock.login).toHaveBeenCalledOnce();

      requestSubject.next(successfulResponse);
      requestSubject.complete();
    });

    // Vérifie que le bouton est réactivé après une erreur.
    it('should re-enable the button after a failed request', () => {
      authServiceMock.login.mockReturnValue(throwError(() => ({ status: 500 })));

      fillValidForm();
      submitForm();

      const button = fixture.nativeElement.querySelector(
        'button[type="submit"]',
      ) as HTMLButtonElement;

      expect(button.disabled).toBe(false);
    });
  });

  // ----------------------------------------------------------------
  // 5. VISIBILITÉ DU MOT DE PASSE
  // ----------------------------------------------------------------

  describe('Password visibility', () => {
    // Par défaut, le mot de passe doit être masqué.
    it('should hide the password by default', () => {
      const passwordInput = fixture.nativeElement.querySelector('#password') as HTMLInputElement;

      expect(passwordInput.type).toBe('password');
    });

    // Un clic sur le bouton doit afficher le mot de passe.
    it('should display the password when clicking the visibility button', () => {
      const toggleButton = fixture.nativeElement.querySelector(
        'button[type="button"]',
      ) as HTMLButtonElement;

      toggleButton.click();
      fixture.detectChanges();

      const passwordInput = fixture.nativeElement.querySelector('#password') as HTMLInputElement;

      expect(passwordInput.type).toBe('text');
    });

    // Un deuxième clic doit masquer à nouveau le mot de passe.
    it('should hide the password again when clicking the visibility button twice', () => {
      const toggleButton = fixture.nativeElement.querySelector(
        'button[type="button"]',
      ) as HTMLButtonElement;

      toggleButton.click();
      fixture.detectChanges();

      toggleButton.click();
      fixture.detectChanges();

      const passwordInput = fixture.nativeElement.querySelector('#password') as HTMLInputElement;

      expect(passwordInput.type).toBe('password');
    });
  });
});
