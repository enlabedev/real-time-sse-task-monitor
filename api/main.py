import os
import json
import uuid
import asyncio
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from celery import Celery
from redis import Redis

app = FastAPI()

# Configuración de CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

REDIS_URL = os.getenv("REDIS_URL", "redis://redis:6379/0")
CELERY_BROKER_URL = os.getenv("CELERY_BROKER_URL", "redis://redis:6379/0")
celery_app = Celery("tasks", broker=CELERY_BROKER_URL, backend=REDIS_URL)
redis_client = Redis.from_url(REDIS_URL)

@app.post("/task")
async def create_task():
    task_id = str(uuid.uuid4())
    celery_app.send_task("tasks.run_simulation", args=[task_id], task_id=task_id)
    
    redis_client.set(f"task:{task_id}", json.dumps({
        "status": "pending",
        "progress": 0
    }))
    
    return {"task_id": task_id}

@app.get("/task/{task_id}/stream")
async def task_stream(task_id: str, request: Request):
    async def event_generator():
        while True:
            # Si el cliente cierra la conexión, dejamos de generar eventos
            if await request.is_disconnected():
                break

            task_data_raw = redis_client.get(f"task:{task_id}")
            
            if not task_data_raw:
                data = json.dumps({"id": task_id, "status": "pending", "progress": 0})
            else:
                task_data = json.loads(task_data_raw)
                task_data["id"] = task_id
                data = json.dumps(task_data)
            
            # Formato estándar SSE: "data: <json>\n\n"
            yield f"data: {data}\n\n"
            
            if task_data_raw and json.loads(task_data_raw).get("status") == "done":
                break
            
            await asyncio.sleep(0.5)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"  # Desactiva buffering en proxies como Nginx
        }
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
