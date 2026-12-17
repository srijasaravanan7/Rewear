import { useState, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate
} from "react-router-dom";
import { formatCurrency } from "./currency";
import { API_URL } from "./api";

import Login from "./login";
import Signup from "./Signup";
import ProductDetails from "./ProductDetails";
import SellProduct from "./SellProduct";
import Chat from "./Chat";
import MyOrders from "./MyOrders";
import MyProducts from "./MyProducts";
import Checkout from "./Checkout";
import Messages from "./Messages";
import IncomingOrders from "./IncomingOrders";
import Notifications from "./Notifications";
import Profile from "./Profile";
import AdminDashboard from "./AdminDashboard";
import Terms from "./Terms";
import Privacy from "./Privacy";
import AppLayout from "./AppLayout";
import { disconnectSocket } from "./socket";
import "./App.css";

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

function AppPages() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authChecked, setAuthChecked] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productsError, setProductsError] = useState("");

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Always require a fresh sign-in on open/refresh (do not auto-restore session).
    disconnectSocket();
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setCurrentUser(null);
    setIsLoggedIn(false);
    setAuthChecked(true);
  }, []);

  const categories = [
    { name: "Fashion", icon: "👗" },
    { name: "Electronics", icon: "📱" },
    { name: "Books", icon: "📚" },
    { name: "Home Decor", icon: "🪴" },
    { name: "Kitchen", icon: "🍳" },
    { name: "Furniture", icon: "🛋️" }
  ];

  // Convert MongoDB product format to frontend format
  const formatProduct = (product) => ({
    ...product,
    id: product._id || product.id,
    name: product.title || product.name || "Untitled Product",
    image: product.image || "",
    condition: product.condition || "Used",
    price: product.price || 0,
    originalPrice: product.originalPrice || null,
    category: product.category || "",
    description: product.description || "",
    status: product.status || "Available",
    seller: product.seller || null
  });

  // GET ALL PRODUCTS - PUBLIC API
  const loadProducts = async () => {
    try {
      setLoadingProducts(true);
      setProductsError("");

      const response = await fetch(`${API_URL}/products`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load products");
      }

      const allProducts = (data.products || []).map(formatProduct);
      setProducts(allProducts);

    } catch (error) {
      console.error("Product loading error:", error);
      setProductsError(
        "Unable to load products right now. Please try again."
      );
    } finally {
      setLoadingProducts(false);
    }
  };

  // Load products for everyone (public browsing)
  useEffect(() => {
    loadProducts();

    // Refresh listings when the user comes back to the tab,
    // so newly listed products from other users appear.
    const refreshProducts = () => loadProducts();

    window.addEventListener("focus", refreshProducts);

    return () => {
      window.removeEventListener("focus", refreshProducts);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Support links such as /home#products from the global navigation.
  useEffect(() => {
    if (!location.hash) return undefined;

    const targetId = location.hash.replace("#", "");
    const timer = setTimeout(() => {
      document
        .getElementById(targetId)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);

    return () => clearTimeout(timer);
  }, [location.hash]);

  // FILTER PRODUCTS
  const filteredProducts = products.filter((product) => {
    const matchesCategory =
      selectedCategory === "All" ||
      product.category === selectedCategory;

    const matchesSearch =
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (product.description || "")
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  // ADD PRODUCT TO MONGODB
  const handleAddProduct = async (newProduct) => {
    const token = localStorage.getItem("token");

    if (!token) {
      alert("Please login again.");
      navigate("/signin");
      return;
    }

    try {
      if (!newProduct?._id) {
        const productData = {
          title: newProduct.title || newProduct.name,
          description: newProduct.description,
          price: Number(newProduct.price),
          originalPrice:
            newProduct.originalPrice === undefined ||
            newProduct.originalPrice === null ||
            newProduct.originalPrice === ""
              ? null
              : Number(newProduct.originalPrice),
          category: newProduct.category,
          condition: newProduct.condition,
          image: newProduct.image || ""
        };

        const response = await fetch(`${API_URL}/products/add`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(productData)
        });

        const contentType = response.headers.get("content-type") || "";
        const isJson = contentType.includes("application/json");
        const data = isJson ? await response.json() : null;

        if (!response.ok) {
          const message =
            data?.message ||
            (response.status === 401
              ? "Please login again to list a product."
              : response.status === 404
                ? "Listing endpoint not found. Please check API configuration."
                : "Product upload failed");
          throw new Error(message);
        }
      }

      await loadProducts();

      setSelectedCategory("All");
      setSearchTerm("");

      alert("Product listed successfully!");

      navigate("/home");
    } catch (error) {
      console.error("Add product error:", error);
      alert(error.message || "Unable to upload product.");
    }
  };

  // LOGIN
  const handleLogin = async (email, password) => {
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Invalid email or password");
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user || {}));

      setCurrentUser(data.user || null);
      setIsLoggedIn(true);
      navigate("/home");

    } catch (error) {
      alert("Unable to connect to server. Please try again.");
    }
  };

  // LOGOUT
  const handleLogout = () => {
    disconnectSocket();
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setCurrentUser(null);
    setIsLoggedIn(false);
    setProducts([]);
    setSelectedCategory("All");
    setSearchTerm("");

    navigate("/signin");
  };

  const homePage = (
    <main className="rewear-home">

      {/* HERO */}
      <section className="home-hero">
        <p className="home-tag">
          WELCOME TO REWEAR
        </p>

        <h1>
          Give Your Products<br />
          A Second Life.
        </h1>

        <p>
          Discover pre-loved treasures, sell things you no longer need,
          <br />
          and make sustainable shopping simple.
        </p>

        <button
          onClick={() =>
            document
              .getElementById("products")
              ?.scrollIntoView({ behavior: "smooth" })
          }
        >
          Explore Products
        </button>
      </section>

      {/* SEARCH */}
      <section className="home-search">
        <h2>Find What You Love</h2>

        <p>
          Search for pre-loved products at great prices.
        </p>

        <input
          type="text"
          placeholder="Search clothes, electronics, books..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        <button
          onClick={() =>
            document
              .getElementById("product-list")
              ?.scrollIntoView({ behavior: "smooth" })
          }
        >
          Search
        </button>
      </section>

      {/* CATEGORIES */}
      <section
        className="home-categories"
        id="products"
      >
        <h2>Explore Categories</h2>

        <p>
          Find something special for your everyday life.
        </p>

        <div className="category-grid">
          {categories.map((category) => (
            <div
              key={category.name}
              className={`category-card ${
                selectedCategory === category.name
                  ? "active-category"
                  : ""
              }`}
              onClick={() =>
                setSelectedCategory(category.name)
              }
            >
              <span>{category.icon}</span>
              <h3>{category.name}</h3>
            </div>
          ))}
        </div>

        <div className="selected-category">
          <p>
            Selected Category:{" "}
            <strong>{selectedCategory}</strong>
          </p>

          <button
            onClick={() => {
              setSelectedCategory("All");
              setSearchTerm("");
            }}
          >
            Clear Filters
          </button>
        </div>
      </section>

      {/* PRODUCTS */}
      <section
        className="home-products"
        id="product-list"
      >
        <h2>
          {selectedCategory === "All"
            ? "Explore Products"
            : selectedCategory + " Products"}
        </h2>

        <p>
          Discover affordable pre-loved products.
        </p>

        {loadingProducts ? (
          <p>Loading products...</p>
        ) : productsError ? (
          <div className="orders-state orders-error">
            <p>{productsError}</p>
            <button onClick={loadProducts}>Try Again</button>
          </div>
        ) : (
          <div className="product-grid">
            {filteredProducts.length > 0 ? (
              filteredProducts.map((product) => (
                <div
                  className="product-card"
                  key={product.id}
                >
                  {product.image && (
                    <img
                      src={product.image}
                      alt={product.name}
                    />
                  )}

                  <div className="product-info">
                    <p className="product-condition">
                      {product.condition}
                    </p>

                    <h3>{product.name}</h3>

                    <p className="product-category">
                      {product.category}
                    </p>

                    <h3 className="product-price">
                      {formatCurrency(product.price)}
                    </h3>

                    <button
                      onClick={() =>
                        navigate(`/product/${product.id}`)
                      }
                    >
                      View Product
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="no-products">
                <p>
                  No products found
                  {searchTerm ? ` for "${searchTerm}"` : ""}.
                </p>

                {(searchTerm || selectedCategory !== "All") && (
                  <button
                    onClick={() => {
                      setSelectedCategory("All");
                      setSearchTerm("");
                    }}
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* ABOUT */}
      <section
        id="about"
        className="home-about"
      >
        <h2>About ReWear</h2>

        <p>
          ReWear gives pre-loved products a second life.
          Discover useful products, buy and sell with ease.
        </p>
      </section>

    </main>
  );

  return (
    <Routes>

      {/* ROOT */}
      <Route
        path="/"
        element={<Navigate to="/signin" replace />}
      />

      {/* LOGIN */}
      <Route
        path="/signin"
        element={
          isLoggedIn ? (
            <Navigate to="/home" replace />
          ) : (
            <Login
              onSwitchToSignup={() => navigate("/signup")}
              onLogin={handleLogin}
            />
          )
        }
      />

      {/* SIGNUP */}
      <Route
        path="/signup"
        element={
          <Signup
            onSwitchToLogin={() => navigate("/signin")}
          />
        }
      />

      {/* SHARED LAYOUT: GLOBAL NAV + FOOTER ON ALL MARKETPLACE PAGES */}
      <Route
        element={
          <AppLayout
            isLoggedIn={isLoggedIn}
            currentUser={currentUser}
            onLogout={handleLogout}
          />
        }
      >
        {/* HOME */}
        <Route
          path="/home"
          element={
            isLoggedIn ? homePage : <Navigate to="/signin" replace />
          }
        />

        {/* TERMS & CONDITIONS */}
        <Route path="/terms" element={<Terms />} />

        {/* PRIVACY POLICY */}
        <Route path="/privacy" element={<Privacy />} />

        {/* PRODUCT DETAILS */}
        <Route
          path="/product/:id"
          element={
            isLoggedIn ? (
              <ProductDetails
                products={products}
                isLoggedIn={isLoggedIn}
                currentUser={currentUser}
              />
            ) : (
              <Navigate to="/signin" replace />
            )
          }
        />

        {/* CHECKOUT - COD PURCHASE */}
        <Route
          path="/checkout/:id"
          element={
            isLoggedIn ? (
              <Checkout products={products} onOrderPlaced={loadProducts} />
            ) : (
              <Navigate to="/signin" replace />
            )
          }
        />

        {/* CHAT */}
        <Route
          path="/chat/:id/:userId"
          element={
            isLoggedIn ? (
              <Chat />
            ) : (
              <Navigate to="/signin" replace />
            )
          }
        />

        {/* MESSAGES / INBOX */}
        <Route
          path="/messages"
          element={
            isLoggedIn ? (
              <Messages />
            ) : (
              <Navigate to="/signin" replace />
            )
          }
        />

        {/* NOTIFICATIONS */}
        <Route
          path="/notifications"
          element={
            isLoggedIn ? (
              <Notifications />
            ) : (
              <Navigate to="/signin" replace />
            )
          }
        />

        {/* PROFILE */}
        <Route
          path="/profile"
          element={
            isLoggedIn ? (
              <Profile onLogout={handleLogout} currentUser={currentUser} />
            ) : (
              <Navigate to="/signin" replace />
            )
          }
        />
        <Route
          path="/admin"
          element={
            !isLoggedIn ? (
              <Navigate to="/signin" replace />
            ) : authChecked && currentUser?.role !== "admin" ? (
              <Navigate to="/home" replace />
            ) : (
              <AdminDashboard currentUser={currentUser} />
            )
          }
        />

        {/* SELLER ORDER REQUESTS */}
        <Route
          path="/seller-orders"
          element={
            isLoggedIn ? (
              <IncomingOrders />
            ) : (
              <Navigate to="/signin" replace />
            )
          }
        />

        {/* SELL PRODUCT */}
        <Route
          path="/sell"
          element={
            isLoggedIn ? (
              <SellProduct onAddProduct={handleAddProduct} />
            ) : (
              <Navigate to="/signin" replace />
            )
          }
        />

        {/* MY ORDERS (alias) */}
        <Route
          path="/orders"
          element={
            isLoggedIn ? (
              <Navigate to="/my-orders" replace />
            ) : (
              <Navigate to="/signin" replace />
            )
          }
        />

        {/* MY ORDERS */}
        <Route
          path="/my-orders"
          element={
            isLoggedIn ? (
              <MyOrders />
            ) : (
              <Navigate to="/signin" replace />
            )
          }
        />

        {/* MY PRODUCTS - SELLER DASHBOARD */}
        <Route
          path="/my-products"
          element={
            isLoggedIn ? (
              <MyProducts />
            ) : (
              <Navigate to="/signin" replace />
            )
          }
        />
      </Route>

      {/* UNKNOWN ROUTE */}
      <Route
        path="*"
        element={
          <Navigate to={isLoggedIn ? "/home" : "/signin"} replace />
        }
      />

    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppPages />
    </BrowserRouter>
  );
}

export default App;




