# Stage 1: Build the React application
FROM node:20-alpine AS build

WORKDIR /app

# Install dependencies (cache layer)
COPY package.json package-lock.json ./
RUN npm ci

# Copy source code
COPY . .

# Build-time configuration. Vite inlines `import.meta.env.VITE_*` into the
# bundle at `npm run build`, so any value we want in production must be
# present in the environment BEFORE the build step. The CI workflow passes
# this through via `build-args:`.
ARG VITE_API_BASE_URL=""
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

RUN npm run build

# Stage 2: Serve with Nginx
FROM nginx:alpine

# Copy built assets from builder stage
COPY --from=build /app/dist /usr/share/nginx/html

# Copy custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port 80
EXPOSE 80

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]
