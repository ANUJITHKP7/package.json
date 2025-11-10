/*
React single-file app (App.jsx) for the Mini Project: Authentication & Roles

How to use:
1. Create a new React project (e.g. with Vite or Create React App).
2. Make sure you have Tailwind CSS configured (recommended) or remove Tailwind classes.
3. Replace src/App.jsx with this file's contents and adjust index.js to render <App />.
4. Install dependencies: react-router-dom, @reduxjs/toolkit, react-redux.
   npm i react-router-dom @reduxjs/toolkit react-redux

Notes:
- Auth, products and some state are persisted in localStorage for page refresh.
- Cart state uses Redux Toolkit and is synced with localStorage.
- Protected routes enforce role-based redirection.

This single file contains components, store setup and styles using Tailwind classes.
*/

import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useNavigate,
  Link,
  useLocation,
} from 'react-router-dom';
import { configureStore, createSlice } from '@reduxjs/toolkit';
import { Provider, useDispatch, useSelector } from 'react-redux';

/* --------------------- Helper: localStorage helpers --------------------- */
const LS = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      console.error('LS.get error', e);
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error('LS.set error', e);
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.error('LS.remove error', e);
    }
  },
};

/* --------------------- Redux: cart slice --------------------- */
const initialCart = LS.get('cart', { items: [] });

const cartSlice = createSlice({
  name: 'cart',
  initialState: initialCart,
  reducers: {
    addToCart(state, action) {
      const { productId, name, price, quantity, stock } = action.payload;
      const existing = state.items.find((i) => i.productId === productId);
      if (existing) {
        // increase quantity but not beyond stock
        const newQty = Math.min(existing.quantity + quantity, stock);
        existing.quantity = newQty;
      } else {
        state.items.push({ productId, name, price, quantity });
      }
    },
    updateQuantity(state, action) {
      const { productId, quantity } = action.payload;
      const item = state.items.find((i) => i.productId === productId);
      if (item) item.quantity = quantity;
    },
    removeFromCart(state, action) {
      state.items = state.items.filter((i) => i.productId !== action.payload.productId);
    },
    clearCart(state) {
      state.items = [];
    },
  },
});

const { addToCart, updateQuantity, removeFromCart, clearCart } = cartSlice.actions;

const store = configureStore({ reducer: { cart: cartSlice.reducer } });

// persist cart to localStorage whenever it changes
store.subscribe(() => {
  LS.set('cart', store.getState().cart);
});

/* --------------------- Auth & Data helpers --------------------- */
// users structure: [{ id, name, email, password, role }]
const defaultUsers = LS.get('users', [
  { id: 'u1', name: 'Admin One', email: 'admin@example.com', password: 'admin123', role: 'Admin' },
  { id: 'u2', name: 'User One', email: 'user@example.com', password: 'user123', role: 'User' },
]);
LS.set('users', defaultUsers);

const defaultProducts = LS.get('products', [
  { id: 'p1', name: 'Sample Product A', price: 49.99, stock: 10 },
  { id: 'p2', name: 'Sample Product B', price: 19.99, stock: 5 },
]);
LS.set('products', defaultProducts);

function saveUser(user) {
  const users = LS.get('users', []);
  users.push(user);
  LS.set('users', users);
}

function findUserByEmail(email) {
  const users = LS.get('users', []);
  return users.find((u) => u.email.toLowerCase() === email.toLowerCase());
}

function saveProducts(products) {
  LS.set('products', products);
}

function getProducts() {
  return LS.get('products', []);
}

/* --------------------- Auth Context using localStorage --------------------- */
function useAuth() {
  const [auth, setAuth] = useState(LS.get('auth', null));
  useEffect(() => {
    LS.set('auth', auth);
  }, [auth]);

  function login(user) {
    setAuth(user);
  }
  function logout() {
    setAuth(null);
    LS.remove('auth');
  }
  return { auth, login, logout, setAuth };
}

