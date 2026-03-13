# Fitness Tracker Application

A full-stack fitness tracking application built with React, TypeScript, Vite, and Tailwind CSS for the frontend, and Express.js with MongoDB for the backend.

## Deployment Instructions

### Backend Deployment (Render)

1. Create an account on [Render](https://render.com/) if you don't have one
2. Connect your GitHub repository to Render
3. Create a new Web Service and select your repository
4. Use the following settings:
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`
5. Add the following environment variables in the Render dashboard:
   - `NODE_ENV`: production
   - `PORT`: 10000
   - `MONGODB_URI`: Your MongoDB connection string
   - `JWT_SECRET`: A strong secret key for JWT authentication
   - `JWT_EXPIRES_IN`: 7d
6. Deploy your application

### Frontend Deployment (Vercel)

1. Create an account on [Vercel](https://vercel.com/) if you don't have one
2. Connect your GitHub repository to Vercel
3. Create a new project and select your repository
4. Vercel will automatically detect your Vite project
5. Deploy your application

## Environment Configuration

The application is configured to handle different environments:
- In development: Uses a proxy to connect to your local API
- In production: Connects to the deployed API at `https://fitness-tracker-api.onrender.com`

## Local Development

1. Start the backend: `cd server && npm run dev`
2. Start the frontend: `npm run dev`

The local frontend connects to the backend through a proxy configuration in `vite.config.ts`. 