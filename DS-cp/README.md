# MathVerse Starter (Dark Theme)

This project includes:
- **Frontend:** HTML/CSS/JavaScript dark-themed educational landing page
- **Backend:** C++ HTTP server exposing JSON APIs for topics and a daily challenge

## Project Structure

- `frontend/index.html`
- `frontend/style.css`
- `frontend/script.js`
- `backend/main.cpp`

## Run Backend (C++)

### Windows (MinGW g++)
```powershell
cd backend
g++ main.cpp -o math-backend -lws2_32
.\math-backend.exe
```

Backend starts at `http://localhost:8080`.

Available APIs:
- `GET /api/topics`
- `GET /api/challenge`

## Run Frontend (JavaScript)

Use any static server from `frontend`:

```powershell
cd frontend
python -m http.server 5500
```

Open:
`http://localhost:5500`

The frontend calls backend endpoints at:
`http://localhost:8080`
