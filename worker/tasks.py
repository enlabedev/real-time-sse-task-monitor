import os
import time
import random
import json
from celery import Celery
from redis import Redis

REDIS_URL = os.getenv("REDIS_URL", "redis://redis:6379/0")
CELERY_BROKER_URL = os.getenv("CELERY_BROKER_URL", "redis://redis:6379/0")

celery_app = Celery("worker", broker=CELERY_BROKER_URL, backend=REDIS_URL)
redis_client = Redis.from_url(REDIS_URL)

@celery_app.task(name="tasks.run_simulation", bind=True)
def run_simulation(self, task_id):
    """
    Simula una tarea pesada en 3 fases:
    - Phase 1 (2s): pending -> processing
    - Phase 2 (3-6s): simulation logic
    - Phase 3: result written to redis
    """
    
    # Phase 1: 2s delay
    time.sleep(2)
    
    # Update status to 'processing' in Redis
    redis_client.set(f"task:{task_id}", json.dumps({
        "status": "processing",
        "progress": 33
    }))
    
    # Phase 2: Processing (3-6s random)
    processing_time = random.uniform(3, 6)
    time.sleep(processing_time)
    
    # Optional update: midway
    redis_client.set(f"task:{task_id}", json.dumps({
        "status": "processing",
        "progress": 66
    }))
    time.sleep(1) # Small final delay

    # Phase 3: Done
    result = {
        "status": "done",
        "progress": 100,
        "result": {
            "metric": random.uniform(0, 100),
            "processed_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        }
    }
    
    # Final result in Redis (can also be handled by Celery backend)
    redis_client.set(f"task:{task_id}", json.dumps(result))
    
    return result
