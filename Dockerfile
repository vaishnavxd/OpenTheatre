FROM node:24-bookworm-slim

# Python helpers: the cameras (OpenCV), Tara's voice (edge-tts) and hearing (Whisper on the CPU)
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pip ca-certificates \
 && rm -rf /var/lib/apt/lists/* \
 && pip3 install --no-cache-dir --break-system-packages opencv-python-headless edge-tts faster-whisper \
 && python3 -c "from faster_whisper import WhisperModel; WhisperModel('base.en', device='cpu', compute_type='int8')"

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# the 22 MB surgical-field video is not in git
RUN node scripts/fetch-demo-video.mjs && npm run build

ENV NODE_ENV=production PYTHON=python3 STT_DEVICE=cpu
EXPOSE 3000
CMD ["npm", "start"]
