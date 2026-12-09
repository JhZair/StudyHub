# StudyHub

Plataforma web donde los estudiantes universitarios practican con simulacros de examen por curso y comparten recursos de estudio.

* **Aplicación publicada:** <https://studyhubfrontend-5pmm.onrender.com>
* **Curso:** Ingeniería de Software II
* **Universidad:** Universidad Católica San Pablo (2026)
* **Docente:** DSc. Edgar Sarmiento Calisaya

---

## Índice

1. [Equipo](#1-equipo)
2. [Propósito](#2-propósito)
3. [Funcionalidades](#3-funcionalidades)
4. [Modelo de dominio](#4-modelo-de-dominio)
5. [Arquitectura](#5-arquitectura)
6. [Módulos y servicios REST](#6-módulos-y-servicios-rest)
7. [Pipeline CI/CD](#7-pipeline-cicd)
8. [Cómo ejecutar el proyecto](#8-cómo-ejecutar-el-proyecto)
9. [Gestión del proyecto](#9-gestión-del-proyecto)

---

## 1. Equipo

**Nombre del equipo:** Equipo StudyHub

| Integrante | Usuario de GitHub | Módulos a cargo |
| :--- | :--- | :--- |
| John Zair Oros Perez | JhZair | Usuario, infraestructura de pruebas, pipeline CI/CD |
| Leonardo André Loayza Paucar | Leo / leonardo | Recurso, seguridad del servidor, simulacro (puntajes) |
| Mauricio Jerson Payehuanca Diaz | pdmauricio | Simulacro y curso, despliegue con Docker |

---

## 2. Propósito

Los estudiantes preparan sus exámenes con material disperso y sin forma de medir su avance. StudyHub reúne en un solo lugar:

* Simulacros por curso con registro de puntaje;
* Un modo de práctica rápida;
* Material de estudio que comparten los propios estudiantes.

El proyecto se evolucionó en este curso aplicando **DDD**, **Clean Code**, **SOLID** y **TDD**, y se automatizó con un pipeline de integración y despliegue continuo en Jenkins.

---

## 3. Funcionalidades

```mermaid
flowchart LR
    E((Estudiante))
    V((Visitante))

    V --> UC1[Registrarse]
    V --> UC2[Iniciar sesión]
    E --> UC3[Rendir simulacro por curso]
    E --> UC4[Jugar trivia]
    E --> UC5[Consultar sus puntajes]
    E --> UC6[Subir recurso de estudio]
    E --> UC7[Descargar recursos]
    E --> UC8[Ver su perfil]
    E --> UC9[Explorar el grafo de cursos]
    E --> UC10[Cerrar sesión]

    UC3 -. incluye .-> UC11[Guardar puntaje]
```

| Funcionalidad | Ruta | Descripción |
| :--- | :--- | :--- |
| **Registro** | `/signup` | Crea una cuenta con nombre, correo, contraseña y universidad. La contraseña se guarda cifrada con bcrypt. |
| **Inicio de sesión** | `/login` | Valida las credenciales y abre una sesión en el servidor. |
| **Simulacros por curso** | `/simulacros`, `/simulacros/:curso` | Exámenes de práctica con un banco de preguntas de 16 cursos; al terminar se guarda el puntaje. |
| **Trivia** | `/simulacros/trivia` | Práctica rápida con preguntas mezcladas. |
| **Recursos de estudio** | `/recursos` | Lista los recursos y permite subir archivos asociados a un curso. |
| **Perfil** | `/perfil` | Datos de la cuenta e historial de puntajes. |
| **Grafo de cursos** | `/grafo` | Visualización RDF de los cursos y sus relaciones. |

---

## 4. Modelo de dominio

```mermaid
classDiagram
    class Usuario {
        +id_usuario
        +nombre
        +email
        +password
        +universidad
        +fecha_registro
        +ultimo_acceso
    }

    class Curso {
        +id_curso
        +nombre
        +area
    }

    class Recurso {
        +id
        +titulo
        +descripcion
        +url
        +fecha_creacion
        +id_curso
        +id_usuario
    }

    class Simulacro {
        +id_examen
        +duracion
        +preguntas
        +puntaje
        +fecha_realizacion
        +id_curso
        +id_usuario
    }

    Usuario "1" --> "*" Recurso : sube
    Usuario "1" --> "*" Simulacro : rinde
    Curso "1" --> "*" Recurso : agrupa
    Curso "1" --> "*" Simulacro : evalúa
```

Cada entidad valida sus reglas de negocio (invariantes) en su constructor y lanza un error si los datos no son válidos.

| Módulo | Entidad | Contrato de repositorio |
| :--- | :--- | :--- |
| `usuario` | `Usuario` | `IUsuarioRepository` |
| `curso` | `Curso` | `ICursoRepository` |
| `recurso` | `Recurso` | `IRecursoRepository` |
| `simulacro` | `Simulacro` | `ISimulacroRepository` |

---

## 5. Arquitectura

**Patrón:** MVC + módulos por dominio (DDD) + capas.

```mermaid
flowchart LR
    FE["Frontend<br/>React 19+ Vite"] -->|REST / JSON| BE

    subgraph BE ["Backend Node.js + Express 5"]
        direction TB
        C[Controller<br/>rutas HTTP] --> S[Service<br/>lógica de aplicación]
        S --> R[Repository<br/>SQL con mysql2]
        S --> M[model<br/>entidad + contrato]
        R -. implementa .-> M
        R --> DB[(MySQL 8)]
    end
```

### Diagrama de paquetes

```mermaid
flowchart TB
    subgraph backend_src["backend/src"]
        direction LR
        subgraph usuario["usuario"]
            U1[AuthController] --> U2[UsuarioService]
            U2 --> U3[UsuarioRepository]
            U2 --> U4["model: Usuario, IUsuarioRepository"]
        end

        subgraph curso["curso"]
            C1[CursoController] --> C2[CursoService]
            C2 --> C3[CursoRepository]
            C2 --> C4["model: Curso, ICursoRepository"]
        end

        subgraph recurso["recurso"]
            R1[RecursoController] --> R2[RecursoService]
            R2 --> R3[RecursoRepository]
            R2 --> R4["model: Recurso, IRecursoRepository"]
            R1 --> R5[uploadConfig]
        end

        subgraph simulacro["simulacro"]
            S1[SimulacroController] --> S2[SimulacroService]
            S2 --> S3[SimulacroRepository]
            S2 --> S4["model: Simulacro, ISimulacroRepository"]
        end
    end

    subgraph shared["shared"]
        SH[manejadorErrores]
    end

    subgraph config["config"]
        CF[database]
    end
```

### Prácticas de desarrollo

| Práctica | Cómo se aplica |
| :--- | :--- |
| **DDD** | Un módulo por dominio con su entidad, contrato de repositorio, servicio y controlador (`backend/src/<módulo>`). |
| **SOLID: inversión de dependencias** | `backend/index.js` crea cada repositorio y lo inyecta en su servicio; el servicio depende del contrato, no de MySQL. |
| **SOLID: responsabilidad única** | Controller (HTTP), Service (lógica), Repository (SQL) y model (reglas) separados; la subida de archivos vive en `uploadConfig.js`. |
| **Clean Code** | Errores HTTP centralizados en `shared/manejadorErrores.js`, métodos validadores pequeños, sin código muerto. |
| **Estilo y convenciones** | ESLint (`eslint.config.js`) en frontend y backend; commits con formato `tipo (módulo): descripción. Fix #N`. |
| **TDD** | Las pruebas se escribieron antes del refactor (Práctica 07); los bugs se corrigieron con una prueba que falla primero. |

---

## 6. Módulos y servicios REST

La especificación completa está en formato OpenAPI en `docs/api/openapi.yaml`. Con el backend levantado, Swagger UI está en `http://localhost:3000/api-docs`.

| Módulo | Propósito | Método y URL | Parámetros | Respuestas |
| :--- | :--- | :--- | :--- | :--- |
| **Auth** | Autenticación y sesión | `POST /api/auth/signup` | `nombre`, `email`, `password`, `universidad` | 200, 400 |
| | | `POST /api/auth/login` | `email`, `password` | 200, 400, 401 |
| | | `GET /api/auth/perfil` | cookie de sesión | 200, 401 |
| | | `POST /api/auth/logout` | cookie de sesión | 200 |
| **Usuario** | Gestión de usuarios | `GET /api/usuarios` | | 200 |
| | | `POST /api/usuarios` | `nombre`, `email`, `password`, `universidad` | 201, 400 |
| **Curso** | Catálogo de cursos | `GET /api/cursos` | | 200 |
| | | `POST /api/cursos` | `nombre`, `area` | 201, 400 |
| **Recurso** | Material de estudio | `GET /api/recursos` | | 200 |
| | | `POST /api/recursos` | multipart: `titulo`, `descripcion`, `id_curso`, `id_usuario`, `archivo` | 201, 400 |
| **Simulacro** | Exámenes y puntajes | `GET /api/simulacros` | | 200 |
| | | `POST /api/simulacros` | `duracion`, `preguntas`, `puntaje`, `id_curso`, `id_usuario` | 201, 400 |
| | | `POST /api/simulacros/puntajes/guardar` | `id_usuario`, `id_simulacro`, `puntaje` | 201, 400 |
| | | `GET /api/simulacros/puntajes/usuario/:id` | `id` | 200, 400 |
| **Metadatos** | Grafo de cursos | `GET /rdf` | | 200 (RDF/XML) |

---

## 7. Pipeline CI/CD

El pipeline está definido como código en `Jenkinsfile`. Jenkins consulta el repositorio cada 2 minutos (`pollSCM`) y lo ejecuta automáticamente con cada commit en `development`.

```mermaid
flowchart LR
    A[Commit en development] --> B[Construcción]
    B --> C[SonarQube]
    C --> D[Unitarias]
    D --> E[Despliegue Docker]
    E --> F[Selenium]
    F --> G[API Newman]
    G --> H[JMeter]
    H --> I[OWASP ZAP]
    I --> J[Gestión de issues]
```

| Etapa | Herramienta | Qué hace | Estado |
| :--- | :--- | :--- | :--- |
| **Construcción automática** | npm + Vite | `npm ci` en frontend y backend, lint con ESLint, `vite build` y archiva `dist/` | Implementada |
| **Análisis estático** | SonarQube | Genera la cobertura con Jest y envía el análisis con `sonar-scanner` | Implementada |
| **Pruebas unitarias** | Jest + Vitest | Pruebas del backend con mocks de los repositorios y del frontend con Testing Library | Implementada |
| **Despliegue** | Docker Compose | Levanta MySQL 8, el backend (3000) y el frontend con Nginx (5173) | Implementada |
| **Pruebas funcionales** | Selenium WebDriver + Jest | 29 casos de caja negra contra la app desplegada (`e2e/`) | Implementada |
| **Pruebas de API** | Postman + Newman | Códigos HTTP, tiempos de respuesta y valores de negocio (`docs/api/`) | Implementada |
| **Pruebas de rendimiento** | Apache JMeter | Plan `perf/StudyHub-CI.jmx` en modo consola, con reporte HTML | Implementada |
| **Pruebas de seguridad** | OWASP ZAP | Escaneo baseline en Docker, con reporte HTML | Implementada |
| **Gestión de issues** | GitHub Issues + Projects | Commits vinculados con `Fix #N`; si el pipeline falla, crea un issue que notifica al equipo | Implementada |

> Los reportes de cada ejecución se archivan en Jenkins como artefactos.

---

## 8. Cómo ejecutar el proyecto

### Con Docker

```bash
docker compose up -d --build
```

* **Frontend:** `http://localhost:5173`
* **Backend:** `http://localhost:3000`
* **Swagger:** `http://localhost:3000/api-docs`

### En local

```bash
# Backend (requiere MySQL y backend/.env, ver backend/.env.example)
cd backend && npm install && npm start

# Frontend
npm install && npm run dev
```

### Pruebas

```bash
cd backend && npm test         # unitarias del backend (Jest)
cd backend && npm run coverage # con cobertura
npm run test:unit              # unitarias del frontend (Vitest)
npm run lint                   # ESLint
cd e2e && npm test             # funcionales (Selenium), con la app levantada
```

---

## 9. Gestión del proyecto

* **Ramas (GitFlow):** `main` $\leftarrow$ `development` $\leftarrow$ `feature/*`. Las features se integran en `development` y las versiones en `main` mediante pull request.
* **Tablero Kanban (GitHub Projects):** Columnas `TO-DO`, `CURRENT ITERATION`, `IN PROGRESS`, `FIX VALIDATION`, `DONE`.
* **Tipos de tareas (etiquetas):**
  * **Nuevos requisitos:** `enhancement`
  * **Mejoras y refactorizaciones:** `code smell`
  * **Correcciones:** `bug`, `vulnerability`
* **Trazabilidad:** Cada commit termina con `Fix #N` y cierra su issue al integrarse en `main`.
* **Releases:** [v1.0.0](https://github.com/JhZair/StudyHub/releases/tag/v1.0.0)
