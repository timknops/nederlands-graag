FROM python:3.12-slim

WORKDIR /api

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

RUN apt-get update && apt-get install -y --no-install-recommends \
    tini curl openjdk-17-jre-headless \
 && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .

RUN python3 manage.py collectstatic --noinput

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["gunicorn", "nederlands_graag.wsgi:application", "-b", "0.0.0.0:8000", "--timeout", "120"]

EXPOSE 8000
