const express = require('express');
const cors = require('cors');

const app = express();
const port = 3000;

// Enable CORS
app.use(cors());
app.use(express.json());

// Test route
app.get('/', (req, res) => {
  res.send('Test server is running!');
});

// Test register route
app.post('/api/auth/register', (req, res) => {
  console.log('Register endpoint called with:', req.body);
  res.status(200).json({ 
    message: 'Registration test successful',
    user: req.body,
    token: 'test-token-123'
  });
});

// Test login route
app.post('/api/auth/login', (req, res) => {
  console.log('Login endpoint called with:', req.body);
  res.status(200).json({ 
    message: 'Login test successful',
    user: {
      id: '12345',
      name: req.body.email.split('@')[0],
      email: req.body.email,
      role: 'user'
    },
    token: 'test-token-123'
  });
});

// Start the server
app.listen(port, () => {
  console.log(`Test server running at http://localhost:${port}`);
}); 