# CVUCollectTemplate — Documentación del Template

## Índice

1. [Descripción general](#descripción-general)
2. [Estructura del proyecto](#estructura-del-proyecto)
3. [Backend (.NET 10)](#backend-net-10)
   - [Arquitectura en capas](#arquitectura-en-capas)
   - [Domain](#domain)
   - [Application](#application)
   - [Infrastructure](#infrastructure)
   - [API](#api)
   - [Tests](#tests)
   - [Convenciones y decisiones técnicas](#convenciones-y-decisiones-técnicas)
4. [Frontend (React + TypeScript MVVM-C)](#frontend-react--typescript-mvvm-c)
   - [Arquitectura MVVM-C](#arquitectura-mvvm-c)
   - [Estructura de carpetas](#estructura-de-carpetas)
   - [Configuración](#configuración)
   - [Patrones clave](#patrones-clave)
5. [Base de datos y esquema](#base-de-datos-y-esquema)
6. [Cómo usar este template](#cómo-usar-este-template)
7. [Dependencias y versiones](#dependencias-y-versiones)

---

## Descripción general

Este template provee la estructura base y funcional para proyectos de tipo **CVUCollect**. Incluye:

- Backend en **.NET 10** con arquitectura en capas (Domain / Application / Infrastructure / API)
- Frontend en **React 19 + TypeScript** con patrón **MVVM-C** y RxJS
- Suite de tests para ambas capas
- Herramienta de consulta de esquema de base de datos

El objetivo es que cada nuevo proyecto parta de este esqueleto sin necesidad de configurar desde cero autenticación JWT, hashing de contraseñas, EF Core, estructura de capas ni el patrón MVVM-C en el frontend.

---

## Estructura del proyecto

```
CVUCollectTemplate/
├── CVUCollectTemplate.IA.slnx              # Solución .NET 10 (formato .slnx)
├── CVUCollectTemplate.IA.API/              # Capa de presentación / entrada HTTP
├── CVUCollectTemplate.IA.Application/     # Lógica de negocio e interfaces
├── CVUCollectTemplate.IA.Domain/          # Entidades y enums del dominio
├── CVUCollectTemplate.IA.Infrastructure/  # EF Core, repositorios, DI
├── CVUCollectTemplate.IA.Tests/           # Tests unitarios (xUnit)
├── CVUCollectTemplate.IA.Web/             # Frontend React + TypeScript
├── docs/
│   └── db/
│       ├── schema.json                    # Esquema de base de datos (JSON)
│       └── query_schema.py                # Script de consulta del esquema
└── Schema/
    └── SQL/
        ├── Procedures/                    # Stored procedures SQL
        └── Functions/                     # Funciones SQL
```

> **Nota:** La solución usa el formato `.slnx` introducido en .NET 10, que reemplaza al `.sln` clásico con un XML más limpio y sin GUIDs.

---

## Backend (.NET 10)

### Arquitectura en capas

Las dependencias entre proyectos siguen una dirección estricta (flechas = "referencia a"):

```
API  ──────────────────────────────────────────►  Application
API  ──────────────────────────────────────────►  Infrastructure
Infrastructure  ───────────────────────────────►  Application
Infrastructure  ───────────────────────────────►  Domain
Application  ──────────────────────────────────►  Domain
Tests  ────────────────────────────────────────►  Application
```

**Domain no depende de ninguna capa.** Infrastructure no es referenciada directamente desde Application; solo la API la incluye y la registra vía inyección de dependencias.

---

### Domain

**Ruta:** `CVUCollectTemplate.IA.Domain/`

Contiene exclusivamente entidades del dominio y enums. Sin dependencias externas.

#### `Entities/BaseEntity.cs`

Clase base abstracta que deben heredar todas las entidades:

```csharp
public abstract class BaseEntity
{
    public int Id { get; set; }
    public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;
    public DateTime? FechaModificacion { get; set; }
}
```

#### `Enums/`

Carpeta vacía destinada a enumeraciones del dominio. Se populará por módulo.

---

### Application

**Ruta:** `CVUCollectTemplate.IA.Application/`

Contiene interfaces, DTOs y servicios de aplicación. No conoce EF Core ni ningún detalle de infraestructura.

#### `Interfaces/Repositories/IBaseRepository.cs`

Contrato genérico de repositorio CRUD:

```csharp
public interface IBaseRepository<T> where T : BaseEntity
{
    Task<T?> GetByIdAsync(int id);
    Task<IEnumerable<T>> GetAllAsync();
    Task<T> AddAsync(T entity);
    Task UpdateAsync(T entity);
    Task DeleteAsync(int id);
}
```

#### `Interfaces/Services/IPasswordHasherService.cs`

```csharp
public interface IPasswordHasherService
{
    string Hash(string plainText);
    bool Verify(string plainText, string hash);
}
```

#### `Services/PasswordHasherService.cs`

Implementación con **Argon2id** (`Isopoh.Cryptography.Argon2`):

| Parámetro | Valor |
|---|---|
| Algoritmo | Argon2id (`HybridAddressing`) |
| MemoryCost | 65 536 KB |
| TimeCost | 3 iteraciones |
| Lanes/Threads | 1 |
| HashLength | 32 bytes |
| Salt | Aleatorio (16 bytes vía `RandomNumberGenerator`) |

El hash resultante es una cadena codificada en formato PHC string que incluye el salt; puede verificarse sin almacenar el salt por separado.

#### `DTOs/`

Carpeta vacía destinada a los DTOs de entrada/salida. Se populará por módulo.

---

### Infrastructure

**Ruta:** `CVUCollectTemplate.IA.Infrastructure/`

Implementa los contratos definidos en Application usando EF Core y SQL Server.

#### `Data/AppDbContext.cs`

- Hereda de `DbContext`
- Constructor recibe `DbContextOptions<AppDbContext>`
- `OnModelCreating` incluye ejemplo comentado de schema por defecto (`SEGURIDAD`)
- Convención global para nombres de columna en UPPERCASE

#### `Repositories/BaseRepository.cs`

Implementación genérica de `IBaseRepository<T>`:

```csharp
public class BaseRepository<T> : IBaseRepository<T> where T : BaseEntity
{
    private readonly AppDbContext _context;
    // GetByIdAsync → FindAsync
    // GetAllAsync → ToListAsync
    // AddAsync → context.AddAsync + SaveChangesAsync
    // UpdateAsync → context.Update + SaveChangesAsync
    // DeleteAsync → FindAsync + context.Remove + SaveChangesAsync
}
```

#### `DependencyInjection.cs`

Extension method que registra todos los servicios de infraestructura:

```csharp
public static IServiceCollection AddInfrastructure(
    this IServiceCollection services, IConfiguration configuration)
{
    services.AddDbContext<AppDbContext>(options =>
        options.UseSqlServer(configuration.GetConnectionString("DefaultConnection")));

    services.AddScoped<IPasswordHasherService, PasswordHasherService>();
    return services;
}
```

Se llama desde `Program.cs` con una sola línea: `builder.Services.AddInfrastructure(builder.Configuration)`.

---

### API

**Ruta:** `CVUCollectTemplate.IA.API/`

Punto de entrada HTTP de la aplicación.

#### `Program.cs`

Configura en orden:

1. **Serilog** — logger estructurado, lee configuración desde `appsettings.json`
2. **Infrastructure** — llama `AddInfrastructure(config)` para registrar EF Core y servicios
3. **JWT Bearer** — autenticación con validación de Issuer, Audience, Lifetime y firma
4. **CORS** — política `AllowFrontend`, orígenes configurables en `appsettings.json`
5. **Controllers + Swagger** — Swashbuckle.AspNetCore (paquete agregado explícitamente en .NET 10)

Middleware en orden de ejecución:

```
Swagger UI (solo Development)
→ SerilogRequestLogging
→ CORS
→ Authentication
→ Authorization
→ MapControllers
```

#### `appsettings.json`

```json
{
  "Serilog": {
    "MinimumLevel": { "Default": "Information", "Override": { "Microsoft": "Warning" } },
    "WriteTo": [{ "Name": "Console" }, { "Name": "File", "Args": { "path": "logs/log-.txt", "rollingInterval": "Day" } }]
  },
  "Jwt": {
    "Key": "",
    "Issuer": "",
    "Audience": "",
    "ExpirationMinutes": 60
  },
  "Cors": {
    "AllowedOrigins": []
  },
  "AllowedHosts": "*"
}
```

#### `appsettings.Development.json`

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=.;Database=CVUCollect;User Id=sa;Password=;TrustServerCertificate=True"
  },
  "Jwt": {
    "Key": "dev-secret-key-min-32-chars-required!",
    "Issuer": "CVUCollectTemplate",
    "Audience": "CVUCollectTemplate"
  },
  "Cors": {
    "AllowedOrigins": ["http://localhost:5173"]
  }
}
```

#### `Controllers/ExampleController.cs`

Controlador de ejemplo comentado que ilustra el patrón estándar:

```csharp
[ApiController]
[Route("api/[controller]")]
// [Authorize]
public class ExampleController : ControllerBase
{
    // Constructor con servicio inyectado
    // [HttpGet] → llama service → ActionResult<T> con try/catch
}
```

---

### Tests

**Ruta:** `CVUCollectTemplate.IA.Tests/`

Stack: **xUnit** + **Moq** + **FluentAssertions**

#### `Services/PasswordHasherServiceTests.cs`

8 tests que verifican la implementación real de Argon2id (sin mocks):

| Test | Verifica |
|---|---|
| `Hash_ReturnsNonEmptyString` | El hash no es vacío |
| `Hash_TwoCallsSameInput_ReturnDifferentHashes` | Cada hash es único (salt aleatorio) |
| `Hash_ReturnsValidPhcString` | El formato PHC es correcto (`$argon2id$`) |
| `Verify_CorrectPassword_ReturnsTrue` | Verifica contraseña correcta |
| `Verify_WrongPassword_ReturnsFalse` | Rechaza contraseña incorrecta |
| `Verify_EmptyPassword_ReturnsFalse` | Maneja contraseña vacía |
| `Hash_EmptyString_ReturnsHash` | Hashea cadena vacía sin lanzar excepción |
| `Hash_WhitespaceString_ReturnsHash` | Hashea espacios en blanco |

#### `Services/ExampleServiceTests.cs`

Clase de ejemplo con estructura xUnit + Moq + FluentAssertions para que sirva de guía al crear nuevos tests de servicio.

---

### Convenciones y decisiones técnicas

| Decisión | Motivo |
|---|---|
| Formato `.slnx` | Estándar en .NET 10; sin GUIDs, más legible |
| `Argon2Type.HybridAddressing` | Corresponde a Argon2id (la variante recomendada). `DataIndependentAddressing` es Argon2i |
| Salt explícito via `RandomNumberGenerator` | La API de Isopoh requiere que el caller provea el salt; sin esto todos los hashes serían iguales |
| `Swashbuckle.AspNetCore` agregado explícito | .NET 10 usa `AddOpenApi()`/`MapOpenApi()` en el scaffold. Para usar Swagger UI se necesita el paquete Swashbuckle |
| Connection string solo en `Development.json` | `appsettings.json` no debe contener credenciales; solo la config de entorno las provee |

---

## Frontend (React + TypeScript MVVM-C)

**Ruta:** `CVUCollectTemplate.IA.Web/`

### Arquitectura MVVM-C

El patrón MVVM-C (Model–ViewModel–View–Coordinator) organiza la app en capas con responsabilidades claras:

```
Coordinator  ─── gestiona navegación entre pantallas
     │
   View  ──────── componente React "dumb" (solo presenta)
     │
 ViewModel  ────── lógica de presentación, estado reactivo (RxJS)
     │
  Model  ─────────── servicios HTTP (Axios), entidades, repositorios
```

- **Views** son componentes React funcionales que no contienen lógica de negocio.
- **ViewModels** exponen `BehaviorSubject`s que las Views suscriben vía `useObservable`.
- **Coordinators** manejan la navegación; la View llama métodos del Coordinator para transicionar.
- **Models** son clases TypeScript puras con llamadas HTTP a través de Axios.

### Estructura de carpetas

```
src/
├── config/
│   ├── api.config.ts        # Base URL, timeout
│   ├── security.config.ts   # Claves JWT en localStorage, headers de seguridad
│   ├── theme.config.ts      # Tema MUI (paleta, tipografía)
│   └── constants.ts         # Constantes globales
├── models/
│   ├── entities/            # Tipos/interfaces que mapean respuestas de la API
│   ├── repositories/        # Abstracción de acceso a datos (opcional)
│   └── services/
│       └── AuthService.ts   # Axios + interceptores JWT
├── viewmodels/
│   └── base/
│       └── BaseViewModel.ts # Clase base con loading$, error$, destroyed$
├── views/
│   ├── components/          # Componentes reutilizables
│   ├── layouts/             # Layouts de página
│   └── screens/             # Pantallas completas (una por ruta)
├── coordinators/
│   ├── base/
│   │   └── BaseCoordinator.ts
│   └── AppCoordinator.tsx   # Coordinator raíz con React Router
├── hooks/
│   ├── useViewModel.ts      # Instancia y destruye el VM con useEffect
│   ├── useObservable.ts     # Suscribe a un Observable y retorna el valor actual
│   └── useCoordinator.ts    # Accede al Coordinator vía Context
├── utils/
│   ├── helpers/
│   └── rx-operators/        # Operadores RxJS reutilizables
├── test/
│   └── setup.ts             # import '@testing-library/jest-dom'
└── App.tsx                  # ThemeProvider + AppCoordinator
```

### Configuración

#### `tsconfig.json`

- `target: "ES2020"`, `strict: true`, `noImplicitAny: true`
- `"types": ["vite/client"]` para que `import.meta.env` esté tipado
- Path aliases configurados:

| Alias | Ruta |
|---|---|
| `@models/*` | `src/models/*` |
| `@viewmodels/*` | `src/viewmodels/*` |
| `@views/*` | `src/views/*` |
| `@coordinators/*` | `src/coordinators/*` |
| `@services/*` | `src/models/services/*` |
| `@utils/*` | `src/utils/*` |
| `@hooks/*` | `src/hooks/*` |
| `@config/*` | `src/config/*` |

#### Separación de `vite.config.ts` y `vitest.config.ts`

Se usan dos archivos de configuración separados para evitar conflictos de tipos entre la versión de Vite instalada y la versión de Vite que bundlea Vitest internamente:

- `vite.config.ts` — solo configuración de build (importa de `vite`)
- `vitest.config.ts` — solo configuración de tests (importa de `vitest/config`), con `react() as never` para resolver el conflicto de tipos del plugin

### Patrones clave

#### BaseViewModel

Todos los ViewModels heredan de esta clase:

```typescript
export abstract class BaseViewModel {
  protected readonly destroyed$ = new Subject<void>();
  readonly loading$ = new BehaviorSubject<boolean>(false);
  readonly error$ = new BehaviorSubject<string | null>(null);

  protected setLoading(value: boolean): void { this.loading$.next(value); }
  protected setError(message: string | null): void { this.error$.next(message); }

  destroy(): void {
    this.destroyed$.next();
    this.destroyed$.complete();
    this.loading$.complete();
    this.error$.complete();
  }
}
```

Las suscripciones internas usan `takeUntil(this.destroyed$)` para limpiarse automáticamente al destruir el VM.

#### useViewModel

Hook que instancia un ViewModel y lo destruye al desmontar el componente:

```typescript
export function useViewModel<T extends BaseViewModel>(
  factory: () => T
): T {
  const [vm] = useState<T>(factory);
  useEffect(() => () => vm.destroy(), [vm]);
  return vm;
}
```

#### useObservable

Hook para suscribirse a cualquier Observable y obtener el valor actual:

```typescript
export function useObservable<T>(
  observable$: Observable<T>,
  initialValue: T
): T {
  const [value, setValue] = useState<T>(initialValue);
  useEffect(() => {
    const sub = observable$.subscribe(setValue);
    return () => sub.unsubscribe();
  }, [observable$]);
  return value;
}
```

#### AuthService

Servicio singleton que gestiona la sesión JWT:

- Instancia Axios con `baseURL` y `timeout` de `api.config.ts`
- **Interceptor de request:** inyecta el `Authorization: Bearer <token>` en cada llamada
- **Interceptor de response:** ante un 401, intenta refresh del token antes de reintentar
- Expone `currentUser$` como `BehaviorSubject` (estado del usuario logueado)
- `isTokenExpired()` verifica el claim `exp` con un buffer de 5 minutos

#### Seguridad frontend

- Tokens almacenados en `localStorage` con claves definidas en `security.config.ts`
- `DOMPurify` disponible para sanitizar HTML dinámico y prevenir XSS
- Headers de seguridad definidos en `security.config.ts` (`X-Content-Type-Options`, `X-Frame-Options`)

---

## Base de datos y esquema

### `docs/db/schema.json`

Archivo JSON que documenta la estructura de la base de datos por módulos:

```json
{
  "modules": {}
}
```

Se populará módulo por módulo durante el desarrollo.

### `docs/db/query_schema.py`

Script Python de consulta del esquema sin necesidad de cargar el JSON completo en memoria:

```bash
# Ver tablas de un módulo
python docs/db/query_schema.py --modulo SEGURIDAD

# Ver solo ciertas tablas
python docs/db/query_schema.py --modulo SEGURIDAD --tablas Usuarios Roles

# Buscar un término en el esquema
python docs/db/query_schema.py --buscar password

# Sin mostrar campos (solo nombres de tablas)
python docs/db/query_schema.py --modulo SEGURIDAD --sin-campos

# Exportar a archivo
python docs/db/query_schema.py --modulo SEGURIDAD --output salida.json
```

### `Schema/SQL/`

```
Schema/SQL/
├── Procedures/   # Stored procedures organizados por módulo
└── Functions/    # Funciones SQL
```

---

## Cómo usar este template

### Para un nuevo proyecto

1. **Copiar** el directorio completo con un nuevo nombre (ej. `MiNuevoProyecto`)
2. **Renombrar** todos los archivos, carpetas y referencias internas:
   ```bash
   # Reemplazar en contenido de archivos
   find . -type f \( -name "*.cs" -o -name "*.csproj" -o -name "*.slnx" -o -name "*.json" -o -name "*.ts" -o -name "*.tsx" \) \
     -exec sed -i 's/CVUCollectTemplate/MiNuevoProyecto/g' {} +

   # Renombrar archivos y carpetas
   # (manualmente o con script según el entorno)
   ```
3. **Configurar** `appsettings.Development.json` con la cadena de conexión real
4. **Completar** los valores de `Jwt:Key`, `Jwt:Issuer`, `Jwt:Audience`
5. **Crear la base de datos** y ejecutar la primera migración:
   ```bash
   cd CVUCollectTemplate.IA.Infrastructure
   dotnet ef migrations add InitialCreate --startup-project ../CVUCollectTemplate.IA.API
   dotnet ef database update --startup-project ../CVUCollectTemplate.IA.API
   ```
6. **Instalar dependencias frontend:**
   ```bash
   cd CVUCollectTemplate.IA.Web
   npm install
   ```
7. **Crear `.env`** a partir de `.env.example`:
   ```bash
   cp .env.example .env
   # Editar VITE_API_URL con la URL del backend
   ```

### Verificación inicial

```bash
# Backend
dotnet build CVUCollectTemplate.IA.slnx      # 0 errores, 0 warnings
dotnet test CVUCollectTemplate.IA.slnx        # 8/8 tests pasando

# Frontend
cd CVUCollectTemplate.IA.Web
npm run build                                  # build sin errores
npm run test                                   # tests pasando

# Esquema
python docs/db/query_schema.py --modulo TEST   # responde gracefully con schema vacío
```

### Agregar un nuevo módulo

**Backend:**
1. Crear entidad en `Domain/Entities/`
2. Crear DTOs en `Application/DTOs/`
3. Crear interfaz de servicio en `Application/Interfaces/Services/`
4. Crear implementación del servicio en `Application/Services/`
5. Crear repositorio concreto en `Infrastructure/Repositories/` (si necesita queries específicas)
6. Registrar en `Infrastructure/DependencyInjection.cs`
7. Crear controller en `API/Controllers/`
8. Agregar tests en `Tests/`

**Frontend:**
1. Crear entidad/tipo en `models/entities/`
2. Crear servicio HTTP en `models/services/`
3. Crear ViewModel en `viewmodels/` heredando `BaseViewModel`
4. Crear View (componente React) en `views/screens/`
5. Registrar ruta en `AppCoordinator.tsx`
6. Agregar tests del ViewModel en `viewmodels/<modulo>/__tests__/`

---

## Dependencias y versiones

### Backend

| Proyecto | Paquete | Versión |
|---|---|---|
| Todos | .NET | 10.0 |
| Application | `Isopoh.Cryptography.Argon2` | latest |
| Infrastructure | `Microsoft.EntityFrameworkCore.SqlServer` | latest |
| Infrastructure | `Microsoft.EntityFrameworkCore.Tools` | latest |
| API | `Microsoft.AspNetCore.Authentication.JwtBearer` | latest |
| API | `Swashbuckle.AspNetCore` | latest |
| API | `Serilog.AspNetCore` | latest |
| API | `Serilog.Sinks.Console` | latest |
| API | `Serilog.Sinks.File` | latest |
| Tests | `xunit` | latest |
| Tests | `Moq` | latest |
| Tests | `FluentAssertions` | latest |
| Tests | `Microsoft.NET.Test.Sdk` | latest |

### Frontend

| Paquete | Versión | Propósito |
|---|---|---|
| `react` + `react-dom` | ^19.0.0 | Framework UI |
| `react-router-dom` | ^7.1.1 | Routing |
| `rxjs` | ^7.8.1 | Estado reactivo |
| `@mui/material` | ^6.3.1 | Componentes UI |
| `@mui/icons-material` | ^6.3.1 | Iconos |
| `@emotion/react` + `@emotion/styled` | ^11.13.5 | CSS-in-JS (peer de MUI) |
| `axios` | ^1.7.9 | HTTP client |
| `react-hook-form` | ^7.54.2 | Formularios |
| `zod` | ^3.24.1 | Validación de esquemas |
| `@hookform/resolvers` | ^3.9.1 | Integración Zod + RHF |
| `jwt-decode` | ^4.0.0 | Decodificar JWT en cliente |
| `dompurify` | ^3.2.3 | Sanitización XSS |
| `vite` | ^6.0.5 | Build tool |
| `vitest` | ^2.1.8 | Test runner |
| `@testing-library/react` | ^16.1.0 | Testing de componentes |
| `happy-dom` | ^16.3.0 | DOM virtual para tests |
| `typescript` | ^5.7.2 | Tipado estático |
