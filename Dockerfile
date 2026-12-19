FROM oven/bun:latest

WORKDIR /app

# Cài đặt thư viện
COPY package.json bun.lock* bunfig.toml* ./
RUN bun install

# Sao chép toàn bộ mã nguồn mới
COPY . .

# Ép Nitro build chế độ node-server độc lập (tự phục vụ đầy đủ cả static assets lẫn SSR)
ENV NITRO_PRESET=node-server
RUN bun run build

# Thiết lập môi trường chạy
ENV NODE_ENV=production
ENV PORT=3001
ENV HOST=0.0.0.0

EXPOSE 3001

# Khởi chạy server production
CMD ["bun", "run", ".output/server/index.mjs"]