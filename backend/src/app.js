import express from 'express'; // import express framework
import cors from 'cors'; // cross origin resource sharing
import cookieParser from 'cookie-parser'; // to parse cookies from incoming requests
import path from 'path'; // to handle file paths
import authRoutes from './routes/auth.routes.js'; // import auth routes
import postsRoutes from './routes/posts.routes.js';

const app = express();

app.use(cors({ origin: 'http://localhost:5173', credentials: true })); // allow cross-origin requests from the frontend
app.use(express.json()); // parse JSON bodies
app.use(cookieParser()); // parse cookies from incoming requests
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads'))); // serve static files from the uploads directory

app.use('/api/auth', authRoutes); // use auth routes for /api/auth endpoint
app.use('/api/posts', postsRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'Bytenode API is running' });
}); // root endpoint to check if the API is running

export default app; // export the app for use in server.js