/* --------------------- Small UI: Message component (alerts) --------------------- */
function Message({ msg, type = 'info', onClose }) {
  if (!msg) return null;
  const bg = type === 'success' ? 'bg-green-100' : type === 'error' ? 'bg-red-100' : 'bg-blue-100';
  const border = type === 'success' ? 'border-green-400' : type === 'error' ? 'border-red-400' : 'border-blue-400';
  return (
    <div className={`${bg} ${border} border px-3 py-2 rounded mb-4`}>
      <div className="flex justify-between items-center">
        <div className="text-sm">{msg}</div>
        <button className="ml-4 text-xs underline" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}

/* --------------------- Protected Route --------------------- */
function ProtectedRoute({ children, auth, allowedRoles }) {
  const location = useLocation();
  if (!auth) {
    // not authenticated
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  // check role
  if (!allowedRoles.includes(auth.role)) {
    // redirect to their dashboard
    if (auth.role === 'Admin') return <Navigate to="/admin-panel" replace />;
    return <Navigate to="/user-panel" replace />;
  }
  return children;
}

/* --------------------- App Components --------------------- */
function Header({ auth, onLogout }) {
  return (
    <header className="flex items-center justify-between p-4 border-b">
      <h1 className="text-xl font-semibold">MiniShop — Auth & Roles</h1>
      <nav className="flex items-center gap-4">
        {!auth && (
          <>
            <Link to="/login" className="underline">
              Login
            </Link>
            <Link to="/register" className="underline">
              Register
            </Link>
          </>
        )}
        {auth && (
          <>
            <span className="text-sm">Signed in as <strong>{auth.name}</strong> ({auth.role})</span>
            <button
              className="ml-2 px-3 py-1 rounded bg-gray-100 border"
              onClick={() => onLogout()}
            >
              Logout
            </button>
            {auth.role === 'Admin' ? (
              <Link to="/admin-panel" className="underline">
                Admin Panel
              </Link>
            ) : (
              <Link to="/user-panel" className="underline">
                User Panel
              </Link>
            )}
          </>
        )}
      </nav>
    </header>
  );
}

function Login({ authHook }) {
  const { auth, login } = authHook;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (auth) {
      // Already logged in — redirect by role
      if (auth.role === 'Admin') navigate('/admin-panel', { replace: true });
      else navigate('/user-panel', { replace: true });
    }
  }, [auth, navigate]);

  function submit(e) {
    e.preventDefault();
    const user = findUserByEmail(email);
    if (!user || user.password !== password) {
      setMsg({ text: 'Invalid email or password', type: 'error' });
      return;
    }
    login({ id: user.id, name: user.name, email: user.email, role: user.role });
    setMsg({ text: 'Login successful', type: 'success' });
    // redirect based on role
    if (user.role === 'Admin') navigate('/admin-panel', { replace: true });
    else navigate('/user-panel', { replace: true });
  }

  return (
    <div className="max-w-md mx-auto mt-8">
      <h2 className="text-lg font-semibold mb-4">Login</h2>
      <Message msg={msg?.text} type={msg?.type} onClose={() => setMsg(null)} />
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="block text-sm">Email</label>
          <input className="w-full border p-2 rounded" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm">Password</label>
          <input type="password" className="w-full border p-2 rounded" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div>
          <button className="px-4 py-2 bg-blue-600 text-white rounded">Login</button>
        </div>
      </form>
      <p className="mt-4 text-sm">Demo accounts: admin@example.com / admin123 OR user@example.com / user123</p>
    </div>
  );
}

