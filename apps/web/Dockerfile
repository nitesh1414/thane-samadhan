FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json ./
COPY packages/shared ./packages/shared
COPY services/api/package.json ./services/api/
COPY apps/web ./apps/web
ARG VITE_GOOGLE_MAPS_API_KEY=""
ARG VITE_GOOGLE_MAPS_MAP_ID=""
ENV VITE_GOOGLE_MAPS_API_KEY=$VITE_GOOGLE_MAPS_API_KEY
ENV VITE_GOOGLE_MAPS_MAP_ID=$VITE_GOOGLE_MAPS_MAP_ID
RUN npm install --workspace=@nagpur360/web
RUN npm --workspace=@nagpur360/web run build

FROM nginx:1.27-alpine
COPY infra/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80
