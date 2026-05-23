import axios from "axios";

const BASE = process.env.REACT_APP_API_URL || "http://localhost:3000";

const api = axios.create({ baseURL: BASE, headers: { "Content-Type": "application/json" } });

api.interceptors.request.use((cfg) => {
  const token  = localStorage.getItem("gt_token");
  const prefix = localStorage.getItem("gt_prefix") || "User";
  if (token) cfg.headers["auth"] = `${prefix} ${token}`;
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    const orig = err.config;
    if (err.response?.status === 401 && !orig._retry) {
      orig._retry = true;
      try {
        const refresh = localStorage.getItem("gt_refresh");
        const prefix  = localStorage.getItem("gt_prefix") || "User";
        const { data } = await axios.get(`${BASE}/users/refresh-token`, {
          headers: { auth: `${prefix} ${refresh}` },
        });
        const newToken = data.date?.access_token;
        localStorage.setItem("gt_token", newToken);
        orig.headers["auth"] = `${prefix} ${newToken}`;
        return api(orig);
      } catch {
        localStorage.clear();
        window.location.href = "/login";
      }
    }
    return Promise.reject(err);
  }
);

/* ── AUTH ──────────────────────────────────────────── */
export const authAPI = {
  signUp:       (fd)   => api.post("/users/signUp", fd, { headers: { "Content-Type": "multipart/form-data" } }),
  confirmEmail: (d)    => api.patch("/users/Confirme-Email", d),
  resendOtp:    (d)    => api.post("/users/resend-Otp", d),
  signIn:       (d)    => api.post("/users/signIn", d),
  refreshToken: ()     => api.get("/users/refresh-token"),
  logout:       ()     => api.post("/users/logout"),
  googleAuth:   (d)    => api.post("/users/signUp/gmail", d),
  forgetPwd:    (d)    => api.patch("/users/forget-password", d),
  resetPwd:     (d)    => api.patch("/users/reset-password", d),
};

/* ── PROFILE ──────────────────────────────────────── */
export const profileAPI = {
  get:       ()    => api.get("/users/Profile"),
  update:    (fd)  => api.patch("/users/update-Profile", fd, { headers: { "Content-Type": "multipart/form-data" } }),
  updatePwd: (d)   => api.patch("/users/update-Password", d),
  share:     (uid) => api.get(`/users/share-Profile/${uid}`),
};

/* ── ADMIN ────────────────────────────────────────── */
export const adminAPI = {
  dashboard:    ()       => api.get("/admin/dashboard"),
  getUsers:     (p)      => api.get("/admin/users", { params: p }),
  getUser:      (id)     => api.get(`/admin/users/${id}`),
  setUserStatus:(id, d)  => api.patch(`/admin/users/${id}/status`, d),
  updateUserStatus:(id, d) => api.patch(`/admin/users/${id}/status`, d),
  deleteUser:   (id)     => api.delete(`/admin/users/${id}`),
  getOrders:    (p)      => api.get("/admin/orders", { params: p }),
  deleteOrder:  (id)     => api.delete(`/admin/orders/${id}`),
  getPayments:  (p)      => api.get("/admin/payments", { params: p }),
  deletePayment:(id)     => api.delete(`/admin/payments/${id}`),
  getAnalytics: ()       => api.get("/admin/analytics"),
  getEarnings:  ()       => api.get("/admin/earnings"),
  getCrops:     (p)      => api.get("/admin/crops", { params: p }),
  setCropStatus:(id, d)  => api.patch(`/admin/crops/${id}/status`, d),
  deleteCrop:   (id)     => api.delete(`/admin/crops/${id}`),
};

/* ── ADMIN MARKETPLACE ────────────────────────────── */
export const adminMarketAPI = {
  getAll:  (p)        => api.get("/admin-market", { params: p }),
  getOne:  (id)       => api.get(`/admin-market/${id}`),
  create:  (fd)       => api.post("/admin-market", fd, { headers: { "Content-Type": "multipart/form-data" } }),
  update:  (id, fd)   => api.patch(`/admin-market/${id}`, fd, { headers: { "Content-Type": "multipart/form-data" } }),
  remove:  (id)       => api.delete(`/admin-market/${id}`),
};

/* ── FARMER CROPS ─────────────────────────────────── */
export const farmerCropAPI = {
  create:       (fd)         => api.post("/farmer/crops", fd, { headers: { "Content-Type": "multipart/form-data" } }),
  getMine:      (p)          => api.get("/farmer/crops", { params: p }),
  getOne:       (id)         => api.get(`/farmer/crops/${id}`),
  getAnalytics: ()           => api.get("/farmer/crops/analytics"),
  update:       (id, d)      => api.patch(`/farmer/crops/${id}`, d),
  addStock:     (id, d)      => api.patch(`/farmer/crops/${id}/add-stock`, d),
  remove:       (id)         => api.delete(`/farmer/crops/${id}`),
  getByFarmer:  (farmerId, p) => api.get(`/crops`, { params: { ...p, farmerId } }),
};

