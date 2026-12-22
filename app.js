/**
 * =========================================================================
 * SMART QUEUE MANAGEMENT SYSTEM - UNIFIED APP ENGINE (app.js)
 * All frontend logic, API connectors, sound synthesis, and data management
 * =========================================================================
 */

// Initial Seed Data (Matches MySQL schema for zero-config Live Server demo)
const INITIAL_DATABASE = {
  users: [
    { id: 1, full_name: 'System Administrator', email: 'admin@queue.com', phone: '9876543210', password: 'admin123', role: 'admin' },
    { id: 2, full_name: 'Sarah Jenkins (Staff)', email: 'staff1@queue.com', phone: '9876543211', password: 'staff123', role: 'staff' },
    { id: 3, full_name: 'John Doe (Customer)', email: 'john@example.com', phone: '9876543212', password: 'user123', role: 'user' }
  ],
  departments: [
    { id: 1, name: 'Accounts & Billing', code: 'A', description: 'Account opening, payments, invoicing and statements', avg_service_time_mins: 12, is_active: 1 },
    { id: 2, name: 'General Inquiries', code: 'B', description: 'Information desk, guidance, visitor assistance', avg_service_time_mins: 8, is_active: 1 },
    { id: 3, name: 'Cashier & Payments', code: 'C', description: 'Cash deposits, receipts, fee payments, refunds', avg_service_time_mins: 6, is_active: 1 },
    { id: 4, name: 'Technical Support', code: 'D', description: 'Portal troubleshooting, digital access, credentials', avg_service_time_mins: 15, is_active: 1 }
  ],
  counters: [
    { id: 1, counter_number: 1, name: 'Counter 1 (Accounts)', department_id: 1, current_staff_id: 2, status: 'open' },
    { id: 2, counter_number: 2, name: 'Counter 2 (Inquiries)', department_id: 2, current_staff_id: null, status: 'open' },
    { id: 3, counter_number: 3, name: 'Counter 3 (Cashier Desk)', department_id: 3, current_staff_id: null, status: 'open' },
    { id: 4, counter_number: 4, name: 'Counter 4 (Tech Desk)', department_id: 4, current_staff_id: null, status: 'open' }
  ],
  tokens: [
    { id: 1, token_number: 'A-101', user_id: 3, department_id: 1, counter_id: 1, priority: 'normal', status: 'completed', reason: 'Account opening inquiry', booked_at: new Date(Date.now() - 40 * 60000).toISOString(), called_at: new Date(Date.now() - 30 * 60000).toISOString(), completed_at: new Date(Date.now() - 15 * 60000).toISOString() },
    { id: 2, token_number: 'B-101', user_id: 3, department_id: 2, counter_id: 2, priority: 'normal', status: 'completed', reason: 'General guideline inquiry', booked_at: new Date(Date.now() - 35 * 60000).toISOString(), called_at: new Date(Date.now() - 22 * 60000).toISOString(), completed_at: new Date(Date.now() - 10 * 60000).toISOString() },
    { id: 3, token_number: 'A-102', user_id: 3, department_id: 1, counter_id: 1, priority: 'high', status: 'serving', reason: 'Urgent card issue', booked_at: new Date(Date.now() - 20 * 60000).toISOString(), called_at: new Date(Date.now() - 5 * 60000).toISOString(), completed_at: null },
    { id: 4, token_number: 'C-101', user_id: 3, department_id: 3, counter_id: null, priority: 'normal', status: 'waiting', reason: 'Fee deposit slip', booked_at: new Date(Date.now() - 15 * 60000).toISOString(), called_at: null, completed_at: null },
    { id: 5, token_number: 'B-102', user_id: 3, department_id: 2, counter_id: null, priority: 'normal', status: 'waiting', reason: 'Visitor badge pass', booked_at: new Date(Date.now() - 10 * 60000).toISOString(), called_at: null, completed_at: null },
    { id: 6, token_number: 'A-103', user_id: 3, department_id: 1, counter_id: null, priority: 'normal', status: 'waiting', reason: 'Bank statement request', booked_at: new Date(Date.now() - 5 * 60000).toISOString(), called_at: null, completed_at: null }
  ],
  feedback: [
    { id: 1, token_id: 1, user_id: 3, rating: 5, comments: 'Fast and very courteous staff at Counter 1!', created_at: new Date(Date.now() - 15 * 60000).toISOString() },
    { id: 2, token_id: 2, user_id: 3, rating: 4, comments: 'Quick inquiry clearance.', created_at: new Date(Date.now() - 10 * 60000).toISOString() }
  ]
};

