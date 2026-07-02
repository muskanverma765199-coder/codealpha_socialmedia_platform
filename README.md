# 📸 Pixora — Modern Social Media Platform

Pixora is a premium, responsive full-stack social media web application inspired by modern design trends. It allows users to share their moments in real-time, customize their profiles, interact with posts, and follow other users.

---

## ✨ Features

- **🔐 Secure Authentication**: JWT-based User Registration and Login.
- **📱 Responsive Single Page App (SPA)**: Custom frontend router with smooth transition animations.
- **⚡ Real-time Notifications**: Instant updates for likes, comments, and follows using **Socket.io**.
- **📖 24h Disappearing Stories**: Rich media stories with progress bars, navigation, and autoplay.
- **💬 Interactions**: Likes, nested comments drawer, and profile followers/following lists.
- **🎨 Modern Glassmorphism UI**: Dynamic Dark/Light mode theme switching with premium gradients.
- **✂️ Image Cropping**: Client-side crop preview using **Cropper.js** before posting.

---

## 🛠️ Tech Stack

### Frontend
- HTML5 & CSS3 (Custom Variables, Flexbox/Grid, Animations)
- Vanilla JavaScript (ES Modules, custom client-side Router)
- [Cropper.js](https://github.com/fengyuanchen/cropperjs) (Image editor/cropper)
- [Socket.io Client](https://socket.io/) (Real-time events)

### Backend
- [Node.js](https://nodejs.org/) & [Express.js](https://expressjs.com/)
- [MongoDB](https://www.mongodb.com/) (Mongoose ODM)
- [Socket.io](https://socket.io/) (WebSockets engine)
- [Multer](https://github.com/expressjs/multer) & [Sharp](https://github.com/lovell/sharp) (Image uploads and processing)
- [BcryptJS](https://github.com/dcodeIO/bcrypt.js) & [JSON Web Token](https://github.com/auth0/node-jsonwebtoken) (Security & Session management)

---

## 🚀 Getting Started

### 📋 Prerequisites
- **Node.js** (v18+)
- **MongoDB** running locally or a MongoDB Atlas URI

### ⚙️ Installation & Configuration

1. **Clone the repository**:
   ```bash
   git clone https://github.com/muskanverma765199-coder/codealpha_socialmedia_platform.git
   cd codealpha_socialmedia_platform
   ```

2. **Configure Environment Variables**:
   Create a `.env` file inside the `backend/` directory (you can copy `backend/.env.example` as a template):
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/pixora
   JWT_SECRET=your_super_secret_key
   JWT_EXPIRES_IN=7d
   CLIENT_URL=http://127.0.0.1:5500
   NODE_ENV=development
   ```

3. **Install Backend Dependencies**:
   ```bash
   cd backend
   npm install
   ```

---

## 🏃 Running the Application

You can run both the frontend and backend servers simultaneously.

### 1. Start the Backend Server
From the `backend/` folder:
```bash
npm run dev
```
The API server will start on `http://localhost:5000`.

### 2. Start the Frontend Server
From the root folder, run:
```bash
node serve-frontend.js
```
The web application will be accessible at `http://127.0.0.1:5500`.

---

## 📸 Screenshots & Preview
- **Login / Signup**: Elegant authorization interface.
- **Feed**: Fluid scrolling of images, likes, and stories.
- **Profile**: Grid showcase of your posts, avatar modification, and follower lists.