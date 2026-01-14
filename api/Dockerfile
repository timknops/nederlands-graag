FROM python:3.12-slim
WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

# tini + curl voor healthcheck
RUN apt-get update && apt-get install -y --no-install-recommends \
      tini curl \
    && rm -rf /var/lib/apt/lists/*

# deps
COPY app/requirements.txt .
RUN pip install -r requirements.txt
# Zorg dat gunicorn in requirements staat!

# app code
COPY app/ .

ENTRYPOINT ["/usr/bin/tini","--"]
CMD ["bash","-lc","exec gunicorn -b 0.0.0.0:${PORT:-8080} app:app"]

EXPOSE 8080
