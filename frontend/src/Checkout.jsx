import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { formatCurrency } from "./currency";

const API_URL = "http://localhost:5000/api";

function Checkout({ products = [], onOrderPlaced }) {
  const navigate = useNavigate();
  const { id } = useParams();

  const [fetchedProduct, setFetchedProduct] = useState(null);
  const [loadingProduct, setLoadingProduct] = useState(false);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [houseNumber, setHouseNumber] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash on Delivery");
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [placing, setPlacing] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);

  const product =
    products.find((item) => String(item.id) === String(id)) ||
    fetchedProduct;

  useEffect(() => {
    if (product) return;

    let ignore = false;

    const loadProduct = async () => {
      try {
        setLoadingProduct(true);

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
          setLoadingProduct(false);
        }
      }
    };

    loadProduct();

    return () => {
      ignore = true;
    };
  }, [id, product]);

  const sellerName =
    product?.seller && typeof product.seller === "object"
      ? product.seller.name
      : "ReWear Seller";

  const deliveryCharge = 0;
  const totalAmount = (product?.price || 0) + deliveryCharge;

  const handleOrder = async (e) => {
    e.preventDefault();

    if (
      !fullName.trim() ||
      !phone.trim() ||
      !houseNumber.trim() ||
      !street.trim() ||
      !city.trim() ||
      !state.trim() ||
      !pincode.trim()
    ) {
      alert("Please fill all delivery details.");
      return;
    }

    if (!/^[0-9]{10}$/.test(phone.trim())) {
      alert("Enter a valid 10-digit phone number.");
      return;
    }

    if (!/^[0-9]{6}$/.test(pincode.trim())) {
      alert("Enter a valid 6-digit PIN code.");
      return;
    }

    if (!termsAccepted) {
      alert("Please accept the Terms and Conditions before placing your order.");
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      alert("Please sign in again to place your order.");
      navigate("/signin");
      return;
    }

    try {
      setPlacing(true);

      const response = await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          productId: id,
          deliveryAddress: {
            fullName: fullName.trim(),
            phone: phone.trim(),
            houseNumber: houseNumber.trim(),
            street: street.trim(),
            city: city.trim(),
            state: state.trim(),
            pincode: pincode.trim()
          },
          paymentMethod,
          termsAccepted
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to place order");
      }

      setPlacedOrder(data.order);

      if (onOrderPlaced) {
        await onOrderPlaced();
      }

    } catch (error) {
      alert(error.message || "Unable to place order");
    } finally {
      setPlacing(false);
    }
  };

  if (loadingProduct && !product) {
    return (
      <main className="checkout-page">
        <h2>Loading product...</h2>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="checkout-page">
        <h2>Product Not Found</h2>
        <button onClick={() => navigate("/home")}>
          Back to Home
        </button>
      </main>
    );
  }

  // The product becomes Sold as soon as the order is placed, so the success
  // screen must take precedence over the availability check.
  if (product.status === "Sold" && !placedOrder) {
    return (
      <main className="checkout-page">
        <div className="orders-state orders-error">
          <h2>This product has already been sold</h2>
          <p>It is no longer available for purchase.</p>
          <button onClick={() => navigate("/home")}>
            Explore Other Products
          </button>
        </div>
      </main>
    );
  }

  if (placedOrder) {
    const address = placedOrder.deliveryAddress || {};

    const addressLine = [
      address.houseNumber,
      address.street,
      address.city,
      address.state,
      address.pincode
    ]
      .filter(Boolean)
      .join(", ");

    return (
      <main className="checkout-page">
        <div className="order-success">
          <div className="success-icon">✓</div>

          <h1>Order Placed Successfully</h1>

          <p>
            Your Cash on Delivery order is confirmed. The seller will review
            it and keep the delivery status updated.
          </p>

          <div className="confirmation-badges">
            <span className="status-pill order-pending">
              Order Status: {placedOrder.orderStatus || "Pending"}
            </span>
            <span className="status-pill payment-pending">
              Payment Status: {placedOrder.paymentStatus || "Cash Pending"}
            </span>
          </div>

          <div className="success-product">
            <img src={product.image} alt={product.name} />
            <div>
              <h3>{product.name}</h3>
              <p>Sold by {sellerName}</p>
              <h3>{formatCurrency(placedOrder.price ?? product.price)}</h3>
            </div>
          </div>

          <div className="confirmation-details">
            <div>
              <span>Order ID</span>
              <strong>{placedOrder._id}</strong>
            </div>

            <div>
              <span>Total Amount</span>
              <strong>{formatCurrency(placedOrder.price ?? totalAmount)}</strong>
            </div>

            <div>
              <span>Quantity</span>
              <strong>{placedOrder.quantity || 1}</strong>
            </div>

            <div>
              <span>Payment Method</span>
              <strong>{placedOrder.paymentMethod || paymentMethod}</strong>
            </div>

            <div>
              <span>Delivery Address</span>
              <strong>
                {address.fullName}
                {addressLine ? ` — ${addressLine}` : ""}
              </strong>
            </div>
          </div>

          <p className="checkout-note">
            Pay the seller in cash when you receive the item. The seller will
            mark the payment as <strong>Cash Collected</strong> after handover.
            Payment and delivery statuses are tracked separately.
          </p>

          <div className="success-actions">
            <button onClick={() => navigate("/my-orders")}>
              View My Orders
            </button>
            <button
              className="secondary-button"
              onClick={() => navigate("/home")}
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="checkout-page">

      <button
        className="checkout-back"
        onClick={() => navigate(`/product/${id}`)}
      >
        ← Back to Product
      </button>

      <h1 className="checkout-title">Checkout</h1>

      <p className="checkout-subtitle">
        Review your order and enter the delivery details.
      </p>

      <div className="checkout-container">

        <section className="checkout-form-section">
          <h2>Delivery Information</h2>

          <form onSubmit={handleOrder}>

            <label>
              Full Name
              <input
                type="text"
                placeholder="Enter the recipient's full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </label>

            <label>
              Phone Number
              <input
                type="tel"
                inputMode="numeric"
                placeholder="10-digit phone number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength="10"
                required
              />
            </label>

            <div className="checkout-field-row">
              <label>
                House / Building Number
                <input
                  type="text"
                  placeholder="House or building number"
                  value={houseNumber}
                  onChange={(e) => setHouseNumber(e.target.value)}
                  required
                />
              </label>

              <label>
                Street Address
                <input
                  type="text"
                  placeholder="Street, area or locality"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  required
                />
              </label>
            </div>

            <div className="checkout-field-row">
              <label>
                City
                <input
                  type="text"
                  placeholder="City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                />
              </label>

              <label>
                State
                <input
                  type="text"
                  placeholder="State"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  required
                />
              </label>
            </div>

            <label>
              PIN Code
              <input
                type="text"
                inputMode="numeric"
                placeholder="6-digit PIN code"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                maxLength="6"
                required
              />
            </label>

            <label>
              Payment Method
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="Cash on Delivery">Cash on Delivery</option>
              </select>
            </label>

            <p className="checkout-payment-note">
              Cash on Delivery: pay the seller directly in cash when you
              receive the item. The seller will mark your payment as Cash
              Collected after handover. No online payment is processed here.
            </p>

            <label className="terms-checkout">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                required
              />
              <span>
                I agree to the{" "}
                <Link to="/terms" target="_blank" rel="noreferrer">
                  Terms &amp; Conditions
                </Link>{" "}
                and{" "}
                <Link to="/privacy" target="_blank" rel="noreferrer">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>

            <button
              type="submit"
              className="place-order-button"
              disabled={placing}
            >
              {placing ? "Placing Order..." : "Place Order"}
            </button>

          </form>
        </section>

        <section className="order-summary">
          <h2>Order Summary</h2>

          <div className="summary-product">
            <img src={product.image} alt={product.name} />

            <div>
              <h3>{product.name}</h3>
              <p>{product.condition}</p>
              <p>Sold by {sellerName}</p>
              <strong>{formatCurrency(product.price)}</strong>
            </div>
          </div>

          <div className="summary-row">
            <span>Product Price</span>
            <span>{formatCurrency(product.price)}</span>
          </div>

          <div className="summary-row">
            <span>Delivery Charges</span>
            <span>{deliveryCharge === 0 ? "Free" : formatCurrency(deliveryCharge)}</span>
          </div>

          <div className="summary-total">
            <span>Total Amount</span>
            <strong>{formatCurrency(totalAmount)}</strong>
          </div>

          <div className="summary-status">
            <span className="status-pill payment-pending">
              Payment Status: Cash Pending
            </span>
            <span className="status-pill order-pending">
              Order Status: Pending
            </span>
          </div>

          <p className="checkout-note">
            ♻️ Give pre-loved products a second life with ReWear.
          </p>
        </section>

      </div>
    </main>
  );
}

export default Checkout;
