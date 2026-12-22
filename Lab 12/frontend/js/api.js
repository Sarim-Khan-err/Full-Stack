// All communication with the backend is in this file, through axios.
// app.js only calls these functions; it never needs to know a URL.

// 1. One axios instance with the settings every request shares.
const http = axios.create({
  baseURL: 'http://localhost:3005/api', // the NestJS backend
  timeout: 10000
});

// 2. Response interceptor: runs after every reply, before app.js gets it.
http.interceptors.response.use(
  response => response.data, // axios puts the JSON body in response.data
  error => {
    // error.response exists when the backend answered with 4xx/5xx.
    // Without it, the backend could not be reached at all.
    const message = error.response
      ? error.response.data?.error || `Request failed (${error.response.status})`
      : 'Cannot reach the backend. Is it running on port 3005?';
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
