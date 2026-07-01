FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY . .

RUN npx prisma generate

RUN mkdir -p /app/data

EXPOSE 5000

# Sync the schema directly (no migration-history file dependency — safe for
# a first-run container on any machine), then seed, then start.
CMD ["sh", "-c", "npx prisma db push --accept-data-loss --skip-generate && node prisma/seed.js && node src/index.js"]
