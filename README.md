# nest-auth-mongodb

A NestJS REST API that implements user registration and login with MongoDB. Passwords are hashed with bcrypt, authentication uses JSON Web Tokens (JWT), and the API is documented with Swagger.

## Overview

- `POST /auth/signup` creates a new user account.
- `POST /auth/login` validates credentials and returns a JWT access token.
- `GET /auth/profile` returns the authenticated user (JWT required). The password hash is never returned.

Highlights:

- Email addresses are stored lowercase and are unique (duplicate sign-up returns `409 Conflict`).
- Invalid credentials always return a generic `401 Unauthorized` message, so the API does not reveal whether an email exists.
- The password hash field is excluded from queries by default (`select: false`).
- Global validation with `whitelist` and `forbidNonWhitelisted` rejects unknown request properties.
- Interactive API documentation at `/docs` with bearer authentication support.

## Tech Stack

- [NestJS](https://nestjs.com/) 11 and TypeScript
- MongoDB with [Mongoose](https://mongoosejs.com/) (`@nestjs/mongoose`)
- `@nestjs/config` for environment configuration
- `@nestjs/jwt`, `@nestjs/passport`, `passport-jwt` for authentication
- `bcryptjs` for password hashing (pure JavaScript, no native build step required)
- `class-validator` and `class-transformer` for request validation
- `@nestjs/swagger` for OpenAPI documentation
- Jest for unit tests

## Getting Started

### Prerequisites

- Node.js 20 or later
- npm
- MongoDB running locally (default `mongodb://localhost:27017`) or any reachable MongoDB instance, including a free MongoDB Atlas cluster

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Create your local environment file
cp .env.example .env        # on Windows PowerShell: Copy-Item .env.example .env

# 3. Make sure MongoDB is running and MONGO_URI in .env points to it.
#    The database and the users collection are created automatically on first write.

# 4. Run the API in watch mode
npm run start:dev
```

The API listens on `http://localhost:3000` and Swagger UI is available at `http://localhost:3000/docs`.

### Scripts

| Script               | Description                         |
| -------------------- | ----------------------------------- |
| `npm run start:dev`  | Start in watch mode                 |
| `npm run build`      | Compile to `dist/`                  |
| `npm run start:prod` | Run the compiled build              |
| `npm test`           | Run unit tests                      |
| `npm run test:cov`   | Run unit tests with coverage        |

## Environment Variables

Defined in `.env` (see `.env.example`). Never commit your real `.env` file.

| Variable         | Description                                  | Example                                |
| ---------------- | -------------------------------------------- | -------------------------------------- |
| `PORT`           | HTTP port                                    | `3000`                                 |
| `MONGO_URI`      | MongoDB connection string                    | `mongodb://localhost:27017/nest_auth`  |
| `JWT_SECRET`     | Secret used to sign tokens (use a long random value) | `change_me`                    |
| `JWT_EXPIRES_IN` | Token lifetime                               | `1h`                                   |

## API Endpoints

### Sign up

```bash
curl -X POST http://localhost:3000/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@example.com","password":"StrongP@ssw0rd"}'
```

Response `201 Created`:

```json
{
  "id": "665f1c2e8f1b2c0012345678",
  "name": "Jane Doe",
  "email": "jane@example.com",
  "createdAt": "2025-01-01T00:00:00.000Z",
  "updatedAt": "2025-01-01T00:00:00.000Z"
}
```

Errors: `400` validation failure, `409` email already in use.

### Log in

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"jane@example.com","password":"StrongP@ssw0rd"}'
```

Response `200 OK`:

```json
{ "accessToken": "<jwt>" }
```

Errors: `400` validation failure, `401` invalid credentials.

### Get profile (protected)

```bash
curl http://localhost:3000/auth/profile \
  -H "Authorization: Bearer <accessToken>"
```

Response `200 OK`: the user object (same shape as sign-up). Errors: `401` missing, invalid or expired token.

## Project Structure

```
.
├── .env.example              # Environment variable template
├── nest-cli.json
├── tsconfig.json
├── package.json
└── src
    ├── main.ts               # Bootstrap, ValidationPipe, Swagger
    ├── app.module.ts         # Root module (config + Mongoose connection)
    ├── auth
    │   ├── auth.controller.ts
    │   ├── auth.service.ts
    │   ├── auth.service.spec.ts
    │   ├── auth.module.ts
    │   ├── dto                # SignupDto, LoginDto, response DTOs
    │   ├── guards             # JwtAuthGuard
    │   ├── interfaces         # JWT payload type
    │   └── strategies         # passport-jwt strategy
    ├── users
    │   ├── schemas            # Mongoose User schema
    │   ├── users.service.ts
    │   └── users.module.ts
    └── common
        └── decorators         # @CurrentUser()
```

## Testing

```bash
npm test
```

Unit tests cover `AuthService` (password hashing, login success and failure, profile lookup) with mocked dependencies, so no database is required.

## License

MIT
