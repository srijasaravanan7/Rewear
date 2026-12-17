import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { formatCurrency } from "./currency";

const API_URL = "http://localhost:5000/api";

function ProductDetails({ products = [], isLoggedIn = false, currentUser = null }) {
  const navigate = useNavigate();
  const { id } = useParams();

  const [fetchedProduct, setFetchedProduct] = useState(null);
  const [loading, setLoading] = useState(false);

  const product =
    products.find((item) => String(item.id) === String(id)) ||
    fetchedProduct;

  // If the product is not in the already-loaded list (for example a shared
  // link opened by another user), fetch it directly from the API.
  useEffect(() => {
    if (product) return;

    let ignore = false;

    const loadProduct = async () => {
      try {
        setLoading(true);

        const response = await fetch(`${API_URL}/products/${id}`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Product not found");
        }

        const item = data.product;

        if (!ignore) {
          setFetchedProduct({
            ...item,
            id: item._id || item.id,
            name: item.title || item.name || "Untitled Product",
            image: item.image || "",
            condition: item.condition || "Used",
            price: item.price || 0,
            originalPrice: item.originalPrice || null,
            category: item.category || "",
            description: item.description || "",
            status: item.status || "Available",
            seller: item.seller || null
          });
        }
      } catch (error) {
        if (!ignore) {
          setFetchedProduct(null);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadProduct();

    return () => {
      ignore = true;
    };
  }, [id, product]);

  if (loading && !product) {
    return (
      <div className="product-not-found">
        <h2>Loading product...</h2>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="product-not-found">
        <h2>Product Not Found</h2>

        <button onClick={() => navigate("/home")}>
          Back to Home
        </button>
      </div>
    );
  }

  const sellerId =
    product.seller && typeof product.seller === "object"
      ? product.seller._id
      : product.seller;

  const sellerName =
    product.seller && typeof product.seller === "object"
      ? product.seller.name
      : "";

  const isOwner =
    Boolean(currentUser?.id) &&
    String(sellerId) === String(currentUser.id);

  const isSold = product.status === "Sold";

  const handleBuy = () => {
    if (!isLoggedIn) {
      navigate("/signin");
      return;
    }

    navigate(`/checkout/${id}`);
  };

  const handleChat = () => {
    if (!isLoggedIn) {
      navigate("/signin");
      return;
    }

    if (!sellerId) {
      alert("Seller information is not available for this product.");
      return;
    }

    navigate(`/chat/${id}/${sellerId}`);
  };

  return (
    <main className="product-details-page">

      <button
        className="back-button"
        onClick={() => navigate("/home")}
      >
        ← Back to Products
      </button>

      <div className="product-details-container">

        <div className="details-image">
          <img
            src={product.image}
            alt={product.name}
          />
        </div>

        <div className="details-info">

          <span className="details-condition">
            {product.condition}
          </span>

          {isSold && (
            <span className="details-sold">Sold</span>
          )}

          <p className="details-category">
            {product.category}
          </p>

          <h1>{product.name}</h1>

          <h2>{formatCurrency(product.price)}</h2>

          {product.originalPrice && (
            <p className="original-price">
              Original Price: {formatCurrency(product.originalPrice)}
            </p>
          )}

          {sellerName && (
            <p className="details-seller">
              Sold by <strong>{sellerName}</strong>
            </p>
          )}

          <h3>Product Description</h3>

          <p>
            {product.description ||
              "A pre-owned product listed on ReWear."}
          </p>

          <p className="preowned-label">
            ♻️ Pre-owned Product
          </p>

          {isOwner ? (
            <p className="owner-note">
              This is your own listing. You can manage it from My Products.
            </p>
          ) : isSold ? (
            <p className="owner-note">
              This product has already been sold.
            </p>
          ) : (
            <>
              <button
                className="buy-button"
                onClick={handleBuy}
              >
                Buy Now
              </button>

              <button
                className="chat-button"
                onClick={handleChat}
              >
                Contact Seller
              </button>
            </>
          )}

        </div>
      </div>
    </main>
  );
}

export default ProductDetails;
