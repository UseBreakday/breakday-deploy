# syntax=docker/dockerfile:1
# Runs the web app on this computer with the same security headers as online. Vercel doesn't use this.
FROM node:22-alpine
ARG FRONTEND_REF
ARG MODE=production
WORKDIR /app
ADD https://github.com/UseBreakday/breakday-frontend.git#${FRONTEND_REF} .
RUN npm ci && VITE_API_URL=/api npx vite build --mode "$MODE" && install -d -o node node_modules/.vite-temp
USER node
EXPOSE 4173
HEALTHCHECK --interval=5s --timeout=3s --start-period=20s CMD wget -qO- http://127.0.0.1:4173 >/dev/null || exit 1
CMD ["node", "node_modules/vite/bin/vite.js", "preview", "--host", "0.0.0.0", "--port", "4173", "--strictPort"]
