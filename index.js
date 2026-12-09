import 'dotenv/config';
import express from 'express';
import { MongoClient } from 'mongodb';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('Missing MONGODB_URI environment variable.');
  process.exit(1);
}

// Allow JSON payloads big enough for small base64 JPEGs
app.use(express.json({ limit: '5mb' }));

// Serve your poster app files (index.html, script.js, Images/, Backgrounds/, etc.)
app.use(express.static(__dirname));
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules/three')));

// Connect once to MongoDB Atlas
const client = new MongoClient(MONGODB_URI);
await client.connect();
const postsCollection = client.db('y2k_posters').collection('posts');
console.log('Connected to MongoDB Atlas (y2k_posters.posts)');

// GET all library posts (newest first)
app.get('/posts', async (req, res) => {
  try {
    const posts = await postsCollection
      .find({})
      .sort({ time: -1 })
      .toArray();
    res.json({ posts });
  } catch (err) {
    console.error('Error fetching posts:', err);
    res.status(500).json({ error: 'Failed to load posts.' });
  }
});

// POST a new library post (name + small JPEG data URL)
app.post('/posts', async (req, res) => {
  const { name, image } = req.body || {};

  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'Name is required.' });
  }
  if (!image || typeof image !== 'string' || !image.startsWith('data:image/jpeg')) {
    return res.status(400).json({ error: 'Valid JPEG image data is required.' });
  }

  try {
    const newPost = {
      name: name.trim(),
      image,
      time: new Date().toISOString(),
    };

    const result = await postsCollection.insertOne(newPost);
    res.status(201).json({
      msg: 'Success',
      post: { ...newPost, _id: result.insertedId },
    });
  } catch (err) {
    console.error('Error saving post:', err);
    res.status(500).json({ error: 'Failed to save post.' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});