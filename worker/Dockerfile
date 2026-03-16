FROM python:3.10-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
# Run worker: celery -A tasks worker --loglevel=info
CMD ["celery", "-A", "tasks.celery_app", "worker", "--loglevel=info"]
