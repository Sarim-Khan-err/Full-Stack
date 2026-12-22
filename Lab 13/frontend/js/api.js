// All communication with the backend is in this file, through axios.
// app.js only calls these functions; it never needs to know a URL.

// 1. One axios instance with the settings every request shares.
const http = axios.create({
  baseURL: '/api', // same address as the page; nginx forwards /api to the backend container
  timeout: 10000
});

// 2. Response interceptor: runs after every reply, before app.js gets it.
http.interceptors.response.use(
  response => response.data, // axios puts the JSON body in response.data
  error => {
    // error.response exists when the backend answered with 4xx/5xx.
    // Without it, the backend could not be reached at all.
    // 502-504 come from nginx when the backend container is down.
    const down = !error.response || [502, 503, 504].includes(error.response.status);
    const message = !down
      ? error.response.data?.error || `Request failed (${error.response.status})`
      : 'Cannot reach the backend. Is its container running?';
    return Promise.reject(new Error(message));
  }
);

// 3. One function per backend endpoint. axios turns objects into JSON by itself.
const api = {
  getProducts: () => http.get('/products'),
  getReviews: () => http.get('/reviews'),
  addReview: review => http.post('/reviews', review),
  getCart: id => http.get(`/carts/${id}`),
  saveCart: (id, items) => http.put(`/carts/${id}`, { items }),
  deleteCart: id => http.delete(`/carts/${id}`),
  placeOrder: order => http.post('/orders', order)
};
