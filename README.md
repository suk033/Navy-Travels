# Navy Travels — V1

Primera versión del sitio web institucional de **Navy Travels**, una agencia de viajes y turismo ubicada en Miraflores, Lima. Esta entrega presenta la información principal de la agencia y permite iniciar una cotización mediante WhatsApp.

> **Versión actual:** `v1.0.0` — primera entrega funcional del frontend.

**Sitio desplegado:** https://suk033.github.io/Navy-Travels/

## Ver el proyecto

1. Cloná el repositorio:

   ```bash
   git clone https://github.com/suk033/Navy-Travels.git
   cd Navy-Travels
   ```

2. Iniciá un servidor local:

   ```bash
   python -m http.server 8000
   ```

3. Abrí [http://localhost:8000](http://localhost:8000) en el navegador.

También es posible abrir `index.html` directamente, aunque el servidor local representa mejor el funcionamiento de una publicación web.

## Ejecutar con Docker

El sitio se empaqueta en una imagen basada en **Nginx** (`nginx:1.27-alpine`). El archivo `.dockerignore` funciona como lista permitida: solo `index.html`, `styles.css`, `script.js` y `Navy-Travels/img/` entran en la imagen.

```bash
# Construir la imagen
docker build -t navy-travels .

# Ejecutar un contenedor en http://localhost:8080
docker run -d --name navy-1 -p 8080:80 navy-travels

# Verificar el estado (incluye healthcheck)
docker ps --filter name=navy
```

### Varias instancias

La misma imagen puede ejecutarse varias veces en puertos distintos:

```bash
docker run -d --name navy-2 -p 8081:80 navy-travels
docker stop navy-1          # la instancia del puerto 8081 sigue respondiendo
docker rm -f navy-1 navy-2  # limpiar
```

**Beneficios de Docker en este proyecto:**

- **Portabilidad:** la imagen incluye el servidor web y su configuración, por lo que el sitio se ejecuta igual en cualquier equipo con Docker, sin instalar Python ni Nginx.
- **Escalabilidad:** se pueden levantar varias instancias idénticas de la misma imagen, cada una en su propio puerto, y detener una sin afectar a las demás.
- **Reproducibilidad:** el CI construye y prueba exactamente la misma imagen que se ejecuta localmente.

## Base de datos y API de cotizaciones

Además del envío por WhatsApp, cada cotización puede registrarse en una base de datos **SQLite** mediante una API propia (`api/`), escrita en Node.js 24 sin dependencias externas (usa el módulo nativo `node:sqlite`).

### Ejecutar el sistema completo (sitio + API + base de datos)

```bash
cp .env.example .env        # definir ADMIN_TOKEN con un valor largo y aleatorio
docker compose up -d --build
```

| Servicio | Contenedor | Función |
|---|---|---|
| `web` | Nginx | Sirve el sitio en http://localhost:8080 y reenvía `/api/` a la API |
| `api` | Node.js 24 | Valida y guarda las cotizaciones en `/data/navy.db` |
| `navy-data` | Volumen Docker | Conserva la base de datos aunque el contenedor se reinicie |

Al enviar el formulario se abre WhatsApp como siempre y, además, la cotización queda registrada; el mensaje de estado muestra su número. En GitHub Pages no hay backend, por lo que ahí solo funciona el envío por WhatsApp.

### Endpoints

| Método y ruta | Acceso | Descripción |
|---|---|---|
| `GET /api/health` | Público | Estado de la API y de la base de datos |
| `POST /api/cotizaciones` | Público | Registra una cotización (JSON); responde `201` con el registro o `400` con los errores por campo |
| `GET /api/cotizaciones` | Token de administrador | Lista las cotizaciones, de la más reciente a la más antigua |
| `GET /api/cotizaciones/:id` | Token de administrador | Consulta una cotización |

Las cotizaciones contienen datos personales, por eso consultarlas requiere `Authorization: Bearer <ADMIN_TOKEN>`:

```bash
curl http://localhost:8080/api/cotizaciones -H "Authorization: Bearer $ADMIN_TOKEN"
```

La API valida los mismos campos que el formulario (servicio, nombre, WhatsApp, correo, destino, fecha desde hoy, de 1 a 99 pasajeros y comentario de hasta 1000 caracteres), limita el cuerpo a 10 KB y rechaza JSON mal formado o con una codificación distinta de UTF-8.

### Pruebas de la API

```bash
cd api
npm test
```

Las pruebas usan una base temporal y **solo datos sintéticos**.

## Funcionalidades de la V1

- Diseño adaptable para computadoras, tablets y celulares.
- Navegación responsive con menú móvil.
- Presentación institucional, misión y propuesta de valor.
- Catálogo visual de servicios y destinos.
- Datos de contacto y acceso directo a WhatsApp.
- Formulario de cotización con validaciones del lado del cliente.
- Mensaje de cotización preparado automáticamente para WhatsApp.
- Estructura semántica y estados de accesibilidad.

## Tecnologías

- HTML5
- CSS3
- JavaScript
- Docker + Nginx (contenedor)
- GitHub Actions (CI/CD) y GitHub Pages (hosting)

El sitio no requiere frameworks, dependencias ni proceso de compilación.

## Estructura

| Archivo | Responsabilidad |
|---|---|
| `index.html` | Contenido y estructura semántica del sitio |
| `styles.css` | Diseño visual, responsive y estados de accesibilidad |
| `script.js` | Navegación móvil, validaciones y cotización por WhatsApp |
| `Dockerfile` | Imagen Nginx que sirve el sitio, con healthcheck |
| `.dockerignore` | Lista permitida de archivos que entran en la imagen |
| `.github/workflows/ci-cd-navy-travels.yml` | Pipeline de CI/CD |
| `api/` | API de cotizaciones (Node.js + SQLite), su Dockerfile y sus pruebas |
| `docker-compose.yml` · `deploy/nginx.conf` | Sitio + API + volumen de datos, con Nginx como proxy de `/api/` |
| `.env.example` | Plantilla de la variable `ADMIN_TOKEN` |

## Arquitectura

```text
                       ┌──────────── docker compose ────────────┐
Navegador ──HTTP──▶    │ web: Nginx ──▶ index.html · styles.css · script.js
                       │      │ /api/                            │
                       │      ▼                                  │
                       │ api: Node.js 24 ──▶ SQLite (volumen navy-data)
                       └────────────────────────────────────────┘
    │
    └──▶ GitHub Pages (solo sitio estático) ◀── GitHub Actions (CD tras merge a main)
```

El menú, las validaciones del formulario y el mensaje de WhatsApp se ejecutan en el navegador. Con docker compose, la API valida y guarda cada cotización en SQLite. Las imágenes y fuentes se cargan desde Unsplash y Google Fonts, y la cotización se envía por WhatsApp.

## CI/CD

El workflow `.github/workflows/ci-cd-navy-travels.yml` se ejecuta en cada `push` y `pull_request` hacia `main`:

| Job | Cuándo | Qué hace |
|---|---|---|
| `CI — Validación del sitio` | push y PR | Levanta un servidor estático, verifica HTTP 200, sintaxis de `script.js` y que `styles.css` no esté vacío |
| `CI — Prueba de Docker` | push y PR | Construye la imagen, ejecuta el contenedor, verifica HTTP 200 y tipo de contenido de HTML, CSS y JS, toma una captura del sitio y sube logs y captura como artefacto `docker-results` |
| `CI — API y base de datos` | push y PR | Corre las pruebas de la API y levanta el stack con docker compose para registrar una cotización sintética, comprobar que consultar sin token devuelve `401` y verificar la fila en SQLite; sube los resultados como artefacto `api-results` |
| `CD — Despliegue a GitHub Pages` | solo push a `main` | Publica el sitio en la rama `gh-pages`; requiere que los tres jobs de CI terminen bien |

## Resultados de las pruebas

| Prueba | Resultado esperado |
|---|---|
| `GET /` en el contenedor | `200 text/html` |
| `GET /styles.css` | `200 text/css` |
| `GET /script.js` | `200 application/javascript` |
| Healthcheck del contenedor | `healthy` |
| Dos instancias (puertos 8080 y 8081) | Ambas responden; al detener una, la otra sigue disponible |
| Pruebas de la API (`npm test`) | 10 pruebas: registro, consulta, token, validaciones, límites, UTF-8 y persistencia |
| `POST /api/cotizaciones` con datos válidos | `201` y registro en SQLite |
| `GET /api/cotizaciones` sin token | `401` |
| Reinicio del contenedor `api` | Las cotizaciones siguen disponibles |

Los resultados de cada ejecución se pueden revisar en la pestaña [Actions](https://github.com/suk033/Navy-Travels/actions) y descargar como artefacto `docker-results`.

## Alcance y limitaciones

El formulario valida los campos y abre WhatsApp con el mensaje preparado. Cuando el sitio se ejecuta con docker compose, también registra la cotización en la base de datos.

Las fotografías se cargan desde Unsplash y las fuentes desde Google Fonts. El logotipo textual es provisional y las direcciones definitivas de las redes sociales deben confirmarse antes de una publicación comercial.

- La base de datos solo funciona con docker compose: GitHub Pages aloja únicamente archivos estáticos, así que en el sitio publicado las cotizaciones no se guardan.
- SQLite es adecuado para una sola instancia de la API; para varias instancias habría que migrar a un motor como PostgreSQL.
- La consulta de cotizaciones se hace por la API con un token; no hay panel de administración ni usuarios.
- El sitio depende de servicios externos (Unsplash, Google Fonts y WhatsApp) para imágenes, tipografías y envío de cotizaciones.
- El contenedor sirve archivos estáticos por HTTP; en producción el HTTPS lo provee GitHub Pages.

## Próximas mejoras

Las mejoras y correcciones se administrarán mediante [GitHub Issues](https://github.com/suk033/Navy-Travels/issues), utilizando ramas independientes y Pull Requests para conservar un historial claro del desarrollo.

Posibles evoluciones:

- Incorporación de recursos visuales oficiales.
- Mejoras del diseño y las animaciones.
- Panel de administración para consultar cotizaciones.
- Administración dinámica de destinos y promociones.

## Versión

Esta entrega está identificada mediante el tag [`v1.0.0`](https://github.com/suk033/Navy-Travels/releases/tag/v1.0.0).

## Autor

Proyecto académico desarrollado como práctica de frontend, control de versiones y buenas prácticas con Git y GitHub por:

- Bernny Santos Danfer Gordillo Vallejos
- Jimmy Andres Padilla Lopez
- Braulio Jesus Javier Buendia
- Hedy Denilson Perez Unocc
