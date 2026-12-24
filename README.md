# QuickMart Food Hub

Dynamic React and Django e-commerce website for restaurants and food products.

## Run locally

```powershell
.\\.venv\\Scripts\\python.exe manage.py migrate
.\\.venv\\Scripts\\python.exe manage.py seed_data
.\\.venv\\Scripts\\python.exe manage.py runserver 127.0.0.1:8000

cd frontend
npm install
npm run dev
```

Open the React URL printed by Vite (normally `http://127.0.0.1:5173`).

## Demo admin

- URL: `http://127.0.0.1:8000/admin/`
- Username: `admin`
- Password: `admin123`

The Django admin provides add, edit, and delete access for categories, restaurants, products, and orders.

## MySQL

Copy `.env.example` values into your environment and set `MYSQL_DATABASE`. Install dependencies from `requirements.txt`, then run migrations.