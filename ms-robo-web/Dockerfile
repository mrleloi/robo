FROM registry.access.redhat.com/ubi8/nodejs-22:1-1761063689

WORKDIR /app
USER 0

# ------------------------------------
# Install Bun explicitly (UBI-safe)
# ------------------------------------
ENV BUN_INSTALL=/opt/bun
ENV PATH=/opt/bun/bin:$PATH

RUN set -eux; \
    curl --proto "=https" --tlsv1.2 -fsSL https://bun.sh/install | bash; \
    ls -l /opt/bun/bin; \
    bun --version

# ------------------------------------
# Install dependencies
# ------------------------------------
COPY package.json bun.lock ./

RUN set -eux; \
    bun install --frozen-lockfile; \
    rm -rf ~/.bun/install/cache

# ------------------------------------
# Build
# ------------------------------------
COPY tsconfig.json ./
COPY src ./src

RUN set -eux; \
    bun run build; \
    bun install --production --frozen-lockfile; \
    rm -rf ~/.bun/install/cache

# ------------------------------------
# Permissions (OpenShift compliant)
# ------------------------------------
RUN set -eux; \
    chown -R 1001:0 /app /opt/bun; \
    chmod -R g+rwX /app /opt/bun

USER 1001

EXPOSE 3001

# ------------------------------------
# Production start
# ------------------------------------
CMD ["node", "dist/main"]
