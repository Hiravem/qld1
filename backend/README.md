# Smart Parking Backend

This backend supports the smart parking web UI with REST API, MQTT integration, and MySQL storage.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file with database and MQTT settings.

3. Start the server:

```bash
npm run dev
```

## Available API Endpoints

- `GET /api/health`
- `POST /api/users/validate-rfid`
- `GET /api/users`
- `POST /api/users`
- `GET /api/users/:id`
- `PUT /api/users/:id`
- `DELETE /api/users/:id`
- `GET /api/parking/spaces`
- `GET /api/parking/spaces/:id`
- `GET /api/parking/sessions/active/list`
- `GET /api/parking/sessions/user/:userId`
- `POST /api/parking/calculate-fee`
- `GET /api/transactions`
- `POST /api/transactions`
- `GET /api/devices`
- `PUT /api/devices/:id`

## MQTT Topics

- `parking/sensor`
- `parking/control`
- `parking/status`
