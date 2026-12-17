import { useNavigate } from "react-router-dom";
import SiteFooter from "./SiteFooter";

function Privacy() {
  const navigate = useNavigate();

  return (
    <main className="legal-page">
      <div className="legal-container">
        <button
          className="legal-back"
          onClick={() => navigate("/home")}
        >
          ← Back to Home
        </button>

        <h1>Privacy Policy</h1>

        <p className="legal-updated">
          Last updated: 13 December 2026
        </p>

        <section>
          <h2>Information We Collect</h2>
          <p>
            When you create an account, we collect your name, email address,
            phone number and password. When you list a product, we store the
            product title, description, category, condition, price, images and
            your account reference as the seller.
          </p>
        </section>

        <section>
          <h2>Why We Collect Your Name, Email and Phone Number</h2>
          <p>
            Your name identifies you in the marketplace and in conversations.
            Your email address is used to sign in and to support account
            recovery. Your phone number is used for account identification and
            may be used to coordinate a sale. These details are not displayed
            publicly except where you choose to provide them in an order.
          </p>
        </section>

        <section>
          <h2>Why We Collect Delivery Information</h2>
          <p>
            At checkout we collect the recipient's full name, phone number,
            house or building number, street address, city, state and PIN code.
            This information is stored with the order so the seller can fulfil
            delivery and both parties can review the order details.
          </p>
        </section>

        <section>
          <h2>How Authentication Works</h2>
          <p>
            Sign-in uses your email address and password. Passwords are stored
            using one-way bcrypt hashing, not as plain text. After a successful
            sign-in, a JSON Web Token is issued for your session and is sent
            with protected requests. The token is stored in your browser's
            local storage. You should sign out on shared devices.
          </p>
        </section>

        <section>
          <h2>How Product Information Is Stored</h2>
          <p>
            Product listings, including uploaded images, are stored in our
            MongoDB database and are visible to marketplace visitors. Listings
            show the seller's name but not the seller's email address or phone
            number.
          </p>
        </section>

        <section>
          <h2>Buyer and Seller Messages</h2>
          <p>
            Messages are stored in MongoDB and are associated with a sender, a
            receiver and a product. A conversation about a product is private
            to the buyer and the seller involved. Only those two participants
            can read the conversation through the application.
          </p>
        </section>

        <section>
          <h2>Who Can Access Private Conversations</h2>
          <p>
            Private conversations are available only to the two participants.
            Sellers can see conversations initiated by buyers about their own
            products. Buyers can see conversations they started with sellers.
            Other users cannot access those messages.
          </p>
        </section>

        <section>
          <h2>How Orders Are Stored</h2>
          <p>
            Orders are stored in MongoDB with the buyer reference, seller
            reference, product reference, a snapshot of the product title and
            price, delivery address, payment method, payment status, order
            status and timestamps. Buyers can view their own orders, and
            sellers can view orders for their own products.
          </p>
        </section>

        <section>
          <h2>How Personal Information Is Protected</h2>
          <p>
            Access to private data requires authentication. The application
            checks account ownership before returning conversations or orders
            and validates identifiers supplied by users. Secrets such as the
            database connection string and token signing key are kept in
            environment variables and are not exposed to the browser.
          </p>
        </section>

        <section>
          <h2>Password Hashing</h2>
          <p>
            Passwords are hashed with bcrypt before storage. We do not store or
            display plain-text passwords. Password reset codes are hashed and
            expire after a short period.
          </p>
        </section>

        <section>
          <h2>Payment and Banking Information</h2>
          <p>
            ReWear does not collect card numbers, CVV codes, UPI PINs or banking
            passwords. Orders are recorded with a payment status that is kept
            separate from order status. An unpaid order is never marked as
            paid automatically.
          </p>
        </section>

        <section>
          <h2>Contact for Privacy Questions</h2>
          <p>
            If you have questions about this policy or your personal
            information, contact us at{" "}
            <a href="mailto:support@rewear.example">support@rewear.example</a>.
          </p>
        </section>
      </div>

      <SiteFooter />
    </main>
  );
}

export default Privacy;
