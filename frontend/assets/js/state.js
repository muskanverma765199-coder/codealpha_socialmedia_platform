// Simple reactive state manager
class AppState {
  constructor() {
    this.user = JSON.parse(localStorage.getItem('pixora_user')) || null;
    this.listeners = new Set();
    this.posts = [];
    this.onlineUsers = new Set();
  }

  setUser(user) {
    this.user = user;
    if (user) {
      localStorage.setItem('pixora_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('pixora_user');
      localStorage.removeItem('pixora_token');
    }
    this.notify();
  }

  getUser() {
    return this.user;
  }

  isCurrentUser(userId) {
    if (!this.user) return false;
    const currentId = this.user._id || this.user.id;
    return String(currentId) === String(userId);
  }

  setOnlineUsers(userIds) {
    this.onlineUsers = new Set(userIds);
    this.notify();
  }

  isUserOnline(userId) {
    return this.onlineUsers.has(userId);
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notify() {
    this.listeners.forEach(cb => cb(this));
  }
}

export const state = new AppState();