function Register({ authHook }) {
  const { auth } = authHook;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('User');
  const [msg, setMsg] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (auth) {
      // redirect if already logged in
      if (auth.role === 'Admin') navigate('/admin-panel', { replace: true });
      else navigate('/user-panel', { replace: true });
    }
  }, [auth, navigate]);

  function submit(e) {
    e.preventDefault();
    if (!name || !email || !password) {
      setMsg({ text: 'Please fill all fields', type: 'error' });
      return;
    }
    if (findUserByEmail(email)) {
      setMsg({ text: 'Email already registered', type: 'error' });
      return;
    }
    const id = 'u' + Math.random().toString(36).slice(2, 9);
    const user = { id, name, email, password, role };
    saveUser(user);
    setMsg({ text: 'Registration successful — you can now login', type: 'success' });
    setTimeout(() => navigate('/login'), 800);
  }

  return (
    <div className="max-w-md mx-auto mt-8">
      <h2 className="text-lg font-semibold mb-4">Register</h2>
      <Message msg={msg?.text} type={msg?.type} onClose={() => setMsg(null)} />
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="block text-sm">Name</label>
          <input className="w-full border p-2 rounded" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm">Email</label>
          <input className="w-full border p-2 rounded" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm">Password</label>
          <input type="password" className="w-full border p-2 rounded" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm">Role</label>
          <select className="w-full border p-2 rounded" value={role} onChange={(e) => setRole(e.target.value)}>
            <option>Admin</option>
            <option>User</option>
          </select>
        </div>
        <div>
          <button className="px-4 py-2 bg-green-600 text-white rounded">Register</button>
        </div>
      </form>
    </div>
  );
}

