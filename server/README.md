# Fitness Tracking App - Backend API

This is the backend API for the Fitness Tracking App, built with Node.js, Express, TypeScript, and MongoDB.

## Setup

1. Make sure you have Node.js installed

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create an `.env` file in the root directory with the following variables:
   ```
   PORT=5000
   MONGODB_URI=mongodb+srv://bozo:bozo1@bozo.6qmjpfx.mongodb.net/?retryWrites=true&w=majority&appName=Bozo
   JWT_SECRET=your_jwt_secret_key_should_be_complex_in_production
   JWT_EXPIRES_IN=7d
   ```
   
   Note: The MongoDB URI is already configured to connect to a MongoDB Atlas cluster. If you want to use a local MongoDB instance instead, change it to:
   ```
   MONGODB_URI=mongodb://localhost:27017/fitness-app
   ```

4. Create necessary directories:
   ```bash
   npm run setup
   ```

5. Start the development server:
   ```bash
   npm run dev
   ```

## API Endpoints

### Authentication

- **POST /api/auth/register** - Register a new user
  - Body: `{ name, email, password, confirmPassword }`
  - Response: `{ token, user }`

- **POST /api/auth/login** - Login a user
  - Body: `{ email, password }`
  - Response: `{ token, user }`

- **GET /api/auth/me** - Get current user information (authenticated)
  - Headers: `Authorization: Bearer <token>`
  - Response: `{ id, name, email, role, ...userDetails }`

### Users (Authenticated Routes)

- **GET /api/users** - Get all users (admin only)
  - Headers: `Authorization: Bearer <token>`
  - Response: `[users]`

- **GET /api/users/:id** - Get user by ID
  - Headers: `Authorization: Bearer <token>`
  - Response: `{ user }`

- **PUT /api/users/plan** - Update user plan
  - Headers: `Authorization: Bearer <token>`
  - Body: `{ userId, planType, planContent }`
  - Response: `{ updatedUser }`

- **PUT /api/users/progress** - Update user progress
  - Headers: `Authorization: Bearer <token>`
  - Body: `{ userId, measurements?, progressPhotos? }`
  - Response: `{ updatedUser }`

## Development

- **Build for production**: `npm run build`
- **Start production server**: `npm start`

## Database Models

### User

- `name`: String (required)
- `email`: String (required, unique)
- `password`: String (required, hashed)
- `role`: String (enum: 'user', 'admin', default: 'user')
- `registrationDate`: Date (default: Date.now)
- `workoutPlan`: String (optional)
- `mealPlan`: String (optional)
- `supplementPlan`: String (optional)
- `measurements`: Array of Measurement objects
- `progressPhotos`: Array of ProgressPhoto objects

### Measurement

- `date`: Date (required)
- `weight`: Number (required)
- `chest`: Number (required)
- `biceps`: Number (required)

### ProgressPhoto

- `date`: Date (required)
- `frontView`: String (required, base64 encoded image)
- `sideView`: String (required, base64 encoded image)
- `backView`: String (required, base64 encoded image) 