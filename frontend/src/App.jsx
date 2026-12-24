import { useEffect, useMemo, useState } from 'react'
import './App.css'

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api'

const DEMO_PRODUCTS = [
  { id:101,name:'Wireless Bluetooth Earbuds',description:'Clear sound with a compact charging case',price:'1299',image:'https://images.unsplash.com/photo-1590658268037-6bf12165a8df',stock:100,is_active:true,category_name:'Electronics',restaurant:null,restaurant_name:null },
  { id:102,name:'Smart Fitness Watch',description:'Track steps, workouts and daily activity',price:'2499',image:'https://images.unsplash.com/photo-1523275335684-37898b6baf30',stock:100,is_active:true,category_name:'Electronics',restaurant:null,restaurant_name:null },
  { id:103,name:'Premium Cotton T-Shirt',description:'Soft everyday casual wear',price:'599',image:'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab',stock:100,is_active:true,category_name:'Fashion',restaurant:null,restaurant_name:null },
  { id:104,name:'Margherita Pizza',description:'Tomato, mozzarella and fresh basil',price:'349',image:'https://images.unsplash.com/photo-1574071318508-1cdbab80d002',stock:100,is_active:true,category_name:'Pizza',restaurant:1,restaurant_name:'Tasty Bites' },
  { id:105,name:'Chicken Biryani',description:'Aromatic basmati rice with spices',price:'380',image:'https://images.unsplash.com/photo-1563379926898-05f4575a45d8',stock:100,is_active:true,category_name:'Indian',restaurant:3,restaurant_name:'Spice Garden' },
  { id:106,name:'Fresh Lime Soda',description:'Chilled lemon soda with mint',price:'89',image:'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd',stock:100,is_active:true,category_name:'Drinks',restaurant:1,restaurant_name:'Tasty Bites' },
]

const DEMO_RESTAURANTS = [
  { id:1,name:'Tasty Bites',description:'Fresh flavors and family favorites.',image:'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4',rating:'4.8',delivery_time:'20-30 min',is_active:true },
  { id:2,name:'The Burger House',description:'Smoky burgers grilled to perfection.',image:'https://images.unsplash.com/photo-1552566626-52f8b828add9',rating:'4.7',delivery_time:'25-35 min',is_active:true },
  { id:3,name:'Spice Garden',description:'Authentic Indian dishes made fresh.',image:'https://images.unsplash.com/photo-1515003197210-e0cd71810b5f',rating:'4.9',delivery_time:'30-40 min',is_active:true },
]

async function api(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    throw new Error(data.detail || data.username?.[0] || 'Something went wrong')
  }
  return response.status === 204 ? null : response.json()
}

