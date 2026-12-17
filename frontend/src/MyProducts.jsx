import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatCurrency } from "./currency";
import { readImageFile } from "./imageUtils";

const API_URL = "http://localhost:5000/api";

const CATEGORIES = [
  "Fashion",
  "Electronics",
  "Books",
  "Home Decor",
  "Kitchen",
  "Furniture"
];

const CONDITIONS = ["Like New", "Good", "Fair", "Used"];

function MyProducts() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  const getToken = () => localStorage.getItem("token");

  const loadMyProducts = async () => {
    const token = getToken();

    if (!token) {
      navigate("/signin");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/products/my-products`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load your products");
      }

      setProducts(data.products || []);

    } catch (err) {
      setError(err.message || "Unable to load your products");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMyProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startEdit = (product) => {
    setEditing({
      _id: product._id,
      title: product.title || product.name || "",
      description: product.description || "",
      category: product.category || "Fashion",
      condition: product.condition || "Like New",
      originalPrice: product.originalPrice ?? "",
      price: product.price ?? "",
      image: product.image || ""
    });
  };

  const handleEditImage = async (e) => {
    const file = e.target.files[0];

    if (!file) return;

    try {
      const imageData = await readImageFile(file);
      setEditing((current) => ({ ...current, image: imageData }));
    } catch (err) {
      alert(err.message || "Unable to load the selected image.");
      e.target.value = "";
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (Number(editing.price) <= 0) {
      alert("Selling price must be greater than zero.");
      return;
    }

    if (
      editing.originalPrice !== "" &&
      Number(editing.originalPrice) < Number(editing.price)
    ) {
      alert("Original price should be greater than the selling price.");
      return;
    }

    const token = getToken();

    if (!token) {
      navigate("/signin");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(
        `${API_URL}/products/update/${editing._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            title: editing.title,
            description: editing.description,
            category: editing.category,
            condition: editing.condition,
            originalPrice:
              editing.originalPrice === ""
                ? null
                : Number(editing.originalPrice),
            price: Number(editing.price),
            image: editing.image
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update product");
      }

      setEditing(null);
      await loadMyProducts();
      alert("Product updated successfully.");

    } catch (err) {
      alert(err.message || "Unable to update product");
    } finally {
      setSaving(false);
    }
  };

  const handleVisibility = async (product) => {
    const token = getToken();
    if (!token) { navigate("/signin"); return; }
    const nextHidden = !product.isHidden;
    try {
      setDeletingId(product._id);
      const response = await fetch(`${API_URL}/products/visibility/${product._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ isHidden: nextHidden })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to update product visibility");
      setProducts((current) => current.map((item) => item._id === product._id ? { ...item, isHidden: nextHidden } : item));
    } catch (err) {
      alert(err.message || "Unable to update product visibility");
    } finally {
      setDeletingId("");
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Delete this product permanently? This cannot be undone."
    );

    if (!confirmed) return;

    const token = getToken();

    if (!token) {
      navigate("/signin");
      return;
    }

    try {
      setDeletingId(id);

      const response = await fetch(`${API_URL}/products/delete/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete product");
      }

      setProducts((current) =>
        current.filter((product) => String(product._id) !== String(id))
      );

      alert("Product deleted successfully.");

    } catch (err) {
      alert(err.message || "Unable to delete product");
    } finally {
      setDeletingId("");
    }
  };

  return (
    <main className="my-products-page">
      <div className="my-products-container">

        <button
          className="orders-back-button"
          onClick={() => navigate("/home")}
        >
          ← Back to Home
        </button>

        <div className="my-products-header">
          <div>
            <h1>My Products</h1>
            <p>Manage the products you have listed on ReWear.</p>
          </div>

          <button
            className="my-products-sell"
            onClick={() => navigate("/sell")}
          >
            + Sell New Product
          </button>
        </div>

        {loading ? (
          <div className="orders-state">Loading your products...</div>
        ) : error ? (
          <div className="orders-state orders-error">
            <p>{error}</p>
            <button onClick={loadMyProducts}>Try Again</button>
          </div>
        ) : products.length === 0 ? (
          <div className="empty-orders">
            <div className="empty-orders-icon">📦</div>
            <h2>No products listed yet</h2>
            <p>Start selling your pre-loved items on ReWear.</p>
            <button onClick={() => navigate("/sell")}>
              Sell Your First Product
            </button>
          </div>
        ) : (
          <div className="my-products-grid">
            {products.map((product) => (
              <div className="seller-product-card" key={product._id}>
                <img
                  src={product.image}
                  alt={product.title}
                />

                <div className="seller-product-info">
                  <div className="seller-product-badges">
                    <span
                      className={`availability ${
                        product.status === "Sold"
                          ? "availability-sold"
                          : "availability-available"
                      }`}
                    >
                      {product.status || "Available"}
                    </span>
                    {product.isHidden && product.status === "Available" && (
                      <span className="availability availability-hidden">Hidden</span>
                    )}
                  </div>

                  <h3>{product.title}</h3>

                  <p className="seller-product-meta">
                    {product.category} • {product.condition}
                  </p>

                  <h3 className="seller-product-price">
                    {formatCurrency(product.price)}
                  </h3>

                  <div className="seller-product-actions">
                    <button onClick={() => startEdit(product)}>
                      Edit
                    </button>

                    {product.status === "Available" && (
                      <button
                        className="secondary-button"
                        onClick={() => handleVisibility(product)}
                        disabled={deletingId === product._id}
                      >
                        {product.isHidden ? "Show" : "Hide"}
                      </button>
                    )}

                    <button
                      className="danger-button"
                      onClick={() => handleDelete(product._id)}
                      disabled={deletingId === product._id}
                    >
                      {deletingId === product._id
                        ? "Please wait..."
                        : "Delete"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

      {editing && (
        <div
          className="edit-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) {
              setEditing(null);
            }
          }}
        >
          <div className="edit-modal" role="dialog" aria-modal="true">
            <button
              type="button"
              className="forgot-close"
              onClick={() => setEditing(null)}
              aria-label="Close"
              disabled={saving}
            >
              ×
            </button>

            <h2>Edit Product</h2>

            <form onSubmit={handleSave}>
              <label>Product Name</label>
              <input
                type="text"
                value={editing.title}
                onChange={(e) =>
                  setEditing({ ...editing, title: e.target.value })
                }
                required
              />

              <label>Category</label>
              <select
                value={editing.category}
                onChange={(e) =>
                  setEditing({ ...editing, category: e.target.value })
                }
              >
                {CATEGORIES.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>

              <label>Product Condition</label>
              <select
                value={editing.condition}
                onChange={(e) =>
                  setEditing({ ...editing, condition: e.target.value })
                }
              >
                {CONDITIONS.map((condition) => (
                  <option key={condition}>{condition}</option>
                ))}
              </select>

              <label>Description</label>
              <textarea
                value={editing.description}
                onChange={(e) =>
                  setEditing({ ...editing, description: e.target.value })
                }
                required
              />

              <label>Original Price (Optional)</label>
              <input
                type="number"
                min="0"
                value={editing.originalPrice}
                onChange={(e) =>
                  setEditing({ ...editing, originalPrice: e.target.value })
                }
              />

              <label>Selling Price (₹)</label>
              <input
                type="number"
                min="1"
                value={editing.price}
                onChange={(e) =>
                  setEditing({ ...editing, price: e.target.value })
                }
                required
              />

              <label>Product Image</label>
              <input type="file" accept="image/*" onChange={handleEditImage} />

              {editing.image && (
                <div className="edit-image-preview">
                  <img src={editing.image} alt="Product preview" />
                </div>
              )}

              <div className="edit-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setEditing(null)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

export default MyProducts;
