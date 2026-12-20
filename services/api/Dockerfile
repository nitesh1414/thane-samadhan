FROM node:22-alpine

WORKDIR /app
COPY package.json ./
COPY packages/shared/package.json ./packages/shared/
COPY services/api/package.json ./services/api/
COPY apps/web/package.json ./apps/web/

RUN npm install --omit=dev --workspace=@nagpur360/api

COPY database ./database
COPY services/api ./services/api

ENV NODE_ENV=production
ENV API_PORT=4000
EXPOSE 4000

CMD ["node", "services/api/src/index.js"]
