# api-gateway container image.
FROM node:20-alpine
WORKDIR /app

COPY package.json ./
COPY src ./src

# Upstreams are env-overridable (USER_SERVICE_URL / ORDER_SERVICE_URL).
EXPOSE 8080
CMD ["node", "src/index.js"]
