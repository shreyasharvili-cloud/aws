/**
 * CloudStudy-AI - Authentication & Session Management
 * Integrates with AWS Cognito or Local Demo Session.
 */

const Auth = {
  USER_KEY: 'cs_user',
  TOKEN_KEY: 'cs_token',

  /**
   * Check if user is currently logged in
   */
  isAuthenticated() {
    return !!localStorage.getItem(this.USER_KEY);
  },

  /**
   * Get currently logged-in user profile
   */
  getCurrentUser() {
    const data = localStorage.getItem(this.USER_KEY);
    if (!data) return null;
    try {
      return JSON.parse(data);
    } catch (e) {
      return null;
    }
  },

  /**
   * Helper email validator
   */
  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  /**
   * Perform user login
   */
  async login(email, password) {
    const trimmedEmail = (email || '').trim();
    const trimmedPass = (password || '').trim();

    if (!trimmedEmail || !trimmedPass) {
      throw new Error('Please enter both email and password.');
    }

    if (!this.isValidEmail(trimmedEmail)) {
      throw new Error('Please enter a valid email address (e.g., student@domain.com).');
    }

    if (trimmedPass.length < 6) {
      throw new Error('Password must be at least 6 characters long.');
    }

    // Local / Demo simulation:
    const mockUser = {
      id: 'usr_' + Math.random().toString(36).substr(2, 9),
      email: trimmedEmail,
      name: trimmedEmail.split('@')[0].replace('.', ' ').replace(/^(\w)/, c => c.toUpperCase()),
      avatarInitial: trimmedEmail.charAt(0).toUpperCase(),
      role: 'Student'
    };

    localStorage.setItem(this.USER_KEY, JSON.stringify(mockUser));
    localStorage.setItem(this.TOKEN_KEY, 'demo_jwt_token_' + Date.now());
    return mockUser;
  },

  /**
   * Quick 1-click Demo Login for instant testing
   */
  async loginAsDemo() {
    const demoUser = {
      id: 'usr_demo_aws',
      email: 'alex.cloud@study.ai',
      name: 'Alex Rivera',
      avatarInitial: 'A',
      role: 'Cloud Architect Aspirant'
    };
    localStorage.setItem(this.USER_KEY, JSON.stringify(demoUser));
    localStorage.setItem(this.TOKEN_KEY, 'demo_token_aws_learner');
    return demoUser;
  },

  /**
   * Register a new user with strict frontend validation
   */
  async register(name, email, password, confirmPassword) {
    const trimmedName = (name || '').trim();
    const trimmedEmail = (email || '').trim();
    const trimmedPass = (password || '').trim();
    const trimmedConfirm = (confirmPassword || '').trim();

    if (!trimmedName) {
      throw new Error('Full Name is required.');
    }

    if (trimmedName.length < 2) {
      throw new Error('Full Name must be at least 2 characters long.');
    }

    if (!trimmedEmail) {
      throw new Error('Email address is required.');
    }

    if (!this.isValidEmail(trimmedEmail)) {
      throw new Error('Please enter a valid email address.');
    }

    if (!trimmedPass) {
      throw new Error('Password is required.');
    }

    if (trimmedPass.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }

    if (confirmPassword !== undefined && trimmedPass !== trimmedConfirm) {
      throw new Error('Passwords do not match. Please verify your password.');
    }

    const newUser = {
      id: 'usr_' + Date.now(),
      name: trimmedName,
      email: trimmedEmail,
      avatarInitial: trimmedName.charAt(0).toUpperCase(),
      role: 'Student'
    };
    localStorage.setItem(this.USER_KEY, JSON.stringify(newUser));
    localStorage.setItem(this.TOKEN_KEY, 'token_' + Date.now());
    return newUser;
  },

  /**
   * Log out and clear session
   */
  logout() {
    localStorage.removeItem(this.USER_KEY);
    localStorage.removeItem(this.TOKEN_KEY);
    window.location.href = 'login.html';
  },

  /**
   * Enforce auth guard on protected pages
   */
  requireAuth() {
    if (!this.isAuthenticated()) {
      window.location.href = 'login.html';
    }
  }
};

window.Auth = Auth;