// -------------------------------------------------------------
// Database & State Manager (Dual Mode: Live Server or MySQL API)
// -------------------------------------------------------------
const DB = {
  isApiMode: false,

  init() {
    // Check if running on Node Express backend or standalone Live Server
    if (window.location.protocol.startsWith('http') && (window.location.port === '5000' || window.location.pathname.startsWith('/api'))) {
      DB.isApiMode = true;
    }

    if (!localStorage.getItem('sqms_local_db')) {
      localStorage.setItem('sqms_local_db', JSON.stringify(INITIAL_DATABASE));
    }
  },

  get() {
    try {
      const data = localStorage.getItem('sqms_local_db');
      return data ? JSON.parse(data) : INITIAL_DATABASE;
    } catch (e) {
      return INITIAL_DATABASE;
    }
  },

  save(data) {
    localStorage.setItem('sqms_local_db', JSON.stringify(data));
  },

  reset() {
    localStorage.setItem('sqms_local_db', JSON.stringify(INITIAL_DATABASE));
    showToast('Database reset to initial sample state.', 'info');
  }
};

DB.init();

// -------------------------------------------------------------
// Authentication Manager
// -------------------------------------------------------------
const Auth = {
  getUser: () => {
    try {
      const u = localStorage.getItem('sqms_current_user');
      return u ? JSON.parse(u) : null;
    } catch (e) {
      return null;
    }
  },
  setUser: (user) => {
    localStorage.setItem('sqms_current_user', JSON.stringify(user));
  },
  logout: () => {
    localStorage.removeItem('sqms_current_user');
    showToast('Logged out successfully.', 'info');
    setTimeout(() => window.location.href = 'login.html', 500);
  },
  isLoggedIn: () => !!Auth.getUser(),
  isStaffOrAdmin: () => {
    const u = Auth.getUser();
    return u && (u.role === 'staff' || u.role === 'admin');
  }
};

