FROM python:3.12-slim
WORKDIR /api

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

# tini + curl voor healthcheck
RUN apt-get update && apt-get install -y --no-install-recommends \
      tini curl \
    && rm -rf /var/lib/apt/lists/*

# deps
COPY requirements.txt .
RUN pip install -r requirements.txt
# Zorg dat gunicorn in requirements staat!

# app code
COPY . .

RUN python3 manage.py collectstatic --noinput

ENTRYPOINT ["/usr/bin/tini","--"]
CMD ["bash","-lc","python manage.py migrate && exec gunicorn nederlands_graag.wsgi:application -b 0.0.0.0:${PORT:-8000}"]

EXPOSE 8080
