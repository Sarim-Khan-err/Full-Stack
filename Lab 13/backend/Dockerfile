# Stage 1: install only the packages the app needs to run.
FROM node:22-alpine AS packages
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Stage 2: the final image has the packages and the code, nothing else.
FROM node:22-alpine
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3005
WORKDIR /app
COPY --from=packages /app/node_modules ./node_modules
COPY . .
# Do not run as root.
USER node
EXPOSE 3005
HEALTHCHECK --interval=5s --timeout=3s --start-period=30s --retries=10 \
  CMD node -e "fetch('http://127.0.0.1:3005/api/products').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
# Create the tables, add the catalog on the first run only, then start the API.
CMD ["sh", "-c", "node scripts/db-migrate.js && node scripts/db-seed.js --if-empty && exec node fitcheck.module.js"]
