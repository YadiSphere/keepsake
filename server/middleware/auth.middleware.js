import jwt from 'jsonwebtoken';

/**
 * Authentication middleware - verifies JWT tokens from requests
 * Adds user info to req.user for protected routes
 */
export const authMiddleware = (req, res, next) => {
  try {
    // Extract token from Authorization header (format: "Bearer TOKEN")
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    // Check if token exists
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    // Verify token using JWT_SECRET from environment
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Add user info to request object for next middleware/controller
    req.user = decoded;  // Contains { userId: "...", username: "..." }
    
    // Continue to next middleware/controller
    next();
    
  } catch (error) {
    // Token is invalid or expired
    res.status(401).json({ message: 'Invalid token' });
  }
};