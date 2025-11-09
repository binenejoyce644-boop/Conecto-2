const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const multer = require('multer');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

let users = [];
let posts = [];

// Serve files statiques
app.use(express.static(path.join(__dirname, 'public')));

// Stockage pour avatars
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'public/uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage });

// Endpoint pour upload avatar
app.post('/upload-avatar', upload.single('avatar'), (req, res) => {
  res.json({ url: `/uploads/${req.file.filename}` });
});

io.on('connection', (socket) => {
  console.log('Un utilisateur est connecté');

  socket.on('register', (username) => {
    if(users.find(u => u.username === username)) {
      socket.emit('register_failed', 'Pseudo déjà utilisé');
    } else {
      const user = { username, avatar: '', followers: [], following: [] };
      users.push(user);
      socket.emit('register_success', user);
      io.emit('update_users', users);
      socket.emit('update_posts', posts);
    }
  });

  socket.on('new_post', (post) => {
    posts.push(post);
    io.emit('new_post', post);
  });

  socket.on('like_post', (i) => {
    posts[i].likes++;
    io.emit('update_posts', posts);
  });

  socket.on('follow_user', (username, target) => {
    const user = users.find(u => u.username === username);
    const targetUser = users.find(u => u.username === target);
    if(user && targetUser && !user.following.includes(target)) {
      user.following.push(target);
      targetUser.followers.push(username);
      io.emit('update_users', users);
    }
  });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Serveur lancé sur le port ${PORT}`));