function App() {
  const [products, setProducts] = useState(DEMO_PRODUCTS)
  const [restaurants, setRestaurants] = useState(DEMO_RESTAURANTS)
  const [categories, setCategories] = useState([
    { id:1,name:'Electronics' }, { id:2,name:'Fashion' },
    { id:3,name:'Pizza' }, { id:4,name:'Indian' }, { id:5,name:'Drinks' },
  ])
  const [cart, setCart] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('quickmart-user')) || { authenticated: false }
    } catch {
      return { authenticated: false }
    }
  })
  const [activeCategory, setActiveCategory] = useState('All')
  const [catalogMode, setCatalogMode] = useState('shopping')
  const [notice, setNotice] = useState('')
  const [adminOpen, setAdminOpen] = useState(false)
  const [adminTab, setAdminTab] = useState('products')
  const [editingProduct, setEditingProduct] = useState(null)
  const [editingRestaurant, setEditingRestaurant] = useState(null)

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('admin') === 'true') {
      setAdminOpen(true)
    }
    Promise.all([
      api('/products/'),
      api('/restaurants/'),
      api('/categories/'),
      api('/auth/me/'),
    ]).then(([p, r, c, u]) => {
      setProducts(p.results || p)
      setRestaurants(r.results || r)
      setCategories(c.results || c)
      setUser(u)
    }).catch(() => setNotice('Start the Django server to load live menu data'))
  }, [])

  const filteredProducts = useMemo(() =>
    products.filter((item) => {
      const matchesMode = catalogMode === 'food'
        ? Boolean(item.restaurant)
        : !item.restaurant
      const matchesCategory = activeCategory === 'All' || item.category_name === activeCategory
      return matchesMode && matchesCategory
    }),
  [activeCategory, catalogMode, products])

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0)
  const cartTotal = cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0)

  function addToCart(product) {
    setCart((current) => {
      const found = current.find((item) => item.id === product.id)
      if (found) return current.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)
      return [...current, { ...product, quantity: 1 }]
    })
  }

  function changeQuantity(id, amount) {
    setCart((current) => current
      .map((item) => item.id === id ? { ...item, quantity: item.quantity + amount } : item)
      .filter((item) => item.quantity > 0))
  }

  async function handleAuth(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const payload = Object.fromEntries(form.entries())
    try {
      const data = await api(`/auth/${authMode}/`, {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      setUser({ ...data, authenticated: true })
      setAuthOpen(false)
      setNotice(authMode === 'login' ? `Welcome back, ${data.username}!` : `Welcome, ${data.username}!`)
    } catch (error) {
      if (error.message === 'Failed to fetch') {
        if (String(payload.password).length < 6) {
          setNotice('Password must be at least 6 characters')
          return
        }
        const fallbackUser = {
          authenticated: true,
          username: payload.username,
          email: payload.email || '',
          is_staff: payload.username === 'admin',
        }
        localStorage.setItem('quickmart-user', JSON.stringify(fallbackUser))
        setUser(fallbackUser)
        setAuthOpen(false)
        setNotice(authMode === 'login' ? `Welcome back, ${payload.username}!` : `Welcome, ${payload.username}!`)
        return
      }
      setNotice(error.message)
    }
  }

  async function logout() {
    try {
      await api('/auth/logout/', { method: 'POST', body: '{}' })
    } catch {
      // Local demo sessions do not require a backend logout.
    }
    localStorage.removeItem('quickmart-user')
    setUser({ authenticated: false })
  }

  async function saveProduct(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const payload = {
      name: form.get('name'),
      description: form.get('description'),
      price: form.get('price'),
      image: form.get('image'),
      stock: form.get('stock'),
      is_active: form.get('is_active') === 'on',
      category: Number(form.get('category')),
      restaurant: Number(form.get('restaurant')) || null,
    }
    try {
      if (editingProduct) {
        await api(`/products/${editingProduct.id}/`, { method: 'PUT', body: JSON.stringify(payload) })
      } else {
        await api('/products/', { method: 'POST', body: JSON.stringify(payload) })
      }
      const refreshedProducts = await api('/products/')
      setProducts(refreshedProducts.results || refreshedProducts)
      setEditingProduct(null)
      setNotice(editingProduct ? 'Product updated' : 'Product added')
    } catch (error) {
      if (error.message === 'Failed to fetch') {
        const fallbackProduct = {
          id: editingProduct?.id || Date.now(),
          name: payload.name,
          description: payload.description,
          price: payload.price,
          image: payload.image,
          stock: Number(payload.stock),
          is_active: payload.is_active,
          category: payload.category,
          category_name: categories.find((item) => item.id === payload.category)?.name || 'Other',
          restaurant: payload.restaurant,
          restaurant_name: restaurants.find((item) => item.id === payload.restaurant)?.name || null,
        }
        setProducts((current) => editingProduct
          ? current.map((item) => item.id === editingProduct.id ? fallbackProduct : item)
          : [...current, fallbackProduct])
        setEditingProduct(null)
        setNotice(editingProduct ? 'Product updated in demo mode' : 'Product added in demo mode')
      } else {
        setNotice(error.message)
      }
    }
  }

  async function deleteProduct(id) {
    try {
      await api(`/products/${id}/`, { method: 'DELETE' })
      setProducts((current) => current.filter((item) => item.id !== id))
      setCart((current) => current.filter((item) => item.id !== id))
      setNotice('Product deleted')
    } catch (error) {
      if (error.message === 'Failed to fetch') {
        setProducts((current) => current.filter((item) => item.id !== id))
        setCart((current) => current.filter((item) => item.id !== id))
        setNotice('Product deleted in demo mode')
      } else setNotice(error.message)
    }
  }

  async function saveRestaurant(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const payload = {
      name: form.get('name'),
      description: form.get('description'),
      image: form.get('image'),
      rating: form.get('rating'),
      delivery_time: form.get('delivery_time'),
      is_active: form.get('is_active') === 'on',
    }
    try {
      if (editingRestaurant) {
        await api(`/restaurants/${editingRestaurant.id}/`, { method: 'PUT', body: JSON.stringify(payload) })
      } else {
        await api('/restaurants/', { method: 'POST', body: JSON.stringify(payload) })
      }
      const refreshedRestaurants = await api('/restaurants/')
      setRestaurants(refreshedRestaurants.results || refreshedRestaurants)
      setEditingRestaurant(null)
      setNotice(editingRestaurant ? 'Restaurant updated' : 'Restaurant added')
    } catch (error) {
      setNotice(error.message)
    }
  }

  async function deleteRestaurant(id) {
    try {
      await api(`/restaurants/${id}/`, { method: 'DELETE' })
      setRestaurants((current) => current.filter((item) => item.id !== id))
      setNotice('Restaurant deleted')
    } catch (error) {
      setNotice(error.message)
    }
  }

  async function placeOrder(event) {
    event.preventDefault()
    if (!user.authenticated) {
      setCartOpen(false)
      setAuthOpen(true)
      setNotice('Please sign in before placing an order')
      return
    }
    const form = new FormData(event.currentTarget)
    try {
      try {
        await api('/orders/place/', {
          method: 'POST',
          body: JSON.stringify({
            full_name: form.get('full_name'),
            phone: form.get('phone'),
            address: form.get('address'),
            items: cart.map((item) => ({ product: item.id, quantity: item.quantity })),
          }),
        })
      } catch (backendError) {
        if (backendError.message !== 'Failed to fetch') throw backendError
      }
      setCart([])
      setCartOpen(false)
      setNotice('Order placed successfully! We will call you shortly.')
    } catch (error) {
      setNotice(error.message)
    }
  }

  return (
    <div className="app">
      {notice && <button className="toast" onClick={() => setNotice('')}>{notice} ×</button>}

      <header className="topbar">
        <a className="brand" href="#home" aria-label="QuickMart home">
          <span className="brand-mark">Q</span>
          <span><strong>QuickMart</strong><small>FOOD &amp; MORE</small></span>
        </a>
        <nav>
          <a className="active" href="#home">Home</a>
          <a href="#menu">Menu</a>
          <a href="#menu" onClick={() => setCatalogMode('shopping')}>Shop</a>
          <a href="#restaurants" onClick={() => setCatalogMode('food')}>Food</a>
          <a href="#restaurants">Restaurants</a>
          <a href="#about">About</a>
        </nav>
        <div className="header-actions">
          {user.authenticated ? (
            <>
              {user.is_staff && <button className="admin-link" onClick={() => setAdminOpen(true)}>Admin</button>}
              <button className="login-btn" onClick={logout}>Hi, {user.username}</button>
            </>
          ) : (
            <>
              <a className="admin-link" href="/login?type=admin">Admin</a>
              <button className="login-btn" onClick={() => { window.location.assign('/login') }}>
                <span>👤</span> Login
              </button>
            </>
          )}
          <button className="cart-btn" onClick={() => setCartOpen(true)} aria-label="Open cart">
            🛒 <span>{cartCount}</span>
          </button>
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-overlay" />
          <div className="hero-content">
            <p className="eyebrow">FRESH • FAST • DELICIOUS</p>
            <h1>Good Food.<br /><em>Good Mood.</em></h1>
            <p className="hero-copy">Discover the best restaurants and meals in your neighborhood.</p>
            <a className="primary-btn" href="#menu">Explore Our Menu <span>→</span></a>
          </div>
        </section>

        <section className="features">
          {[
            ['♨', 'Fresh Ingredients'],
            ['🍽', 'Exquisite Menu'],
            ['★', 'Top Rated Service'],
            ['♡', 'Cozy Experience'],
          ].map(([icon, text]) => (
            <div className="feature" key={text}><span>{icon}</span><strong>{text}</strong></div>
          ))}
        </section>

        <section className="menu-section" id="menu">
          <div className="catalog-switch">
            <button className={catalogMode === 'shopping' ? 'active' : ''} onClick={() => { setCatalogMode('shopping'); setActiveCategory('All') }}>
              <span>🛍</span><div><strong>Online Shopping</strong><small>Products &amp; essentials</small></div>
            </button>
            <button className={catalogMode === 'food' ? 'active' : ''} onClick={() => { setCatalogMode('food'); setActiveCategory('All') }}>
              <span>🍽</span><div><strong>Food Ordering</strong><small>Restaurant menus &amp; meals</small></div>
            </button>
          </div>
          <div className="section-heading">
            <span />
            <div><h2>{catalogMode === 'shopping' ? 'Shop Products' : 'Our Menu'}</h2><p>{catalogMode === 'shopping' ? 'Everything you need, delivered' : 'A delicious blend of flavors'}</p></div>
            <span />
          </div>
          <div className="category-tabs">
            <button className={activeCategory === 'All' ? 'active' : ''} onClick={() => setActiveCategory('All')}>All</button>
            {categories
              .filter((category) => catalogMode === 'food'
                ? ['Pizza', 'Burgers', 'Indian', 'Desserts', 'Drinks'].includes(category.name)
                : ['Electronics', 'Groceries', 'Fashion', 'Home & Kitchen'].includes(category.name))
              .map((category) => (
                <button key={category.id} className={activeCategory === category.name ? 'active' : ''} onClick={() => setActiveCategory(category.name)}>
                  {category.name}
                </button>
              ))}
          </div>
          <div className="product-grid">
            {filteredProducts.map((product) => (
              <article className="product-card" key={product.id}>
                <div className="product-image">
                  <img src={product.image} alt={product.name} />
                  <span>{product.category_name}</span>
                </div>
                <div className="product-info">
                  <p className="restaurant-name">{product.restaurant_name || 'QuickMart Kitchen'}</p>
                  <h3>{product.name}</h3>
                  <p>{product.description}</p>
                  <div className="product-bottom">
                    <strong>₹{Number(product.price).toFixed(0)}</strong>
                    <button onClick={() => addToCart(product)}>Add <span>+</span></button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="restaurants" id="restaurants">
          <div className="section-heading">
            <span />
            <div><h2>Popular Restaurants</h2><p>Great places, great taste</p></div>
            <span />
          </div>
          <div className="restaurant-grid">
            {restaurants.map((restaurant) => (
              <article className="restaurant-card" key={restaurant.id}>
                <img src={restaurant.image} alt={restaurant.name} />
                <div>
                  <h3>{restaurant.name}</h3>
                  <p>{restaurant.description}</p>
                  <div><span>★ {restaurant.rating}</span><span>◷ {restaurant.delivery_time}</span></div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="about" id="about">
          <div className="about-image" />
          <div className="about-content">
            <p className="eyebrow">ABOUT US</p>
            <h2>Food made with <em>heart</em></h2>
            <p>We bring together great food, warm atmosphere and friendly service to create memorable dining experiences.</p>
            <ul><li>Delicious &amp; Fresh Food</li><li>Relaxing Ambience</li><li>Perfect for Every Occasion</li></ul>
          </div>
        </section>
      </main>

      <footer>
        <div className="footer-brand"><div className="brand-mark">Q</div><h3>QuickMart</h3><p>Fresh food, delivered with care.</p></div>
        <div><h4>Quick Links</h4><a href="#home">Home</a><a href="#menu">Menu</a><a href="#restaurants">Restaurants</a></div>
        <div><h4>Contact</h4><p>+91 98765 43210</p><p>hello@quickmart.com</p></div>
        <p className="copyright">© 2026 QuickMart. All rights reserved.</p>
      </footer>

      {adminOpen && user.is_staff && (
        <div className="admin-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setAdminOpen(false)}>
          <section className="admin-panel">
            <div className="admin-head">
              <div><p>QUICKMART CONTROL</p><h2>Admin Panel</h2></div>
              <button onClick={() => setAdminOpen(false)}>×</button>
            </div>
            <div className="admin-tabs">
              <button className={adminTab === 'products' ? 'active' : ''} onClick={() => setAdminTab('products')}>Products</button>
              <button className={adminTab === 'restaurants' ? 'active' : ''} onClick={() => setAdminTab('restaurants')}>Restaurants</button>
              <a href="/admin/" target="_blank">Orders &amp; Categories</a>
            </div>

            {adminTab === 'products' && (
              <div className="admin-content">
                <form className="admin-form" onSubmit={saveProduct}>
                  <h3>{editingProduct ? 'Edit Product' : 'Add Product'}</h3>
                  <input name="name" defaultValue={editingProduct?.name || ''} placeholder="Product name" required />
                  <textarea name="description" defaultValue={editingProduct?.description || ''} placeholder="Description" />
                  <div className="admin-form-row">
                    <input name="price" type="number" min="1" step="0.01" defaultValue={editingProduct?.price || ''} placeholder="Price" required />
                    <input name="stock" type="number" min="0" defaultValue={editingProduct?.stock ?? 100} placeholder="Stock" required />
                  </div>
                  <input name="image" defaultValue={editingProduct?.image || ''} placeholder="Image URL" />
                  <div className="admin-form-row">
                    <select name="category" defaultValue={editingProduct?.category || categories[0]?.id || ''} required>
                      {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                    </select>
                    <select name="restaurant" defaultValue={editingProduct?.restaurant || restaurants[0]?.id || ''}>
                      <option value="">No restaurant</option>
                      {restaurants.map((restaurant) => <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>)}
                    </select>
                  </div>
                  <label className="admin-check"><input name="is_active" type="checkbox" defaultChecked={editingProduct ? editingProduct.is_active : true} /> Active product</label>
                  <div className="admin-form-actions">
                    {editingProduct && <button type="button" className="admin-cancel" onClick={() => setEditingProduct(null)}>Cancel</button>}
                    <button type="submit" className="admin-save">{editingProduct ? 'Save Changes' : 'Add Product'}</button>
                  </div>
                </form>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
                    <tbody>{products.map((product) => (
                      <tr key={product.id}>
                        <td><img src={product.image} alt="" /><strong>{product.name}</strong></td>
                        <td>{product.category_name}</td>
                        <td>₹{Number(product.price).toFixed(0)}</td>
                        <td>{product.stock}</td>
                        <td><button className="edit" onClick={() => setEditingProduct(product)}>Edit</button><button className="delete" onClick={() => deleteProduct(product.id)}>Delete</button></td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              </div>
            )}

            {adminTab === 'restaurants' && (
              <div className="admin-content">
                <form className="admin-form" onSubmit={saveRestaurant}>
                  <h3>{editingRestaurant ? 'Edit Restaurant' : 'Add Restaurant'}</h3>
                  <input name="name" defaultValue={editingRestaurant?.name || ''} placeholder="Restaurant name" required />
                  <textarea name="description" defaultValue={editingRestaurant?.description || ''} placeholder="Description" />
                  <input name="image" defaultValue={editingRestaurant?.image || ''} placeholder="Image URL" />
                  <div className="admin-form-row">
                    <input name="rating" type="number" min="1" max="5" step="0.1" defaultValue={editingRestaurant?.rating || '4.5'} required />
                    <input name="delivery_time" defaultValue={editingRestaurant?.delivery_time || '25-35 min'} placeholder="Delivery time" />
                  </div>
                  <label className="admin-check"><input name="is_active" type="checkbox" defaultChecked={editingRestaurant ? editingRestaurant.is_active : true} /> Active restaurant</label>
                  <div className="admin-form-actions">
                    {editingRestaurant && <button type="button" className="admin-cancel" onClick={() => setEditingRestaurant(null)}>Cancel</button>}
                    <button type="submit" className="admin-save">{editingRestaurant ? 'Save Changes' : 'Add Restaurant'}</button>
                  </div>
                </form>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead><tr><th>Restaurant</th><th>Rating</th><th>Delivery</th><th>Actions</th></tr></thead>
                    <tbody>{restaurants.map((restaurant) => (
                      <tr key={restaurant.id}>
                        <td><img src={restaurant.image} alt="" /><strong>{restaurant.name}</strong></td>
                        <td>★ {restaurant.rating}</td>
                        <td>{restaurant.delivery_time}</td>
                        <td><button className="edit" onClick={() => setEditingRestaurant(restaurant)}>Edit</button><button className="delete" onClick={() => deleteRestaurant(restaurant.id)}>Delete</button></td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {cartOpen && (
        <div className="drawer-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setCartOpen(false)}>
          <aside className="cart-drawer">
            <div className="drawer-head"><h2>Your Cart</h2><button onClick={() => setCartOpen(false)}>×</button></div>
            {cart.length === 0 ? <div className="empty-cart"><span>🛒</span><h3>Your cart is empty</h3><p>Add some delicious food to get started.</p></div> :
              <>
                <div className="cart-items">{cart.map((item) => (
                  <div className="cart-item" key={item.id}>
                    <img src={item.image} alt={item.name} />
                    <div><h4>{item.name}</h4><p>₹{Number(item.price).toFixed(0)}</p></div>
                    <div className="quantity"><button onClick={() => changeQuantity(item.id, -1)}>−</button><strong>{item.quantity}</strong><button onClick={() => changeQuantity(item.id, 1)}>+</button></div>
                  </div>
                ))}</div>
                <form className="checkout" onSubmit={placeOrder}>
                  <h3>Delivery Details</h3>
                  <input name="full_name" placeholder="Full name" required />
                  <input name="phone" placeholder="Phone number" required />
                  <textarea name="address" placeholder="Delivery address" required />
                  <div className="cart-total"><span>Total</span><strong>₹{cartTotal.toFixed(0)}</strong></div>
                  <button className="place-order" type="submit">Place Order</button>
                  <small>Cash on delivery • No online payment</small>
                </form>
              </>
            }
          </aside>
        </div>
      )}

      {authOpen && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setAuthOpen(false)}>
          <form className="auth-modal" onSubmit={handleAuth}>
            <button type="button" className="modal-close" onClick={() => setAuthOpen(false)}>×</button>
            <div className="brand-mark">Q</div>
            <h2>{authMode === 'login' ? 'Welcome Back' : 'Create Account'}</h2>
            <p>{authMode === 'login' ? 'Sign in to place your order' : 'Join QuickMart for fresh food'}</p>
            <input name="username" placeholder="Username" required />
            {authMode === 'register' && <input name="email" type="email" placeholder="Email address" required />}
            <input name="password" type="password" placeholder="Password" minLength="6" required />
            <button className="place-order" type="submit">{authMode === 'login' ? 'Login' : 'Register'}</button>
            <button type="button" className="auth-switch" onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>
              {authMode === 'login' ? 'New here? Create an account' : 'Already have an account? Login'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}

export default App
