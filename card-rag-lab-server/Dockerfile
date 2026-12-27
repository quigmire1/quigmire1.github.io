FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY public ./public
COPY worker ./worker
COPY scripts ./scripts
COPY server.mjs ./
RUN npm run build
USER node
ENV HOST=0.0.0.0 PORT=3000
EXPOSE 3000
CMD ["npm","start"]
