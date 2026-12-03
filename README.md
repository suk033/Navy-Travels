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

## Arquitectura

```text
Navegador ──HTTP──▶ Nginx (contenedor Docker) ──▶ index.html · styles.css · script.js
    │
    └──▶ GitHub Pages (producción) ◀── GitHub Actions (CD tras merge a main)
```

El sitio es estático: toda la lógica (menú, validaciones y armado del mensaje de cotización) se ejecuta en el navegador. Las imágenes y fuentes se cargan desde Unsplash y Google Fonts, y la cotización se envía por WhatsApp.

## CI/CD

El workflow `.github/workflows/ci-cd-navy-travels.yml` se ejecuta en cada `push` y `pull_request` hacia `main`:

| Job | Cuándo | Qué hace |
|---|---|---|
| `CI — Validación del sitio` | push y PR | Levanta un servidor estático, verifica HTTP 200, sintaxis de `script.js` y que `styles.css` no esté vacío |
| `CI — Prueba de Docker` | push y PR | Construye la imagen, ejecuta el contenedor, verifica HTTP 200 y tipo de contenido de HTML, CSS y JS, toma una captura del sitio y sube logs y captura como artefacto `docker-results` |
| `CD — Despliegue a GitHub Pages` | solo push a `main` | Publica el sitio en la rama `gh-pages`; requiere que los dos jobs de CI terminen bien |

## Resultados de las pruebas

| Prueba | Resultado esperado |
|---|---|
| `GET /` en el contenedor | `200 text/html` |
| `GET /styles.css` | `200 text/css` |
| `GET /script.js` | `200 application/javascript` |
| Healthcheck del contenedor | `healthy` |
| Dos instancias (puertos 8080 y 8081) | Ambas responden; al detener una, la otra sigue disponible |

Los resultados de cada ejecución se pueden revisar en la pestaña [Actions](https://github.com/suk033/Navy-Travels/actions) y descargar como artefacto `docker-results`.

## Alcance y limitaciones

La V1 es una entrega exclusivamente frontend. El formulario no almacena información ni utiliza un backend: valida los campos y abre WhatsApp con el mensaje preparado.

Las fotografías se cargan desde Unsplash y las fuentes desde Google Fonts. El logotipo textual es provisional y las direcciones definitivas de las redes sociales deben confirmarse antes de una publicación comercial.

- No hay base de datos: las cotizaciones no se guardan ni pueden consultarse después.
- El sitio depende de servicios externos (Unsplash, Google Fonts y WhatsApp) para imágenes, tipografías y envío de cotizaciones.
- El contenedor sirve archivos estáticos por HTTP; en producción el HTTPS lo provee GitHub Pages.

## Próximas mejoras

Las mejoras y correcciones se administrarán mediante [GitHub Issues](https://github.com/suk033/Navy-Travels/issues), utilizando ramas independientes y Pull Requests para conservar un historial claro del desarrollo.

Posibles evoluciones:

- Incorporación de recursos visuales oficiales.
- Mejoras del diseño y las animaciones.
- Integración de un backend para almacenar cotizaciones.
- Administración dinámica de destinos y promociones.

## Versión

Esta entrega está identificada mediante el tag [`v1.0.0`](https://github.com/suk033/Navy-Travels/releases/tag/v1.0.0).

## Autor

Proyecto académico desarrollado como práctica de frontend, control de versiones y buenas prácticas con Git y GitHub por:

- Bernny Santos Danfer Gordillo Vallejos
- Jimmy Andres Padilla Lopez
- Braulio Jesus Javier Buendia
- Hedy Denilson Perez Unocc