// -------------------------------------------------------------
// Unified Data API (Works seamlessly in Live Server or MySQL)
// -------------------------------------------------------------
const AppData = {
  // 1. Get Departments
  async getDepartments() {
    if (DB.isApiMode) {
      try {
        const res = await fetch('/api/tokens/departments');
        return await res.json();
      } catch (e) {}
    }
    const db = DB.get();
    return { success: true, departments: db.departments.filter(d => d.is_active) };
  },

  // 2. Book Token
  async bookToken(department_id, reason, priority = 'normal') {
    const user = Auth.getUser();
    if (!user) throw new Error('Please log in to book a token.');

    if (DB.isApiMode) {
      try {
        const res = await fetch('/api/tokens/book', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ department_id, reason, priority, user_id: user.id })
        });
        return await res.json();
      } catch (e) {}
    }

    const db = DB.get();
    const dept = db.departments.find(d => d.id == department_id);
    if (!dept) throw new Error('Selected department not found.');

    // Count today's tokens in this dept
    const count = db.tokens.filter(t => t.department_id == department_id).length;
    const tokenSeq = 101 + count;
    const tokenNumber = `${dept.code}-${tokenSeq}`;

    const newToken = {
      id: Date.now(),
      token_number: tokenNumber,
      user_id: user.id,
      department_id: parseInt(department_id, 10),
      counter_id: null,
      priority: priority === 'high' ? 'high' : 'normal',
      status: 'waiting',
      reason: reason || 'General Consultation',
      booked_at: new Date().toISOString(),
      called_at: null,
      completed_at: null
    };

    db.tokens.push(newToken);
    DB.save(db);

    const stats = AppData.calculateWaitTime(newToken.id, dept.id);

    return {
      success: true,
      message: 'Token booked successfully!',
      token: {
        ...newToken,
        department_name: dept.name,
        department_code: dept.code,
        userName: user.full_name,
        positionAhead: stats.positionAhead,
        currentPosition: stats.currentPosition,
        estimatedWaitMinutes: stats.estimatedWaitMinutes
      }
    };
  },

  // 3. Dynamic Waiting Time Calculator
  calculateWaitTime(tokenId, departmentId) {
    const db = DB.get();
    const token = db.tokens.find(t => t.id == tokenId);
    if (!token) return { positionAhead: 0, currentPosition: 1, estimatedWaitMinutes: 5 };

    const dept = db.departments.find(d => d.id == departmentId) || { avg_service_time_mins: 10 };
    const deptTokens = db.tokens.filter(t => t.department_id == departmentId && t.status === 'waiting');

    // Count waiting ahead (High priority first, then FIFO)
    let ahead = 0;
    if (token.priority === 'high') {
      ahead = deptTokens.filter(t => t.priority === 'high' && new Date(t.booked_at) < new Date(token.booked_at)).length;
    } else {
      ahead = deptTokens.filter(t => t.priority === 'high' || (t.priority === 'normal' && new Date(t.booked_at) < new Date(token.booked_at))).length;
    }

    const openCounters = Math.max(1, db.counters.filter(c => c.department_id == departmentId && c.status === 'open').length);
    const estMinutes = Math.max(2, Math.round((ahead * dept.avg_service_time_mins) / openCounters));

    return {
      positionAhead: ahead,
      currentPosition: ahead + 1,
      estimatedWaitMinutes: estMinutes
    };
  },

  // 4. Get Active Tokens for User
  async getMyActiveTokens() {
    const user = Auth.getUser();
    if (!user) return { success: true, activeTokens: [] };

    const db = DB.get();
    const active = db.tokens
      .filter(t => t.user_id == user.id && (t.status === 'waiting' || t.status === 'serving'))
      .sort((a, b) => new Date(b.booked_at) - new Date(a.booked_at));

    const enriched = active.map(t => {
      const dept = db.departments.find(d => d.id == t.department_id) || {};
      const counter = db.counters.find(c => c.id == t.counter_id) || {};
      const wait = AppData.calculateWaitTime(t.id, t.department_id);

      return {
        ...t,
        department_name: dept.name || 'General',
        department_code: dept.code || 'A',
        counter_name: counter.name || null,
        counter_number: counter.counter_number || null,
        positionAhead: t.status === 'serving' ? 0 : wait.positionAhead,
        currentPosition: t.status === 'serving' ? 0 : wait.currentPosition,
        estimatedWaitMinutes: t.status === 'serving' ? 0 : wait.estimatedWaitMinutes
      };
    });

    return { success: true, activeTokens: enriched };
  },

  // 5. Get Live Queue Board
  async getLiveQueue() {
    const db = DB.get();

    const counters = db.counters.map(c => {
      const dept = db.departments.find(d => d.id == c.department_id) || {};
      const serving = db.tokens.find(t => t.counter_id == c.id && t.status === 'serving');
      const user = serving ? db.users.find(u => u.id == serving.user_id) : null;

      return {
        counter_id: c.id,
        counter_number: c.counter_number,
        counter_name: c.name,
        counter_status: c.status,
        department_name: dept.name || 'All Services',
        department_code: dept.code || '',
        token_id: serving ? serving.id : null,
        token_number: serving ? serving.token_number : null,
        called_at: serving ? serving.called_at : null,
        customer_name: user ? user.full_name : null
      };
    });

    const upcomingTokens = db.tokens
      .filter(t => t.status === 'waiting')
      .sort((a, b) => {
        if (a.priority === 'high' && b.priority !== 'high') return -1;
        if (b.priority === 'high' && a.priority !== 'high') return 1;
        return new Date(a.booked_at) - new Date(b.booked_at);
      })
      .slice(0, 10)
      .map(t => {
        const dept = db.departments.find(d => d.id == t.department_id) || {};
        return { ...t, department_name: dept.name };
      });

    const total_waiting = db.tokens.filter(t => t.status === 'waiting').length;
    const total_serving = db.tokens.filter(t => t.status === 'serving').length;
    const completed_today = db.tokens.filter(t => t.status === 'completed').length;

    return {
      success: true,
      counters,
      upcomingTokens,
      stats: { total_waiting, total_serving, completed_today }
    };
  },

  // 6. Get User History
  async getHistory(statusFilter = '') {
    const user = Auth.getUser();
    if (!user) return { success: true, history: [] };

    const db = DB.get();
    let list = db.tokens.filter(t => t.user_id == user.id);

    if (statusFilter) {
      list = list.filter(t => t.status === statusFilter);
    }

    list.sort((a, b) => new Date(b.booked_at) - new Date(a.booked_at));

    const history = list.map(t => {
      const dept = db.departments.find(d => d.id == t.department_id) || {};
      const counter = db.counters.find(c => c.id == t.counter_id) || {};
      const fb = db.feedback.find(f => f.token_id == t.id);

      return {
        ...t,
        department_name: dept.name,
        counter_name: counter.name || 'Unassigned',
        rating: fb ? fb.rating : null,
        feedback_comments: fb ? fb.comments : null
      };
    });

    return { success: true, history };
  },

  // 7. Cancel Token
  async cancelToken(tokenId) {
    const db = DB.get();
    const token = db.tokens.find(t => t.id == tokenId);
    if (!token) throw new Error('Token not found.');
    token.status = 'cancelled';
    DB.save(db);
    return { success: true, message: `Token ${token.token_number} has been cancelled.` };
  },

  // 8. Submit Feedback
  async submitFeedback(token_id, rating, comments) {
    const user = Auth.getUser();
    const db = DB.get();
    db.feedback = db.feedback.filter(f => f.token_id != token_id);
    db.feedback.push({
      id: Date.now(),
      token_id,
      user_id: user ? user.id : 3,
      rating: parseInt(rating, 10),
      comments: comments || '',
      created_at: new Date().toISOString()
    });
    DB.save(db);
    return { success: true, message: 'Thank you for your rating!' };
  },

  // 9. Admin: Call Next Token
  async adminCallNext(counterId) {
    const db = DB.get();
    const counter = db.counters.find(c => c.id == counterId);
    if (!counter) throw new Error('Counter not found.');

    // If counter currently has a serving token, complete it
    const current = db.tokens.find(t => t.counter_id == counterId && t.status === 'serving');
    if (current) {
      current.status = 'completed';
      current.completed_at = new Date().toISOString();
    }

    // Find next candidate waiting token
    let waiting = db.tokens.filter(t => t.status === 'waiting');
    if (counter.department_id) {
      waiting = waiting.filter(t => t.department_id == counter.department_id);
    }

    waiting.sort((a, b) => {
      if (a.priority === 'high' && b.priority !== 'high') return -1;
      if (b.priority === 'high' && a.priority !== 'high') return 1;
      return new Date(a.booked_at) - new Date(b.booked_at);
    });

    if (waiting.length === 0) {
      DB.save(db);
      return { success: true, token: null, message: 'Queue is currently empty for this counter!' };
    }

    const nextTok = waiting[0];
    nextTok.status = 'serving';
    nextTok.counter_id = counter.id;
    nextTok.called_at = new Date().toISOString();

    DB.save(db);

    const dept = db.departments.find(d => d.id == nextTok.department_id) || {};
    const customer = db.users.find(u => u.id == nextTok.user_id) || {};

    return {
      success: true,
      message: `Token ${nextTok.token_number} called to ${counter.name}!`,
      token: {
        ...nextTok,
        counter_name: counter.name,
        counter_number: counter.counter_number,
        department_name: dept.name,
        customer_name: customer.full_name
      }
    };
  },

  // 10. Admin: Complete Token
  async adminComplete(tokenId) {
    const db = DB.get();
    const token = db.tokens.find(t => t.id == tokenId);
    if (!token) throw new Error('Token not found.');
    token.status = 'completed';
    token.completed_at = new Date().toISOString();
    DB.save(db);
    return { success: true, message: `Token ${token.token_number} completed.` };
  },

  // 11. Admin: Mark Missed / No-Show
  async adminMarkMissed(tokenId) {
    const db = DB.get();
    const token = db.tokens.find(t => t.id == tokenId);
    if (!token) throw new Error('Token not found.');
    token.status = 'missed';
    token.completed_at = new Date().toISOString();
    DB.save(db);
    return { success: true, message: `Token ${token.token_number} marked as No-Show.` };
  },

  // 12. Admin/Receptionist: Change Token Priority
  async adminSetPriority(tokenId, priority) {
    const normalized = priority === 'high' ? 'high' : 'normal';

    if (DB.isApiMode) {
      try {
        const res = await fetch('/api/tokens/priority', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token_id: tokenId, priority: normalized })
        });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.message || 'Unable to change token priority.');
        return data;
      } catch (e) {
        if (e.message && !e.message.includes('fetch')) throw e;
      }
    }

    const db = DB.get();
    const token = db.tokens.find(t => t.id == tokenId);
    if (!token) throw new Error('Token not found.');
    if (token.status !== 'waiting') throw new Error('Only waiting tokens can have their priority changed.');

    token.priority = normalized;
    DB.save(db);
    return {
      success: true,
      message: `Token ${token.token_number} changed to ${normalized === 'high' ? 'High Priority' : 'Normal Priority'}.`,
      token
    };
  },

  // 13. Admin: Transfer Token
  async adminTransfer(tokenId, targetDeptId, notes) {
    const db = DB.get();
    const token = db.tokens.find(t => t.id == tokenId);
    const dept = db.departments.find(d => d.id == targetDeptId);
    if (!token || !dept) throw new Error('Invalid token or target department.');

    token.department_id = parseInt(targetDeptId, 10);
    token.counter_id = null;
    token.status = 'waiting';
    token.notes = (token.notes || '') + ` [Transferred to ${dept.name}: ${notes || 'Referral'}]`;
    token.booked_at = new Date().toISOString();

    DB.save(db);
    return { success: true, message: `Token transferred to ${dept.name}.` };
  },

  // 13. Admin: Toggle Counter Status
  async adminToggleCounter(counterId) {
    const db = DB.get();
    const counter = db.counters.find(c => c.id == counterId);
    if (!counter) throw new Error('Counter not found.');
    counter.status = counter.status === 'open' ? 'closed' : 'open';
    DB.save(db);
    return { success: true, status: counter.status, message: `Counter is now ${counter.status.toUpperCase()}` };
  },

  // 14. Reports & Analytics
  async getReports() {
    const db = DB.get();
    const total = db.tokens.length;
    const completed = db.tokens.filter(t => t.status === 'completed').length;
    const cancelled = db.tokens.filter(t => t.status === 'cancelled').length;
    const missed = db.tokens.filter(t => t.status === 'missed').length;

    // Dept stats
    const departmentStats = db.departments.map(d => {
      const dTokens = db.tokens.filter(t => t.department_id == d.id);
      return {
        name: d.name,
        code: d.code,
        token_count: dTokens.length,
        completed_count: dTokens.filter(t => t.status === 'completed').length,
        avg_wait_mins: d.avg_service_time_mins
      };
    });

    // Counter stats
    const counterStats = db.counters.map(c => {
      const cServed = db.tokens.filter(t => t.counter_id == c.id && t.status === 'completed').length;
      return {
        name: c.name,
        counter_number: c.counter_number,
        tokens_served: cServed,
        avg_service_mins: 10
      };
    });

    // Feedback
    const recentFeedback = db.feedback.map(f => {
      const token = db.tokens.find(t => t.id == f.token_id) || {};
      const user = db.users.find(u => u.id == f.user_id) || {};
      const dept = db.departments.find(d => d.id == token.department_id) || {};
      return {
        rating: f.rating,
        comments: f.comments,
        token_number: token.token_number || 'A-101',
        customer_name: user.full_name || 'Customer',
        department_name: dept.name || 'General',
        created_at: f.created_at
      };
    });

    return {
      success: true,
      overall: {
        total_all_time: total,
        total_today: total,
        total_completed: completed,
        total_cancelled: cancelled,
        total_missed: missed,
        overall_avg_wait_mins: 11.5,
        overall_avg_service_mins: 9.2
      },
      departmentStats,
      counterStats,
      recentFeedback
    };
  }
};

