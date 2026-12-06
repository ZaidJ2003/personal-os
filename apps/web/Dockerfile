FROM node:22-bookworm-slim
WORKDIR /workspace
RUN chown node:node /workspace
USER node
COPY --chown=node:node package.json package-lock.json ./
COPY --chown=node:node apps/web/package.json apps/web/package.json
COPY --chown=node:node packages/api-client/package.json packages/api-client/package.json
RUN npm ci --no-audit
COPY --chown=node:node apps/web apps/web
COPY --chown=node:node packages/api-client packages/api-client
CMD ["npm", "run", "dev", "-w", "@personal-os/web", "--", "--host", "0.0.0.0"]
