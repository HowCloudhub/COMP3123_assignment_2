# HowDesk — COMP3123 Assignment 2

HowDesk is a React employee directory backed by an Express, MongoDB and JWT API. Each account can manage and search only its own employee records. The Assignment 2 backend started from the Assignment 1 repository supplied in the assignment handout: [HowCloudhub/COMP3123_Assignment1](https://github.com/HowCloudhub/COMP3123_Assignment1).

## Features

- Signup and login with hashed passwords and signed JWT sessions.
- Protected employee list, add, detail, update and delete screens.
- Server-side, case-insensitive department and position search.
- Owner checks on every employee query and mutation.
- JPEG, PNG and WebP profile picture uploads, limited to 2 MB, with unique names and signature checks.
- Image cleanup when a stored picture is replaced or its employee is deleted.
- CORS restricted to the configured frontend origin, Helmet, login/signup rate limits, local access logs and `/health`.
- Docker Compose deployment with MongoDB persistence and a separate Mongo Express utility.
- Postman collection for the API endpoints.

## Application structure

```text
assignment2-project/
├── backend/                 Express API, Mongoose models and uploaded images
├── frontend/                React/Vite user interface
├── postman/                 API request collection
├── docker-compose.yml        MongoDB, Mongo Express, API and frontend

```

The browser calls the backend at `http://localhost:5000/api/v1`. The backend verifies the JWT, applies the authenticated user ID to employee database queries, and reads/writes MongoDB. Uploaded files are stored on disk under `backend/uploads`; in Docker they are persisted in that directory through a bind mount. MongoDB data persists in the named `mongo_data` volume. MongoDB itself is not published to a host port.

## Requirements

- Node.js 20 or later and npm for local development.
- Docker Desktop with Docker Compose for the one-command container setup.
- MongoDB locally if you run the backend outside Docker.

## Run with Docker Compose

From this directory, copy `.env.example` to `.env`, replace both example passwords with private values, then run:

```bash
docker compose up --build
```

Open the React app at `http://localhost:3000`, API health at `http://localhost:5000/health`, and Mongo Express at `http://localhost:8081`. Stop with `Ctrl+C`; use `docker compose down` to remove containers while preserving the database volume. To erase the database volume too, use `docker compose down -v`.

## Run locally without Docker

1. Start MongoDB locally and create a private `.env` in `backend/` based on `backend/.env.example`. Set `MONGODB_URI=mongodb://127.0.0.1:27017/comp3123_assignment2`, a long random `JWT_SECRET`, and `CORS_ORIGIN=http://localhost:5173`.
2. In `backend/`, run `npm install` and `npm run dev`.
3. Copy `frontend/.env.example` to `frontend/.env`. Keep `VITE_API_BASE_URL=http://localhost:5000/api/v1`.
4. In `frontend/`, run `npm install` and `npm run dev`.
5. Open the Vite URL printed in the terminal, usually `http://localhost:5173`.

Environment variables are private runtime configuration. Do not commit `.env` files or real credentials. The frontend URL is a public browser configuration value, not a secret.

## Routes in the web app

| Route | Screen | Access |
| --- | --- | --- |
| `/login` | Login | Public |
| `/signup` | Signup | Public |
| `/employees` | Employee list and search | Authenticated |
| `/employees/add` | Add employee | Authenticated |
| `/employees/:id` | Employee details | Authenticated |
| `/employees/:id/edit` | Update employee | Authenticated |

Protected routes redirect to login. A 401 API response removes the saved session and redirects to login. Logging out clears the token and user details and replaces the current route.

## API endpoints

All employee endpoints require `Authorization: Bearer <token>`. For an image, send `multipart/form-data` with the employee fields and an optional `profile_picture` file. JSON is accepted when no image is being uploaded.

| Method | Endpoint | Success | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | `200` | API and database connection status |
| `POST` | `/api/v1/user/signup` | `201` | Create an account |
| `POST` | `/api/v1/user/login` | `200` | Login by username or email and return a JWT |
| `GET` | `/api/v1/emp/employees` | `200` | List only the authenticated user's employees |
| `GET` | `/api/v1/emp/employees/search?department=...&position=...` | `200` | Search owned employee records; either query field or both |
| `POST` | `/api/v1/emp/employees` | `201` | Create an employee, optionally with a picture |
| `GET` | `/api/v1/emp/employees/:eid` | `200` | Get one owned employee |
| `PUT` | `/api/v1/emp/employees/:eid` | `200` | Update an owned employee and optionally replace its picture |
| `DELETE` | `/api/v1/emp/employees?eid=...` | `204` | Delete an owned employee and remove its stored picture |

Search escapes regular-expression characters, applies case-insensitive matching, validates its input, and scopes the query to the JWT owner. The delete endpoint retains the Assignment 1 query parameter form. Invalid or unowned employee IDs return `404` to avoid revealing another account's records.

## Security, errors and logging

- Passwords are hashed with bcrypt before saving. JWT signing requires `JWT_SECRET`.
- The frontend stores the JWT in `localStorage` and sends it using an Axios request interceptor. This survives page refreshes but JavaScript can access the token, so an XSS vulnerability could expose it. An HTTP-only secure cookie would reduce that exposure but would require a different CSRF and CORS setup.
- Mongoose validation and explicit route validation reject invalid inputs; the backend ignores a client-supplied employee owner.
- Uploads accept JPEG, PNG and WebP, enforce a 2 MB limit, check the file signature, and use generated names. The original filename is never used.
- CORS uses the exact `CORS_ORIGIN` value. Helmet permits cross-origin display of uploaded pictures. Login and signup have independent rate limits.
- The backend writes request metadata to `backend/.logs/access.log`. Request bodies and authorization headers are not logged. The log file is ignored by Git.
- API errors use a JSON response with a clear message. Login/signup rate limits return HTTP `429` and the UI displays the returned message.

## Postman checks

Import `postman/COMP3123_Assignment2.postman_collection.json` into Postman. The collection has variables for the API base URL, login credentials, token and employee ID. Run Signup once, then Login; its test script saves the returned token. Copy an employee ID from a create/list response into `employeeId` for detail, update and delete requests. For the two-user ownership scenario, create and log in as User A, create an employee and try its ID with User B's token; repeat in the other direction. Set a real image file on either picture upload request to test accepted and rejected files.