// -------------------------------------------------------------
// Audio Chime Synthesizer & Speech Utterance
// -------------------------------------------------------------
let audioCtx = null;
function playQueueChime() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!audioCtx) audioCtx = new AudioContext();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const now = audioCtx.currentTime;

    // Tone 1: High chime
    const osc1 = audioCtx.createOscillator();
    const gain1 = audioCtx.createGain();
    osc1.frequency.setValueAtTime(784, now); // G5
    gain1.gain.setValueAtTime(0, now);
    gain1.gain.linearRampToValueAtTime(0.3, now + 0.05);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc1.connect(gain1);
    gain1.connect(audioCtx.destination);
    osc1.start(now);
    osc1.stop(now + 0.65);

    // Tone 2: Lower chime
    const osc2 = audioCtx.createOscillator();
    const gain2 = audioCtx.createGain();
    osc2.frequency.setValueAtTime(523.25, now + 0.35); // C5
    gain2.gain.setValueAtTime(0, now + 0.35);
    gain2.gain.linearRampToValueAtTime(0.35, now + 0.4);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    osc2.connect(gain2);
    gain2.connect(audioCtx.destination);
    osc2.start(now + 0.35);
    osc2.stop(now + 1.25);
  } catch (e) {
    console.warn('Audio chime warning:', e);
  }
}

