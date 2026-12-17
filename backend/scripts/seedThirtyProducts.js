const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const User = require("../models/User");
const Product = require("../models/Product");

const SELLER_EMAILS = [
  "srijasaravanan22@gmail.com",
  "gopikanavaneethan510@gmail.com",
  "v.kaviya3017kavi@gmail.com"
];

const productsData = [
  // Fashion (5) - seller 0
  {
    title: "Classic Denim Jacket",
    description: "Lightly worn classic blue denim jacket with a comfortable regular fit. Perfect for layering in any season.",
    price: 899,
    originalPrice: 1999,
    category: "Fashion",
    condition: "Good",
    image: "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=900&h=900&fit=crop",
    sellerIndex: 0
  },
  {
    title: "Floral Summer Dress",
    description: "Breathable floral midi dress with a flattering silhouette. Ideal for casual outings and warm days.",
    price: 749,
    originalPrice: 1699,
    category: "Fashion",
    condition: "Like New",
    image: "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=900&h=900&fit=crop",
    sellerIndex: 0
  },
  {
    title: "Cotton Crew Neck T-Shirt",
    description: "Soft cotton crew neck tee in neutral tone. Easy to pair with jeans or shorts for everyday wear.",
    price: 349,
    originalPrice: 799,
    category: "Fashion",
    condition: "Good",
    image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&h=900&fit=crop",
    sellerIndex: 0
  },
  {
    title: "High-Waist Straight Jeans",
    description: "Comfortable high-waist jeans with a clean straight cut. Light wash, gently used and well maintained.",
    price: 999,
    originalPrice: 2199,
    category: "Fashion",
    condition: "Fair",
    image: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=900&h=900&fit=crop",
    sellerIndex: 0
  },
  {
    title: "Knitted Winter Scarf",
    description: "Warm knitted scarf in a soft blend, great for chilly mornings. Adds a cozy touch to any outfit.",
    price: 299,
    originalPrice: 699,
    category: "Fashion",
    condition: "Like New",
    image: "https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?w=900&h=900&fit=crop",
    sellerIndex: 0
  },

  // Electronics (5) - seller 1
  {
    title: "Wireless Bluetooth Earbuds",
    description: "Compact true wireless earbuds with clear sound and a charging case. Suitable for calls and music on the go.",
    price: 1299,
    originalPrice: 2999,
    category: "Electronics",
    condition: "Good",
    image: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=900&h=900&fit=crop",
    sellerIndex: 1
  },
  {
    title: "Portable Power Bank 10000mAh",
    description: "Slim 10000mAh power bank with dual USB output. Reliable backup power for phones and small devices.",
    price: 799,
    originalPrice: 1799,
    category: "Electronics",
    condition: "Like New",
    image: "https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=900&h=900&fit=crop",
    sellerIndex: 1
  },
  {
    title: "USB-C Fast Charging Cable",
    description: "Durable USB-C to USB-A cable for fast charging and data sync. Tested and working well.",
    price: 199,
    originalPrice: 499,
    category: "Electronics",
    condition: "Good",
    image: "https://images.unsplash.com/photo-1615526675159-e248c3021d3f?w=900&h=900&fit=crop",
    sellerIndex: 1
  },
  {
    title: "Wired Over-Ear Headphones",
    description: "Comfortable over-ear headphones with padded cushions and balanced audio. Great for study or casual listening.",
    price: 1499,
    originalPrice: 3499,
    category: "Electronics",
    condition: "Fair",
    image: "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=900&h=900&fit=crop",
    sellerIndex: 1
  },
  {
    title: "LED Desk Lamp with USB Port",
    description: "Adjustable LED desk lamp with warm light modes and a built-in USB charging port for convenience.",
    price: 899,
    originalPrice: 1999,
    category: "Electronics",
    condition: "Good",
    image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=900&h=900&fit=crop",
    sellerIndex: 1
  },

  // Books (5) - seller 2
  {
    title: "The Alchemist Paperback",
    description: "Popular paperback novel by Paulo Coelho in good readable condition. A thoughtful story about following your dreams.",
    price: 249,
    originalPrice: 399,
    category: "Books",
    condition: "Good",
    image: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=900&h=900&fit=crop",
    sellerIndex: 2
  },
  {
    title: "Atomic Habits Paperback",
    description: "Bestselling self-improvement book about building good habits. Lightly used with clean pages.",
    price: 399,
    originalPrice: 650,
    category: "Books",
    condition: "Like New",
    image: "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=900&h=900&fit=crop",
    sellerIndex: 2
  },
  {
    title: "Introduction to Psychology Textbook",
    description: "College-level psychology textbook covering core concepts. Useful for students, some highlighted notes inside.",
    price: 599,
    originalPrice: 1299,
    category: "Books",
    condition: "Fair",
    image: "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=900&h=900&fit=crop",
    sellerIndex: 2
  },
  {
    title: "Cookbook: Simple Home Recipes",
    description: "Practical cookbook with easy everyday recipes. A handy guide for beginners and busy home cooks.",
    price: 299,
    originalPrice: 599,
    category: "Books",
    condition: "Good",
    image: "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=900&h=900&fit=crop",
    sellerIndex: 2
  },
  {
    title: "Children’s Story Book Set",
    description: "Colorful storybook set for young readers. Stories are engaging and pages are in good condition.",
    price: 349,
    originalPrice: 799,
    category: "Books",
    condition: "Good",
    image: "https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=900&h=900&fit=crop",
    sellerIndex: 2
  },

  // Home Decor (5) - seller 0
  {
    title: "Ceramic Table Vase",
    description: "Minimal ceramic vase that fits modern and classic decor. Great for dried flowers or as a standalone piece.",
    price: 499,
    originalPrice: 999,
    category: "Home Decor",
    condition: "Like New",
    image: "https://images.unsplash.com/photo-1581783898377-1c85bf937427?w=900&h=900&fit=crop",
    sellerIndex: 0
  },
  {
    title: "Wall Mounted Photo Frame",
    description: "Elegant wall photo frame for memories and prints. Sturdy build with a clean finish.",
    price: 399,
    originalPrice: 899,
    category: "Home Decor",
    condition: "Good",
    image: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=900&h=900&fit=crop",
    sellerIndex: 0
  },
  {
    title: "Scented Candle Jar",
    description: "Relaxing scented candle in a glass jar. Burns evenly and adds a cozy aroma to any room.",
    price: 249,
    originalPrice: 599,
    category: "Home Decor",
    condition: "Like New",
    image: "https://images.unsplash.com/photo-1603006905003-be475563bc59?w=900&h=900&fit=crop",
    sellerIndex: 0
  },
  {
    title: "Decorative Cushion Cover Set",
    description: "Set of decorative cushion covers with a stylish pattern. Easy to refresh your sofa or bed look.",
    price: 349,
    originalPrice: 799,
    category: "Home Decor",
    condition: "Good",
    image: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=900&h=900&fit=crop",
    sellerIndex: 0
  },
  {
    title: "Small Indoor Plant Pot",
    description: "Cute indoor plant pot suitable for succulents or small plants. Adds a fresh touch to desks and shelves.",
    price: 199,
    originalPrice: 499,
    category: "Home Decor",
    condition: "Good",
    image: "https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=900&h=900&fit=crop",
    sellerIndex: 0
  },

  // Kitchen (5) - seller 1
  {
    title: "Stainless Steel Water Bottle",
    description: "Insulated stainless steel bottle that keeps drinks cooler for longer. Durable and easy to carry.",
    price: 549,
    originalPrice: 1199,
    category: "Kitchen",
    condition: "Like New",
    image: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=900&h=900&fit=crop",
    sellerIndex: 1
  },
  {
    title: "Non-Stick Frying Pan",
    description: "Non-stick frying pan suitable for everyday cooking. Heats evenly and is easy to clean.",
    price: 699,
    originalPrice: 1499,
    category: "Kitchen",
    condition: "Good",
    image: "https://images.unsplash.com/photo-1594224457860-23bdb45f8e3d?w=900&h=900&fit=crop",
    sellerIndex: 1
  },
  {
    title: "Glass Storage Jar Set",
    description: "Set of clear glass jars for storing snacks, spices, or dry goods. Airtight lids included.",
    price: 449,
    originalPrice: 999,
    category: "Kitchen",
    condition: "Good",
    image: "https://images.unsplash.com/photo-1584269600519-112d071b35e6?w=900&h=900&fit=crop",
    sellerIndex: 1
  },
  {
    title: "Cutting Board (Wooden)",
    description: "Sturdy wooden cutting board for daily prep. Smooth surface, gently used and well cared for.",
    price: 299,
    originalPrice: 699,
    category: "Kitchen",
    condition: "Fair",
    image: "https://images.unsplash.com/photo-1593618998160-e34014e67546?w=900&h=900&fit=crop",
    sellerIndex: 1
  },
  {
    title: "Coffee Mug Set of 2",
    description: "Pair of ceramic coffee mugs with a comfortable grip. Perfect for tea, coffee, or hot chocolate.",
    price: 349,
    originalPrice: 699,
    category: "Kitchen",
    condition: "Like New",
    image: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=900&h=900&fit=crop",
    sellerIndex: 1
  },

  // Furniture (5) - seller 2
  {
    title: "Foldable Study Table",
    description: "Compact foldable study table ideal for small spaces. Sturdy surface for laptop or books.",
    price: 1299,
    originalPrice: 2799,
    category: "Furniture",
    condition: "Good",
    image: "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=900&h=900&fit=crop",
    sellerIndex: 2
  },
  {
    title: "Plastic Storage Stool",
    description: "Multi-purpose storage stool that can be used as extra seating. Lightweight and easy to move.",
    price: 599,
    originalPrice: 1299,
    category: "Furniture",
    condition: "Good",
    image: "https://images.unsplash.com/photo-1503602642458-232111445657?w=900&h=900&fit=crop",
    sellerIndex: 2
  },
  {
    title: "Wall Shelf (Wood Finish)",
    description: "Simple wall shelf with wood finish for books or decor. Helps organize space neatly.",
    price: 799,
    originalPrice: 1699,
    category: "Furniture",
    condition: "Like New",
    image: "https://images.unsplash.com/photo-1594620302200-9a762244a156?w=900&h=900&fit=crop",
    sellerIndex: 2
  },
  {
    title: "Bedside Table with Drawer",
    description: "Small bedside table with a drawer for essentials. Practical and space-saving design.",
    price: 1499,
    originalPrice: 3299,
    category: "Furniture",
    condition: "Fair",
    image: "https://images.unsplash.com/photo-1533090161767-e6ffed986c88?w=900&h=900&fit=crop",
    sellerIndex: 2
  },
  {
    title: "Fabric Floor Cushion",
    description: "Comfortable floor cushion for lounging or seating. Soft fabric cover, great for living rooms.",
    price: 699,
    originalPrice: 1499,
    category: "Furniture",
    condition: "Good",
    image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=900&h=900&fit=crop",
    sellerIndex: 2
  }
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI);

  const sellers = [];
  for (const email of SELLER_EMAILS) {
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      throw new Error(`Seller not found: ${email}`);
    }
    sellers.push(user);
  }

  console.log("Sellers resolved:");
  sellers.forEach((s, i) => console.log(`  [${i}] ${s.email} (${s._id})`));

  // Avoid duplicates by (title + seller)
  const created = [];
  for (const item of productsData) {
    const seller = sellers[item.sellerIndex];
    const exists = await Product.findOne({ title: item.title, seller: seller._id });
    if (exists) {
      console.log(`SKIP (exists): "${item.title}" for ${seller.email}`);
      continue;
    }
    const doc = await Product.create({
      title: item.title,
      description: item.description,
      price: item.price,
      originalPrice: item.originalPrice,
      category: item.category,
      condition: item.condition,
      image: item.image,
      seller: seller._id,
      status: "Available",
      isHidden: false
    });
    created.push(doc);
    console.log(`CREATED: "${doc.title}" [${doc.category}] seller=${seller.email}`);
  }

  console.log(`\nDone. Created ${created.length} product(s). Requested 30.`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("FAILED:", err.message || err);
  process.exit(1);
});