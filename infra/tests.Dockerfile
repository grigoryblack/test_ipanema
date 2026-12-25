FROM node:24-bookworm
WORKDIR /app
COPY package.json ./
RUN npm install --no-audit --no-fund && npx playwright install --with-deps chromium
COPY . .
CMD ["sh","-c","npm run generate && npm run test:unit:backend && npm run test:unit:frontend && npm run test:e2e:backend && npm run test:e2e:frontend"]
