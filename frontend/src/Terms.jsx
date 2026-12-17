import { useNavigate } from "react-router-dom";
import SiteFooter from "./SiteFooter";

function Terms() {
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

        <h1>Terms &amp; Conditions</h1>

        <p className="legal-updated">
          Last updated: 13 December 2026
        </p>

        <section>
          <h2>1. Introduction and Acceptance of Terms</h2>
          <p>
            These Terms &amp; Conditions govern your use of ReWear, an online
            marketplace for buying and selling pre-owned products. By creating
            an account, browsing the marketplace or placing an order, you agree
            to these terms. If you do not agree, please do not use the service.
          </p>
        </section>

        <section>
          <h2>2. User Account Responsibilities</h2>
          <p>
            You are responsible for providing accurate registration details and
            for keeping your password confidential. You must not share your
            account or use another person's account. Activity performed through
            your account is your responsibility.
          </p>
        </section>

        <section>
          <h2>3. Rules for Buying and Selling Pre-Owned Products</h2>
          <p>
            ReWear connects buyers and sellers of pre-owned products. Sellers
            must have the right to sell the items they list. Buyers must review
            listings carefully before ordering. Products that are illegal,
            stolen, counterfeit, dangerous or prohibited by law may not be
            listed or sold.
          </p>
        </section>

        <section>
          <h2>4. Seller Responsibility for Listings</h2>
          <p>
            Sellers are responsible for the accuracy of product titles,
            descriptions, condition, pricing and images. Images must represent
            the actual item being sold. Sellers must disclose significant
            defects, damage or missing parts. ReWear does not independently
            verify every listing and is not responsible for inaccurate seller
            content.
          </p>
        </section>

        <section>
          <h2>5. Buyer Responsibility</h2>
          <p>
            Buyers are responsible for reviewing product information, asking
            the seller questions and confirming that an item meets their needs
            before placing an order. Use the messaging feature to clarify size,
            condition, accessories or any other details.
          </p>
        </section>

        <section>
          <h2>6. Product Availability</h2>
          <p>
            Listings are subject to availability. A product may become
            unavailable if it is sold, withdrawn or removed. ReWear does not
            guarantee that a listed item will remain available until your order
            is placed.
          </p>
        </section>

        <section>
          <h2>7. Order Placement and Confirmation</h2>
          <p>
            An order is created when you complete checkout and submit it. You
            will receive an order confirmation with an order reference. An
            order may be cancelled by the seller where an item is unavailable
            or the order cannot be fulfilled.
          </p>
        </section>

        <section>
          <h2>8. Payment and Order Status</h2>
          <p>
            Payment status and order status are separate. Orders placed through
            ReWear are assigned a payment status of Pending unless payment is
            completed through an agreed method. An order being confirmed or
            shipped does not mean it has been paid. ReWear does not collect or
            store card numbers, CVV codes, UPI PINs or banking passwords.
          </p>
        </section>

        <section>
          <h2>9. Delivery and Cancellation</h2>
          <p>
            Delivery arrangements are coordinated between the buyer and seller
            using the delivery details provided at checkout. Estimated delivery
            times are not guaranteed. Orders may be cancelled before dispatch.
            Once an order is delivered, cancellation may not be possible.
          </p>
        </section>

        <section>
          <h2>10. Prohibited Activities</h2>
          <p>
            You must not use ReWear to commit fraud, misrepresent products,
            harass other users, upload malicious content, attempt unauthorized
            access, scrape private data or interfere with the operation of the
            service. Prohibited listings may be removed.
          </p>
        </section>

        <section>
          <h2>11. Account Misuse and Suspension</h2>
          <p>
            We may suspend or restrict accounts that violate these terms,
            misuse the messaging system, place fraudulent orders or harm other
            users. You may stop using the service at any time.
          </p>
        </section>

        <section>
          <h2>12. Limitation of Liability</h2>
          <p>
            ReWear provides a platform for connecting buyers and sellers. To the
            extent permitted by law, ReWear is not liable for disputes between
            users, product quality, delivery delays or losses arising from
            transactions arranged through the marketplace.
          </p>
        </section>

        <section>
          <h2>13. Changes to These Terms</h2>
          <p>
            These terms may be updated to reflect changes to the service or
            legal requirements. Updated terms will be published on this page.
            Continued use of ReWear after changes are published constitutes
            acceptance of the updated terms.
          </p>
        </section>

        <section>
          <h2>14. Contact Information</h2>
          <p>
            For questions about these terms, contact us at{" "}
            <a href="mailto:support@rewear.example">support@rewear.example</a>.
          </p>
        </section>

        <p className="legal-footer-note">
          By using ReWear, you acknowledge that you have read and understood
          these Terms &amp; Conditions.
        </p>
      </div>

      <SiteFooter />
    </main>
  );
}

export default Terms;
