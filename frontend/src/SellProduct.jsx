import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { readImageFile } from "./imageUtils";

function SellProduct({ onAddProduct }) {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [category, setCategory] = useState("Fashion");
  const [condition, setCondition] = useState("Like New");
  const [description, setDescription] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [price, setPrice] = useState("");
  const [image, setImage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleImageChange = async (e) => {
    const file = e.target.files[0];

    if (!file) return;

    try {
      const imageData = await readImageFile(file);
      setImage(imageData);
    } catch (error) {
      alert(error.message || "Unable to load the selected image.");
      e.target.value = "";
    }
  };

  const handleSubmit = async(e) => {
    e.preventDefault();

    if (!image) {
      alert("Please upload a product image.");
      return;
    }

    if (Number(price) <= 0) {
      alert("Please enter a valid selling price.");
      return;
    }

    if (originalPrice && Number(originalPrice) < Number(price)) {
      alert("Original price should be greater than the selling price.");
      return;
    }

    const newProduct = {
      id: Date.now(),
      name,
      category,
      condition,
      description,
      originalPrice: originalPrice ? Number(originalPrice) : null,
      price: Number(price),
      image
    };

    try {
      setSubmitting(true);
      await onAddProduct(newProduct);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="sell-product-page">

      <button
        className="back-button"
        onClick={() => navigate("/home")}
      >
        ← Back to Home
      </button>

      <div className="sell-product-container">

        <h1>Sell Your Pre-Loved Product</h1>

        <p>
          Give your used products a second life with ReWear.
        </p>

        <form onSubmit={handleSubmit}>

          <label>Product Name</label>
          <input
            type="text"
            placeholder="Enter product name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <label>Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option>Fashion</option>
            <option>Electronics</option>
            <option>Books</option>
            <option>Home Decor</option>
            <option>Kitchen</option>
            <option>Furniture</option>
          </select>

          <label>Product Condition</label>
          <select
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
          >
            <option>Like New</option>
            <option>Good</option>
            <option>Fair</option>
            <option>Used</option>
          </select>

          <label>Product Description</label>
          <textarea
            placeholder="Describe your pre-owned product..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />

          <label>Original Price (Optional)</label>
          <input
            type="number"
            placeholder="Enter original price"
            min="0"
            value={originalPrice}
            onChange={(e) => setOriginalPrice(e.target.value)}
          />

          <label>Selling Price (₹)</label>
          <input
            type="number"
            placeholder="Enter selling price"
            min="1"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />

          <label>Upload Product Image</label>
          <input
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            required
          />

          {image && (
            <div className="sell-image-preview">
              <img src={image} alt="Product Preview" />
              <p>Image Preview</p>
            </div>
          )}

          <button type="submit" disabled={submitting}>
            {submitting ? "Listing Product..." : "List My Product"}
          </button>

        </form>
      </div>
    </main>
  );
}

export default SellProduct;