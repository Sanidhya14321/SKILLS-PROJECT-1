FROM node:20-alpine
WORKDIR /app
COPY package.json tsconfig.json ./
RUN npm install
COPY src ./src
RUN npm run build
ENV NEURALHIRE_API_URL=http://backend:8000/api/v1
ENV NEURALHIRE_API_KEY=""
CMD ["node", "dist/index.js"]
