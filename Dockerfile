# 第一階段：編譯
FROM node:22-alpine AS build
WORKDIR /app
ENV HUSKY=0
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# 第二階段：運行
FROM nginx:alpine
# 後端位址，結尾不加斜線
ENV BACKEND_URL=http://host.docker.internal:6021
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/haruhipet_angular/browser /usr/share/nginx/html
EXPOSE 80