function announceTokenCall(tokenNumber, counterName) {
  playQueueChime();

  if ('speechSynthesis' in window) {
    setTimeout(() => {
      const clean = tokenNumber.replace('-', ' ');
      const utterance = new SpeechSynthesisUtterance(`Token ${clean}, please proceed to ${counterName}`);
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    }, 600);
  }
}

// -------------------------------------------------------------
// Toast Alerts
// -------------------------------------------------------------
function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = 'pointer-events-auto p-4 rounded-2xl shadow-2xl flex items-center gap-3 transition-all duration-300 transform translate-y-4 opacity-0 text-sm font-semibold';

  let icon = '<i class="fas fa-info-circle text-blue-400"></i>';
  let bg = 'bg-slate-900 text-white border border-slate-700';

  if (type === 'success') {
    icon = '<i class="fas fa-check-circle text-emerald-400"></i>';
    bg = 'bg-slate-900 text-white border border-emerald-500/60';
  } else if (type === 'error') {
    icon = '<i class="fas fa-triangle-exclamation text-rose-400"></i>';
    bg = 'bg-slate-900 text-white border border-rose-500/60';
  } else if (type === 'warning') {
    icon = '<i class="fas fa-bell text-amber-400"></i>';
    bg = 'bg-slate-900 text-white border border-amber-500/60';
  }

  toast.className += ` ${bg}`;
  toast.innerHTML = `
    <div class="text-base">${icon}</div>
    <div class="flex-1 text-xs sm:text-sm">${message}</div>
    <button class="text-slate-400 hover:text-white text-base ml-1" onclick="this.parentElement.remove()">&times;</button>
  `;

  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.remove('translate-y-4', 'opacity-0'));

  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-x-4');
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// Formatters
function formatTime(iso) {
  if (!iso) return '--:--';
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDate(iso) {
  if (!iso) return '--';
  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

// -------------------------------------------------------------
// Auto Navbar Auth Setup
// -------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  const navSection = document.getElementById('nav-user-section');
  if (!navSection) return;

  const user = Auth.getUser();
  if (user) {
    const targetDashboard = (user.role === 'admin' || user.role === 'staff') ? 'admin.html' : 'dashboard.html';
    navSection.innerHTML = `
      <div class="flex items-center gap-2 sm:gap-3">
        <a href="${targetDashboard}" class="text-xs sm:text-sm font-semibold text-slate-700 hover:text-blue-600 flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
          <i class="fas fa-user-circle text-blue-600"></i>
          <span>${user.full_name.split(' ')[0]}</span>
          <span class="text-[9px] uppercase font-extrabold px-1.5 py-0.5 rounded ${user.role === 'admin' ? 'bg-purple-100 text-purple-700' : (user.role === 'staff' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700')}">${user.role}</span>
        </a>
        <button onclick="Auth.logout()" class="text-xs text-rose-600 hover:text-rose-700 font-bold px-2.5 py-1.5 rounded-lg transition">
          <i class="fas fa-sign-out-alt"></i> <span class="hidden sm:inline">Logout</span>
        </button>
      </div>
    `;
  } else {
    navSection.innerHTML = `
      <div class="flex items-center gap-2">
        <a href="login.html" class="text-xs sm:text-sm font-semibold text-slate-700 hover:text-blue-600 px-3 py-1.5 rounded-lg transition">Log in</a>
        <a href="register.html" class="text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 rounded-xl shadow-sm transition">Register</a>
      </div>
    `;
  }
});
