# Navy Travels static site served by Nginx
FROM nginx:1.27-alpine

# Copy only the files the site needs (see .dockerignore)
COPY index.html styles.css script.js /usr/share/nginx/html/
COPY Navy-Travels/img/ /usr/share/nginx/html/Navy-Travels/img/

EXPOSE 80

# Mark the container unhealthy if Nginx stops serving the home page
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
