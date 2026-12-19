FROM node:22-alpine
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci
COPY index.html resume.pdf tsconfig.json ./
COPY src/ ./src/
COPY scripts/serve.mjs scripts/static-site.mjs ./scripts/
RUN npm run build

ENV JAMPINDOWS_HOST=0.0.0.0
EXPOSE 3000
CMD ["npm", "start"]
