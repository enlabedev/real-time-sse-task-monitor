# 🚀 Real-Time Task Monitor (SSE + FastAPI + Celery + Redis)

Este proyecto es una demostración completa de una arquitectura de producción para el monitoreo de tareas asíncronas en tiempo real. Utiliza **Server-Sent Events (SSE)** para notificar al frontend sobre el progreso de tareas pesadas gestionadas por **Celery**.

## 🏗️ Arquitectura del Sistema

La aplicación se compone de 4 servicios orquestados con **Docker Compose**:

1.  **Frontend (Vite + React + TS):** SPA estilizada con Tailwind CSS 4 que se suscribe a eventos SSE.
2.  **API (FastAPI):** Backend de alto rendimiento que encola tareas y sirve el stream de eventos.
3.  **Worker (Celery):** Proceso independiente que ejecuta la simulación de "trabajo pesado".
4.  **Redis:** Actúa como Message Broker para Celery y como base de datos temporal para el estado del progreso.

## 🛠️ Tecnologías Utilizadas

-   **Backend:** FastAPI, Python 3.10, `sse-starlette`.
-   **Task Queue:** Celery, Redis.
-   **Frontend:** React 19, TypeScript, Tailwind CSS 4, Framer Motion.
-   **Infraestructura:** Docker & Docker Compose.

## 🔄 Flujo de Trabajo

1.  **Solicitud:** El usuario pulsa "Lanzar Tarea". El Frontend hace un `POST /task` a la API.
2.  **Encolamiento:** La API genera un `task_id`, guarda el estado inicial en Redis como `pending` y envía la tarea a Celery.
3.  **Suscripción:** El Frontend abre una conexión SSE a `GET /task/{id}/stream`.
4.  **Procesamiento:** El Worker toma la tarea y actualiza el progreso en Redis (`processing` -> `done`).
5.  **Streaming:** La API hace polling de Redis y envía cada actualización al Frontend vía SSE en tiempo real.
6.  **Finalización:** Al llegar el estado `done`, el Frontend cierra la conexión `EventSource`.

## 🚀 Instalación y Ejecución

Solo necesitas tener instalado **Docker** y **Docker Compose**.

1.  **Clonar el repositorio:**
    ```bash
    git clone <url-del-repositorio>
    cd real-time-sse-task-monitor
    ```

2.  **Levantar los servicios:**
    ```bash
    docker-compose up --build
    ```

3.  **Acceder a las aplicaciones:**
    -   **Frontend:** [http://localhost:5173](http://localhost:5173)
    -   **API (Docs):** [http://localhost:8000/docs](http://localhost:8000/docs)
    -   **Redis:** Puerto `6379`

## 📁 Estructura del Proyecto

```text
.
├── api/                # Backend FastAPI & Dockerfile
├── worker/             # Lógica de Celery & Dockerfile
├── frontend/           # Aplicación React & Dockerfile
└── docker-compose.yml  # Orquestación de servicios
```

## 📝 Endpoints Principales

-   `POST /task`: Crea una nueva tarea de simulación. Retorna `{"task_id": "uuid"}`.
-   `GET /task/{task_id}/stream`: Stream SSE que envía el objeto de la tarea actualizado.

---
Desarrollado como ejemplo de implementación de SSE en entornos distribuidos.