function AdminPanel({ authHook }) {
  const { auth } = authHook;
  const [products, setProducts] = useState(getProducts());
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [msg, setMsg] = useState(null);

  function addProduct(e) {
    e.preventDefault();
    if (!name || !price || !stock) {
      setMsg({ text: 'Fill all product fields', type: 'error' });
      return;
    }
    const id = 'p' + Math.random().toString(36).slice(2, 8);
    const p = { id, name, price: parseFloat(price), stock: parseInt(stock, 10) };
    const next = [...products, p];
    setProducts(next);
    saveProducts(next);
    setName('');
    setPrice('');
    setStock('');
    setMsg({ text: 'Product added', type: 'success' });
  }

  function removeProduct(id) {
    const next = products.filter((p) => p.id !== id);
    setProducts(next);
    saveProducts(next);
    setMsg({ text: 'Product removed', type: 'success' });
  }

  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold mb-4">Admin Panel</h2>
      <Message msg={msg?.text} type={msg?.type} onClose={() => setMsg(null)} />
      <div className="grid grid-cols-2 gap-6">
        <div>
          <h3 className="font-semibold">Add Product</h3>
          <form onSubmit={addProduct} className="space-y-2 mt-2">
            <input placeholder="Name" className="w-full border p-2 rounded" value={name} onChange={(e) => setName(e.target.value)} />
            <input placeholder="Price" type="number" step="0.01" className="w-full border p-2 rounded" value={price} onChange={(e) => setPrice(e.target.value)} />
            <input placeholder="Stock" type="number" className="w-full border p-2 rounded" value={stock} onChange={(e) => setStock(e.target.value)} />
            <div>
              <button className="px-3 py-1 bg-blue-600 text-white rounded">Add</button>
            </div>
          </form>
        </div>
        <div>
          <h3 className="font-semibold">Products</h3>
          <ul className="mt-2 space-y-2">
            {products.map((p) => (
              <li key={p.id} className="flex justify-between items-center border p-2 rounded">
                <div>
                  <div className="font-medium">{p.name}</div>
                  <div className="text-sm">Price: ${p.price.toFixed(2)} • Stock: {p.stock}</div>
                </div>
                <div className="flex gap-2">
                  <button className="px-2 py-1 border rounded" onClick={() => removeProduct(p.id)}>Remove</button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function ProductList({ onAdd }) {
  const [products, setProducts] = useState(getProducts());

  useEffect(() => {
    // listen for localStorage changes (in same tab not needed, but helpful if other tabs modify)
    const handler = () => setProducts(getProducts());
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, []);

  return (
    <div>
      <h3 className="font-semibold mb-2">Products</h3>
      <ul className="space-y-2">
        {products.map((p) => (
          <li key={p.id} className="flex justify-between items-center border p-3 rounded">
            <div>
              <div className="font-medium">{p.name}</div>
              <div className="text-sm">${p.price.toFixed(2)} • Stock: {p.stock}</div>
            </div>
            <div className="flex items-center gap-2">
              <input type="number" min="1" defaultValue={1} className="w-20 border p-1 rounded quantity-input" />
              <button
                className="px-3 py-1 bg-indigo-600 text-white rounded"
                onClick={(e) => {
                  const parent = e.target.closest('li');
                  const input = parent.querySelector('.quantity-input');
                  const qty = parseInt(input.value || '1', 10);
                  onAdd({ productId: p.id, name: p.name, price: p.price, quantity: qty, stock: p.stock });
                }}
              >
                Add to cart
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function UserPanel({ authHook }) {
  const { auth } = authHook;
  const dispatch = useDispatch();
  const cart = useSelector((s) => s.cart);
  const [msg, setMsg] = useState(null);
  const navigate = useNavigate();

  function handleAdd(payload) {
    // validate quantity not exceed stock
    if (payload.quantity <= 0) {
      setMsg({ text: 'Quantity must be at least 1', type: 'error' });
      return;
    }
    if (payload.quantity > payload.stock) {
      setMsg({ text: `Cannot add more than stock (${payload.stock})`, type: 'error' });
      return;
    }
    // find current cart item qty (if exists) and ensure combined <= stock
    const existing = cart.items.find((i) => i.productId === payload.productId);
    const existingQty = existing ? existing.quantity : 0;
    if (existingQty + payload.quantity > payload.stock) {
      setMsg({ text: `Total quantity would exceed stock (${payload.stock})`, type: 'error' });
      return;
    }
    dispatch(addToCart(payload));
    setMsg({ text: 'Added to cart', type: 'success' });
  }

  function viewCart() {
    navigate('/cart');
  }

  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold mb-4">User Panel</h2>
      <Message msg={msg?.text} type={msg?.type} onClose={() => setMsg(null)} />
      <div className="flex justify-between items-center mb-4">
        <div>Welcome, <strong>{auth.name}</strong></div>
        <div>
          <button onClick={viewCart} className="px-3 py-1 border rounded">View Cart ({cart.items.length})</button>
        </div>
      </div>
      <ProductList onAdd={handleAdd} />
    </div>
  );
}

function CartView() {
  const cart = useSelector((s) => s.cart);
  const dispatch = useDispatch();
  const [products, setProducts] = useState(getProducts());
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    const handler = () => setProducts(getProducts());
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, []);

  function changeQty(productId, qty) {
    const product = products.find((p) => p.id === productId);
    if (!product) {
      setMsg({ text: 'Product not found', type: 'error' });
      return;
    }
    if (qty < 1 || qty > product.stock) {
      setMsg({ text: `Quantity must be between 1 and ${product.stock}`, type: 'error' });
      return;
    }
    dispatch(updateQuantity({ productId, quantity: qty }));
  }

  function remove(productId) {
    dispatch(removeFromCart({ productId }));
  }

  function checkout() {
    // on checkout, reduce stocks and clear cart
    const prodMap = {};
    products.forEach((p) => (prodMap[p.id] = { ...p }));

    // validate quantities vs stock
    for (const item of cart.items) {
      const p = prodMap[item.productId];
      if (!p) {
        setMsg({ text: `Product ${item.name} no longer available`, type: 'error' });
        return;
      }
      if (item.quantity > p.stock) {
        setMsg({ text: `Insufficient stock for ${p.name}`, type: 'error' });
        return;
      }
      p.stock -= item.quantity;
    }

    // apply updated stocks
    const next = products.map((p) => ({ ...p, stock: prodMap[p.id] ? prodMap[p.id].stock : p.stock }));
    saveProducts(next);
    dispatch(clearCart());
    setProducts(next);
    setMsg({ text: 'Checkout complete — thank you!', type: 'success' });
  }

  const total = cart.items.reduce((s, it) => s + it.price * it.quantity, 0);

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h2 className="text-xl font-semibold mb-4">Your Cart</h2>
      <Message msg={msg?.text} type={msg?.type} onClose={() => setMsg(null)} />
      {cart.items.length === 0 ? (
        <div>Your cart is empty</div>
      ) : (
        <div>
          <ul className="space-y-3 mb-4">
            {cart.items.map((it) => {
              const prod = products.find((p) => p.id === it.productId);
              const max = prod ? prod.stock : it.quantity;
              return (
                <li key={it.productId} className="flex justify-between items-center border p-3 rounded">
                  <div>
                    <div className="font-medium">{it.name}</div>
                    <div className="text-sm">${it.price.toFixed(2)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      max={max}
                      value={it.quantity}
                      onChange={(e) => changeQty(it.productId, parseInt(e.target.value || '1', 10))}
                      className="w-20 border p-1 rounded"
                    />
                    <div className="w-24 text-right">${(it.price * it.quantity).toFixed(2)}</div>
                    <button className="px-2 py-1 border rounded" onClick={() => remove(it.productId)}>Remove</button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="flex justify-between items-center">
            <div className="font-semibold">Total: ${total.toFixed(2)}</div>
            <div className="flex gap-2">
              <button className="px-3 py-1 border rounded" onClick={() => dispatch(clearCart())}>Clear</button>
              <button className="px-3 py-1 bg-green-600 text-white rounded" onClick={checkout}>Checkout</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* --------------------- Main App --------------------- */
function AppShell() {
  const authHook = useAuth();
  const navigate = useNavigate();

  function onLogout() {
    authHook.logout();
    // also clear Redux-managed cart from localStorage on logout optionally
    // keep cart? We'll clear cart on logout for privacy
    store.dispatch(clearCart());
    LS.remove('cart');
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header auth={authHook.auth} onLogout={onLogout} />
      <main className="p-6">
        <Routes>
          <Route path="/" element={<Home authHook={authHook} />} />
          <Route path="/login" element={<Login authHook={authHook} />} />
          <Route path="/register" element={<Register authHook={authHook} />} />

          <Route
            path="/admin-panel"
            element={
              <ProtectedRoute auth={authHook.auth} allowedRoles={["Admin"]}>
                <AdminPanel authHook={authHook} />
              </ProtectedRoute>
            }
          />

          <Route
            path="/user-panel"
            element={
              <ProtectedRoute auth={authHook.auth} allowedRoles={["User"]}>
                <UserPanel authHook={authHook} />
              </ProtectedRoute>
            }
          />

          <Route
            path="/cart"
            element={
              <ProtectedRoute auth={authHook.auth} allowedRoles={["User"]}>
                <CartView />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function Home({ authHook }) {
  const auth = authHook.auth;
  if (!auth) return (
    <div className="max-w-xl mx-auto mt-8">
      <h2 className="text-lg font-semibold">Welcome</h2>
      <p className="mt-2">Please <Link to="/login" className="underline">Login</Link> or <Link to="/register" className="underline">Register</Link>.</p>
    </div>
  );
  if (auth.role === 'Admin') return <Navigate to="/admin-panel" replace />;
  return <Navigate to="/user-panel" replace />;
}

/* --------------------- Render App --------------------- */
function Root() {
  return (
    <Provider store={store}>
      <Router>
        <AppShell />
      </Router>
    </Provider>
  );
}

// If using create-react-app, this code will mount the app. If your project already calls createRoot elsewhere, instead export Root as default.
const el = document.getElementById('root');
if (el) {
  createRoot(el).render(<Root />);
}

export default Root;
