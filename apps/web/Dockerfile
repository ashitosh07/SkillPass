# Build context is the monorepo root:
#   docker build -f apps/web/Dockerfile --build-arg NEXT_PUBLIC_API_BASE=https://api.example.com/api/v1 -t skillpass-web .
FROM node:22-alpine AS base
RUN corepack enable

FROM base AS deps
WORKDIR /repo
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json turbo.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN pnpm install --frozen-lockfile

FROM deps AS build
COPY . .
# Next.js inlines NEXT_PUBLIC_* vars at build time, so the API origin must be
# known when the image is built, not just when the container starts.
ARG NEXT_PUBLIC_API_BASE
ENV NEXT_PUBLIC_API_BASE=$NEXT_PUBLIC_API_BASE
ENV DOCKER_BUILD=1
RUN pnpm --filter @skillpass/web build

FROM base AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /repo/apps/web/public ./apps/web/public
COPY --from=build /repo/apps/web/.next/standalone ./
COPY --from=build /repo/apps/web/.next/static ./apps/web/.next/static

EXPOSE 3005
ENV PORT=3005
CMD ["node", "apps/web/server.js"]