/* ── CROPS (browse marketplace) ───────────────────── */
export const cropAPI = {
  getAll:        (p)  => api.get("/crops", { params: p }),
  getCategories: ()   => api.get("/crops/categories"),
  getOne:        (id) => api.get(`/crops/${id}`),
  remove:        (id) => api.delete(`/crops/${id}`),
};

/* ── ORDERS ───────────────────────────────────────── */
export const orderAPI = {
  create:       (d)      => api.post("/orders", d),
  createMulti:  (d)      => api.post("/orders/multi", d),
  getMine:      (p)      => api.get("/orders", { params: p }),
  getAll:       (p)      => api.get("/orders", { params: p }),
  getAnalytics: ()       => api.get("/orders/analytics"),
  getOne:       (id)     => api.get(`/orders/${id}`),
  accept:       (id)     => api.patch(`/orders/${id}/accept`),
  reject:       (id)     => api.patch(`/orders/${id}/reject`),
  complete:     (id, d)  => api.patch(`/orders/${id}/complete`, d),
  refund:       (id, d)  => api.post(`/orders/${id}/refund`, d),
  cancel:       (id, d)  => api.post(`/orders/${id}/cancel`, d),
  confirmDelivery: (id, fd) => api.post(`/orders/${id}/delivery-confirm`, fd, { headers: { "Content-Type": "multipart/form-data" } }),
};

/* ── PAYMENTS ─────────────────────────────────────── */
export const paymentAPI = {
  create: (d)   => api.post("/payments", d),
  getMine: (p)  => api.get("/payments", { params: p }),
};

/* ── CHAT ─────────────────────────────────────────── */
export const chatAPI = {
  start:        (d)          => api.post("/chats", d),
  getAll:       ()           => api.get("/chats"),
  sendMsg:      (fd)         => api.post("/messages", fd, { headers: { "Content-Type": "multipart/form-data" } }),
  sendLocation: (d)          => api.post("/messages/location", d),
  getMsgs:      (chatId, p)  => api.get(`/messages/${chatId}`, { params: p }),
  editMsg:      (id, d)      => api.patch(`/messages/${id}/edit`, d),
  pinMsg:       (id)         => api.patch(`/messages/${id}/pin`),
  deleteMsg:    (id)         => api.delete(`/messages/${id}`),
  deleteChat:   (chatId)     => api.delete(`/messages/chat/${chatId}`),
};

/* ── NOTIFICATIONS ────────────────────────────────── */
export const notifAPI = {
  getAll:      (p)  => api.get("/notifications", { params: p }),
  readAll:     ()   => api.patch("/notifications/read-all"),
  readOne:     (id) => api.patch(`/notifications/${id}/read`),
  deleteOne:   (id) => api.delete(`/notifications/${id}`),
  deleteRead:  ()   => api.delete("/notifications"),
};

/* ── BOT ──────────────────────────────────────────── */
export const botAPI = {
  ask: (question) => api.post("/messages/bot/ask", { question }),
};

/* ── DELIVERY CONFIRMATION ────────────────────────── */
export const deliveryAPI = {
  confirm: (orderId, fd) => api.post(`/orders/${orderId}/delivery-confirm`, fd, { headers: { "Content-Type": "multipart/form-data" } }),
};

/* ── REVIEWS ──────────────────────────────────────── */
export const reviewAPI = {
  getByCrop:    (id, p)  => api.get(`/reviews/crop/${id}`, { params: p }),
  getMyReview:  (cropId) => api.get(`/reviews/my-review/${cropId}`),
  getByOrder:   (orderId) => api.get(`/reviews/my-review-by-order/${orderId}`),
  getFarmerCropReviews: (farmerId, p) => api.get(`/reviews/farmer-crops/${farmerId}`, { params: p }),
  getByFarmer:  (id, p)  => api.get(`/reviews/farmer/${id}`, { params: p }),
  create:       (d)      => api.post("/reviews", d),
};

/* ── COMPLAINTS ───────────────────────────────────────── */
export const complaintAPI = {
  submit:    (d)     => api.post("/complaints", d),
  getMine:   ()      => api.get("/complaints/mine"),
  getAll:    (p)     => api.get("/complaints", { params: p }),
  setStatus: (id, d) => api.patch(`/complaints/${id}/status`, d),
  reply:     (id, d) => api.post(`/complaints/${id}/reply`, d),
  remove:    (id)    => api.delete(`/complaints/${id}`),
};

/* ── USAGE ANALYTICS ──────────────────────────────────── */
export const usageAnalyticsAPI = {
  ping:   (d) => api.post("/usage-analytics/ping", d),
  getAll: (p) => api.get("/usage-analytics", { params: p }),
};

export default api;
