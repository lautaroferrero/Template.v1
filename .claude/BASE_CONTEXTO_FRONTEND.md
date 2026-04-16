# [NOMBRE_SOLUCION] — Contexto Frontend

## Proyectos involucrados

- **[NOMBRE_SOLUCION].IA.Web** → Aplicación React (vistas, coordinadores, configuración)

---

## Stack

React + TypeScript, MVVM-C, RxJS, Material-UI (MUI), JWT, OWASP, Vitest + Testing Library

---

## Namespaces / Path Aliases

Respetar siempre los aliases de paths definidos en `tsconfig.json` y `vite.config.ts`:

```
@models      → src/models
@viewmodels  → src/viewmodels
@views       → src/views
@coordinators → src/coordinators
@services    → src/services
@utils       → src/utils
@hooks       → src/hooks
@config      → src/config
```

---

## Arquitectura — reglas estrictas

La arquitectura sigue el patrón **MVVM-C (Model-View-ViewModel-Coordinator)**:

- **Models (`src/models/`):** representan entidades de dominio, repositories (acceso a datos via Axios) y servicios de negocio. Cero dependencia de la UI. Toda la comunicación con la API ocurre aquí.
- **ViewModels (`src/viewmodels/`):** lógica de presentación y estado de UI. Exponen Observables RxJS que las Views consumen. No tienen referencias directas a la View. Extienden `BaseViewModel`.
- **Views (`src/views/`):** componentes React funcionales. Lo más "tontos" posible — solo renderizan y delegan al ViewModel. Sin lógica de negocio.
- **Coordinators (`src/coordinators/`):** gestionan navegación y flujo entre pantallas. Desacoplan la navegación de los ViewModels. Extienden `BaseCoordinator`.

### Flujo de datos obligatorio

```
View → llama método del ViewModel
ViewModel → ejecuta lógica y llama al Model (Repository/Service)
Model → retorna Observable con los datos
ViewModel → transforma datos y actualiza BehaviorSubjects
View → se actualiza reactivamente vía useObservable()

Para navegación:
ViewModel → notifica al Coordinator
Coordinator → decide la ruta y navega
```

---

## Estructura de Carpetas

```
src/
├── models/
│   ├── entities/          # Interfaces y clases de dominio
│   ├── repositories/      # Acceso a datos (Axios)
│   └── services/          # Servicios de negocio (AuthService, etc.)
├── viewmodels/
│   ├── base/
│   │   └── BaseViewModel.ts
│   └── [Nombre]ViewModel.ts
├── views/
│   ├── components/        # Componentes reutilizables
│   ├── screens/           # Pantallas completas (una carpeta por pantalla)
│   └── layouts/           # Layouts compartidos
├── coordinators/
│   ├── base/
│   │   └── BaseCoordinator.ts
│   └── AppCoordinator.tsx
├── hooks/
│   ├── useViewModel.ts
│   ├── useObservable.ts
│   └── useCoordinator.ts
├── utils/
│   ├── rx-operators/      # Custom RxJS operators
│   └── helpers/
├── config/
│   ├── constants.ts
│   ├── api.config.ts
│   ├── security.config.ts
│   └── theme.config.ts
├── test/
│   └── setup.ts
└── App.tsx
```

---

## Programación Reactiva — RxJS

- Todos los ViewModels extienden `BaseViewModel`, que expone `loading$`, `error$` y `destroyed$`
- El estado de UI se gestiona con `BehaviorSubject` (requiere valor inicial, emite inmediatamente a nuevos suscriptores)
- Los ViewModels siempre exponen `.asObservable()` — nunca el Subject directamente
- **Toda subscripción debe usar `takeUntil(this.destroyed$)`** para evitar memory leaks
- Operadores obligatorios a conocer: `switchMap`, `catchError`, `debounceTime`, `distinctUntilChanged`, `combineLatest`, `takeUntil`

### Hooks personalizados obligatorios

- `useViewModel<T>(ViewModelClass, ...deps)`: instancia y destruye el ViewModel con el ciclo de vida del componente
- `useObservable<T>(observable$, initialValue)`: suscribe al Observable y retorna el valor actual con cleanup automático

---

## Material-UI (MUI)

