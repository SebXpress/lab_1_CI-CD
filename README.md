# Sistema Bibliotecario

Laboratorio 01 de Construccion y Evolucion del Software: PostgreSQL en Docker y primer CRUD REST de Persona con NestJS y TypeORM.

## Avance

- Ramas de trabajo: `desarrollo`, `pruebas` y `master`.
- Esquema SQL versionado en `database/01_schema.sql`: `persona`, `usuario`, `rol` y `usuario_rol`.
- Conexion del backend a `biblioteca_db`, usuario `biblioteca`, puerto local `5434`.
- CRUD de Persona persistido en PostgreSQL, DTO validados y rutas con UUID.
- `synchronize: false`: TypeORM utiliza el esquema creado mediante SQL.
- El CRUD de Rol queda como el siguiente incremento propuesto por la guia; las tablas de Usuario y UsuarioRol aun no tienen API.

## Ejecutar el laboratorio

Desde la raiz del repositorio, crear `.env` a partir del ejemplo solo si aun no existe y establecer una contrasena local:

```powershell
Copy-Item .env.example .env
# Editar POSTGRES_PASSWORD en .env antes de iniciar PostgreSQL.
docker compose up -d
docker compose ps
```

Para una base nueva, importar el esquema una sola vez. Omitir este paso si las tablas ya existen:

```powershell
docker cp ./database/01_schema.sql biblioteca-postgres:/tmp/01_schema.sql
docker compose exec postgres psql -v ON_ERROR_STOP=1 -U biblioteca -d biblioteca_db -f /tmp/01_schema.sql
```

Iniciar NestJS desde `backend` para que encuentre el `.env` en la carpeta superior:

```powershell
cd backend
npm ci
npm run start:dev
```

API: `http://localhost:3000`. El `.env`, `node_modules`, `dist` y los archivos `*.tsbuildinfo` estan excluidos de Git.

## Archivos del CRUD

| Archivo en backend/src | Funcion |
| --- | --- |
| `app.module.ts` | Carga ConfigModule, conexion TypeORM y PersonaModule. |
| `persona/entities/persona.entity.ts` | Mapea columnas, UUID y restricciones de la tabla existente. |
| `persona/persona.module.ts` | Registra el repositorio con TypeOrmModule.forFeature. |
| `persona/persona.service.ts` | Ejecuta las operaciones de BD y responde 404 o 409 cuando corresponde. |
| `persona/persona.controller.ts` | Expone las rutas y valida los UUID con ParseUUIDPipe. |
| `persona/dto/create-persona.dto.ts` | Valida campos obligatorios, tipos, correo y longitudes. |
| `persona/dto/update-persona.dto.ts` | Hereda las reglas del alta con campos opcionales para PATCH. |
| `main.ts` | Activa ValidationPipe global, rechaza campos desconocidos y arranca HTTP. |

`telefono` permite `null`. Los campos obligatorios y `estado` no admiten `null`; `estado` es booleano y por defecto vale `true`. La identificacion es una cadena unica de hasta 20 caracteres, como en el SQL de la guia.

## Rutas

| Metodo | Ruta | Resultado |
| --- | --- | --- |
| POST | `/persona` | 201, persona creada con UUID. |
| GET | `/persona` | 200, lista de personas. |
| GET | `/persona/:id` | 200, persona consultada. |
| PATCH | `/persona/:id` | 200, persona actualizada parcialmente. |
| DELETE | `/persona/:id` | 200, confirmacion de eliminacion fisica. |

Datos invalidos o UUID mal formado: 400. Persona inexistente: 404. Identificacion duplicada o eliminacion bloqueada por un usuario relacionado: 409.

Ejemplo de alta desde una segunda terminal:

```powershell
$datos = @{
    nombres = 'Ana'
    apellidos = 'Perez'
    identificacion = '1720856433'
    correo = 'ana.prueba@example.com'
    telefono = '0991234567'
} | ConvertTo-Json

$persona = Invoke-RestMethod -Uri http://localhost:3000/persona -Method Post -ContentType 'application/json' -Body $datos
$id = $persona.id_persona
Invoke-RestMethod -Uri "http://localhost:3000/persona/$id" -Method Get
```

## Verificacion

Con NestJS funcionando, ejecutar desde la raiz en otra terminal:

```powershell
.\scripts\probar-persona.ps1
```

El script realiza 16 comprobaciones HTTP: crear, listar, consultar, actualizar, comprobar persistencia, rechazar identificacion duplicada, correo invalido, campos obligatorios ausentes, valores nulos no admitidos, booleanos incorrectos, propiedades desconocidas y UUID invalido; luego elimina el registro y comprueba los errores 404. Usa una identificacion aleatoria y limpia solo el registro de esa ejecucion.

Para las comprobaciones del backend, con PostgreSQL encendido:

```powershell
cd backend
npm run build
npm run lint
npm test -- --runInBand
npm run test:e2e -- --runInBand
```

Resultado comprobado el 1 de diciembre de 2026: compilacion y lint correctos, 7 pruebas unitarias, 1 prueba e2e y 16 comprobaciones HTTP correctas. Los datos temporales de las pruebas HTTP se eliminaron al finalizar.

## Guardar avances

Los cambios del laboratorio se publican en `desarrollo`:

```powershell
git status
git add README.md backend scripts .env.example .gitignore
git diff --cached --stat
git commit -m "feat(persona): implementar CRUD REST con PostgreSQL"
git push origin desarrollo
```

Consultar `git log --oneline` para ver los commits ya realizados. No es necesario repetir el commit si `git status` indica que no hay cambios.
