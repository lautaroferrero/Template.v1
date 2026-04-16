# CVUCollectPrueba.v2 — Contexto Backend

## Proyectos involucrados

- **CVUCollectPrueba.v2.IA.API** → Controllers, Middlewares, Program.cs
- **CVUCollectPrueba.v2.IA.Application** → Services, DTOs, Interfaces
- **CVUCollectPrueba.v2.IA.Domain** → Entities, Enums, reglas de negocio puras
- **CVUCollectPrueba.v2.IA.Infrastructure** → Repositories, DbContext, Migrations
- **CVUCollectPrueba.v2.IA.Tests** → Test unitarios

---

## Stack

C# .NET 10, ASP.NET Core Web API, Entity Framework Core, SQL Server

---

## Namespaces

Respetar siempre el patrón: `CVUCollectPrueba.v2.IA.[Proyecto].[Carpeta]`
Ejemplo: `CVUCollectPrueba.v2.IA.Application.Services.ClienteService`

---

## Arquitectura — reglas estrictas

- **Controllers:** solo reciben request, llaman al service, retornan response. Sin lógica.
- **Services:** toda la lógica de negocio. Nunca acceden al DbContext directamente.
- **Repositories:** único punto de acceso a la BD. Un repo por entidad de dominio.
- **Domain:** cero dependencias externas. Solo C# puro.

---

## Convenciones C#

- Controllers en plural: `ClientesController`, `CuentasController`
- DTOs separados: `ClienteRequestDto` / `ClienteResponseDto`
- Retorno de endpoints: siempre `ActionResult<T>`
- Errores: try/catch en controller, nunca en service
- Sin AutoMapper — mapeo manual explícito en services
- Sin `Console.WriteLine` — usar `ILogger<T>`
- Connection strings siempre en `appsettings.json`, nunca hardcodeados
- No usar `var` cuando el tipo no es evidente

---

## Base de datos — SQL Server

- Motor: SQL Server
- EF Core con autenticación SQL nativa
- Connection string en `appsettings.Development.json` (nunca hardcodeado)
- Módulos disponibles en el esquema: **SEGURIDAD** → usuarios, roles, permisos, login

### Migraciones

Las migraciones se corren desde la carpeta Infrastructure:

`dotnet ef migrations add NombreMigracion --startup-project ../CVUCollectPrueba.v2.IA.API`

### Convención de nombres EF Core → SQL

Los nombres de entidades en C# son PascalCase pero mapean a tablas en UPPERCASE.
Usar atributos `[Table("EJEMPLOTABLA")]` y `[Column("NombreColumna")]` respetando los nombres exactos del esquema.

### Consulta del esquema — Windows

El esquema completo está en `docs/db/schema.json`. **No leer el archivo completo.**
Usar siempre `query_schema.py` para obtener solo las tablas relevantes:

- Por módulo completo: `python docs/db/query_schema.py --modulo [NOMBRE_MODULO]`
- Por tablas específicas: `python docs/db/query_schema.py --tablas [TABLA_1] [TABLA_2]`
- Búsqueda libre: `python docs/db/query_schema.py --buscar "texto a buscar"`
- Sin campos (solo metadata): `python docs/db/query_schema.py --modulo CUENTAS --sin-campos`
- Guardado a archivo: `python docs/db/query_schema.py --modulo CUENTAS --output context_cuentas.json`

### Consulta del esquema — MacOS

El esquema completo está en `docs/db/schema.json`. **No leer el archivo completo.**
Usar siempre `query_schema.py` para obtener solo las tablas relevantes:

- Por módulo completo: `python3 docs/db/query_schema.py --modulo [NOMBRE_MODULO]`
- Por tablas específicas: `python3 docs/db/query_schema.py --tablas [TABLA_1] [TABLA_2]`
- Búsqueda libre: `python3 docs/db/query_schema.py --buscar "texto a buscar"`
- Sin campos (solo metadata): `python3 docs/db/query_schema.py --modulo CUENTAS --sin-campos`
- Guardado a archivo: `python3 docs/db/query_schema.py --modulo CUENTAS --output context_cuentas.json`

### Regla para Repositories

Antes de escribir o modificar cualquier Repository o Entity:

1. Correr `query_schema.py` con el módulo o tablas involucradas
2. Revisar tipos de datos exactos (NUMERIC, VARCHAR lengths, etc.)
3. Respetar nombres de columnas tal cual están en el JSON (son case-sensitive en EF)
4. Si una columna figura como `es_fk: true`, modelar siempre la navigation property

---

## Seguridad — HASHING

Para cualquier funcionalidad que implique almacenamiento o verificación de contraseñas u otros datos sensibles:
- Utilizar **Argon2id** como algoritmo de hashing (estándar obligatorio del proyecto)
- Configuración mínima requerida:
  - Algoritmo: Argon2id
  - Memory: 65536 KB (64 MB)
  - Time: 3
  - Threads: 1
- Nunca almacenar contraseñas en texto plano
- Nunca usar algoritmos inseguros (MD5, SHA1, SHA256 sin salt)
- Siempre generar salt automáticamente (provisto por la librería utilizada)
- El hashing debe ejecutarse en la capa de **Application (Services)**, nunca en Controllers ni Repositories
- La validación de contraseña debe realizarse usando el método seguro del algoritmo (no comparación manual)

---

## Testing

Todos los módulos deben contar con tests unitarios. Los tests se almacenan en CVUCollectPrueba.v2.IA.Tests.

### Stack de testing

- Framework: **xUnit**
- Mocking: **Moq**
- Assertions: **FluentAssertions**

### Reglas

- Crear un archivo de test por cada Service
- No testear Controllers ni Repositories directamente
- Mockear siempre las dependencias (Repositories, servicios externos, etc.)
- Cubrir al menos:
  - Casos exitosos
  - Casos de error
  - Casos borde (inputs inválidos, nulls, etc.)
- No acceder a base de datos real en tests unitarios
- Usar FluentAssertions para mejorar la legibilidad de las validaciones

### Estructura sugerida

- `[NombreServicio]Tests.cs`

---

## Stored Procedures y Funciones SQL

Los fuentes SQL están en rutas relativas desde la raíz de la solución:

- Procedures: `...\Schema\SQL\Procedures\`
- Funciones: `...\Schema\SQL\Functions\`

Antes de integrar cualquier SP en un Repository, leer el archivo `.sql` correspondiente para entender parámetros de entrada/salida y la lógica de negocio relevante.

Convención para ejecutar SPs desde EF Core en Infrastructure:

- Usar `Database.ExecuteSqlRawAsync()` para SPs que no retornan filas
- Usar `Database.SqlQueryRaw<T>()` para SPs que retornan un resultado
- Nunca reescribir la lógica del SP en C# — consumirlo tal cual está

---

## Lo que NO hacer

- No lógica en controllers
- No queries directas fuera de Infrastructure
- No AutoMapper
- No hardcodear strings de conexión
- No usar `var` cuando el tipo no es evidente