- Usar siempre componentes de `@mui/material` — nunca HTML nativo cuando exista equivalente MUI
- El tema global se configura en `src/config/theme.config.ts` y se provee en `App.tsx` con `<ThemeProvider>`
- Estilos inline via prop `sx` — preferir sobre CSS modules cuando el estilo sea específico del componente
- Nunca hardcodear colores hexadecimales — usar siempre tokens del tema (`primary.main`, `text.secondary`, etc.)
- Iconos: usar exclusivamente `@mui/icons-material`

---

## Formularios y Validación

- Usar **React Hook Form** para todos los formularios
- Validación con esquemas **Zod** (`z.object(...)`) y `zodResolver`
- Las validaciones se definen junto a la View que las usa
- Errores siempre mostrados via `helperText` en los campos MUI

---

## Autenticación JWT

- Los tokens se almacenan en `localStorage` con las claves definidas en `SecurityConfig.jwt`
- El `AuthService` maneja: login, logout, refresh automático (interceptor Axios), verificación de expiración y extracción de usuario del token
- **Nunca verificar firma JWT en frontend** — solo decodificar con `jwt-decode`. La verificación es responsabilidad del backend
- Los interceptores de Axios están centralizados en `AuthService`
- El estado del usuario actual se expone como `currentUser$` (Observable) desde `AuthService`

---

## Seguridad OWASP

- **A03 — XSS:** sanitizar cualquier HTML dinámico con `DOMPurify.sanitize()` antes de renderizar. Nunca usar `dangerouslySetInnerHTML` sin sanitizar
- **A07 — Auth Failures:** agregar headers de seguridad en Axios (`SecurityConfig.securityHeaders`). Validar expiración del token con buffer de 5 minutos
- Validar todos los datos de formulario con Zod antes de enviar al servidor
- Nunca loggear tokens, passwords ni datos sensibles
- Usar HTTPS en producción

---

## Convenciones TypeScript / React

- Todos los archivos de componentes en `.tsx`, lógica pura en `.ts`
- Componentes funcionales únicamente — sin class components
- Nombrado de componentes en PascalCase: `UserListView`, `LoginViewModel`
- Screens en carpeta propia con su nombre: `src/views/screens/UserList/UserListView.tsx`
- No usar `any` — tipar siempre explícitamente
- No usar `var` — usar `const` o `let`
- Interfaces para objetos de datos, clases para entidades con comportamiento

---

## Variables de Entorno

- URL base de la API siempre en variable de entorno: `VITE_API_URL`
- Nunca hardcodear URLs de API en el código
- Acceder con `import.meta.env.VITE_*`

---

## Testing

Los tests se ubican en `__tests__/` dentro de la carpeta del archivo que testean.

### Stack de testing

- Framework: **Vitest**
- UI Testing: **@testing-library/react**
- Assertions DOM: **@testing-library/jest-dom**
- Simulación de usuario: **@testing-library/user-event**
- Entorno DOM: **happy-dom**

### Reglas

- Crear un archivo de test por cada ViewModel y por cada componente crítico
- **Testear ViewModels independientemente de las Views** — es la capa más importante
- Mockear siempre los repositories en tests de ViewModel
- No testear implementación — testear comportamiento (qué emite el Observable, qué renderiza el componente)
- Cubrir al menos: caso exitoso, error de red/API, estado de loading, casos borde (listas vacías, nulls)
- Coverage mínimo: **80%**
- Comandos: `npm run test`, `npm run test:watch`, `npm run test:coverage`

### Estructura de test de ViewModel

```typescript
describe('[Nombre]ViewModel', () => {
  let viewModel: [Nombre]ViewModel;
  let mockRepository: [Nombre]Repository;

  beforeEach(() => {
    mockRepository = { metodo: vi.fn() } as any;
    viewModel = new [Nombre]ViewModel(mockRepository);
  });

  afterEach(() => viewModel.destroy());

  it('should [caso exitoso]', ...)
  it('should handle errors', ...)
  it('should handle loading state', ...)
});
```

---

## Lo que NO hacer

- No lógica de negocio en Views
- No acceder a Repositories directamente desde Views
- No crear Subjects públicos — siempre exponer `.asObservable()`
- No suscribirse sin `takeUntil(this.destroyed$)` en ViewModels
- No hardcodear colores, URLs ni strings de configuración
- No usar `var` ni `any`
- No usar HTML nativo cuando existe componente MUI equivalente
- No renderizar HTML sin sanitizar con DOMPurify
- No verificar firma JWT en frontend
