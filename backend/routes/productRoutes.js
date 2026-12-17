
const express = require("express");
const router = express.Router();

const Product = require("../models/Product");
const authMiddleware = require("../middleware/authMiddleware");

// ADD PRODUCT
router.post("/add", authMiddleware, async (req, res) => {
  try {
    const {
      title,
      description,
      price,
      originalPrice,
      category,
      condition,
      image
    } = req.body;

    const cleanTitle = String(title || "").trim();
    const cleanDescription = String(description || "").trim();

    if (!cleanTitle || !cleanDescription || !price || !category || !condition) {
      return res.status(400).json({
        message: "All required fields must be filled"
      });
    }

    const numericPrice = Number(price);

    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      return res.status(400).json({
        message: "Selling price must be greater than zero"
      });
    }

    let numericOriginalPrice = null;

    if (
      originalPrice !== undefined &&
      originalPrice !== null &&
      originalPrice !== ""
    ) {
      numericOriginalPrice = Number(originalPrice);

      if (!Number.isFinite(numericOriginalPrice) || numericOriginalPrice < 0) {
        return res.status(400).json({
          message: "Original price must be a valid number"
        });
      }

      if (numericOriginalPrice < numericPrice) {
        return res.status(400).json({
          message: "Original price should be greater than the selling price"
        });
      }
    }

    const product = new Product({
      title: cleanTitle,
      description: cleanDescription,
      price: numericPrice,
      originalPrice: numericOriginalPrice,
      category,
      condition,
      image: typeof image === "string" ? image : "",
      seller: req.user.userId
    });

    await product.save();

    res.status(201).json({
      message: "Product added successfully",
      product
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});
// SEARCH PRODUCTS
router.get("/search", async (req, res) => {
  try {
    const { keyword, category } = req.query;

    let filter = {
      status: "Available",
      isHidden: { $ne: true }
    };

    if (keyword) {
      filter.title = {
        $regex: keyword,
        $options: "i"
      };
    }

    if (category) {
      filter.category = category;
    }

    const products = await Product.find(filter)
      .populate("seller", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: products.length,
      products
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// GET ALL AVAILABLE PRODUCTS
router.get("/", async (req, res) => {
  try {
    const products = await Product.find({
      status: "Available",
      isHidden: { $ne: true }
    })
      .populate("seller", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: products.length,
      products
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// GET MY PRODUCTS
router.get("/my-products", authMiddleware, async (req, res) => {
  try {
    const products = await Product.find({
      seller: req.user.userId
    }).sort({ createdAt: -1 });

    res.status(200).json({
      count: products.length,
      products
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});
// FILTER PRODUCTS
router.get("/filter", async (req, res) => {
  try {
    const { category, condition, minPrice, maxPrice } = req.query;

    let filter = {
      status: "Available",
      isHidden: { $ne: true }
    };

    if (category) {
      filter.category = category;
    }

    if (condition) {
      filter.condition = condition;
    }

    if (minPrice || maxPrice) {
      filter.price = {};

      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    const products = await Product.find(filter)
      .populate("seller", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: products.length,
      products
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// GET SINGLE PRODUCT
router.get("/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate("seller", "name");

    if (!product) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    res.status(200).json({
      product
    });

  } catch (error) {
    res.status(500).json({
      message: "Invalid product ID or server error"
    });
  }
});
// UPDATE PRODUCT
// UPDATE PRODUCT VISIBILITY (seller only; own product)
router.put("/visibility/:id", authMiddleware, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.seller.toString() !== req.user.userId) {
      return res.status(403).json({
        message: "You can only update your own products"
      });
    }

    if (product.status !== "Available") {
      return res.status(400).json({
        message: "Only available products can be hidden or shown while they are available"
      });
    }

    const isHidden = Boolean(req.body.isHidden);
    product.isHidden = isHidden;
    await product.save();

    res.status(200).json({
      message: isHidden
        ? "Product hidden from public listings"
        : "Product is now visible in public listings",
      product
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put("/update/:id", authMiddleware, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    if (product.seller.toString() !== req.user.userId) {
      return res.status(403).json({
        message: "You can only update your own products"
      });
    }

    const allowedFields = [
      "title",
      "description",
      "price",
      "originalPrice",
      "category",
      "condition",
      "image"
    ];

    const updates = {};

    if (req.body.title !== undefined) {
      const title = String(req.body.title).trim();

      if (!title) {
        return res.status(400).json({
          message: "Product name is required"
        });
      }

      updates.title = title;
    }

    if (req.body.description !== undefined) {
      const description = String(req.body.description).trim();

      if (!description) {
        return res.status(400).json({
          message: "Product description is required"
        });
      }

      updates.description = description;
    }

    if (req.body.category !== undefined) {
      updates.category = String(req.body.category).trim();
    }

    if (req.body.condition !== undefined) {
      updates.condition = String(req.body.condition).trim();
    }

    if (req.body.image !== undefined) {
      updates.image = typeof req.body.image === "string" ? req.body.image : "";
    }

    if (req.body.price !== undefined) {
      const price = Number(req.body.price);

      if (!Number.isFinite(price) || price <= 0) {
        return res.status(400).json({
          message: "Selling price must be greater than zero"
        });
      }

      updates.price = price;
    }

    if (req.body.originalPrice !== undefined) {
      const rawOriginalPrice = req.body.originalPrice;

      if (
        rawOriginalPrice === null ||
        rawOriginalPrice === ""
      ) {
        updates.originalPrice = null;
      } else {
        const originalPrice = Number(rawOriginalPrice);

        if (!Number.isFinite(originalPrice) || originalPrice < 0) {
          return res.status(400).json({
            message: "Original price must be a valid number"
          });
        }

        updates.originalPrice = originalPrice;
      }
    }

    const effectivePrice =
      updates.price !== undefined ? updates.price : product.price;

    const effectiveOriginalPrice =
      updates.originalPrice !== undefined
        ? updates.originalPrice
        : product.originalPrice;

    if (
      effectiveOriginalPrice !== null &&
      effectiveOriginalPrice !== undefined &&
      effectiveOriginalPrice < effectivePrice
    ) {
      return res.status(400).json({
        message: "Original price should be greater than the selling price"
      });
    }

    allowedFields.forEach((field) => {
      if (updates[field] !== undefined) {
        product[field] = updates[field];
      }
    });

    await product.save();

    res.status(200).json({
      message: "Product updated successfully",
      product
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// DELETE PRODUCT
router.delete("/delete/:id", authMiddleware, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    if (product.seller.toString() !== req.user.userId) {
      return res.status(403).json({
        message: "You can only delete your own products"
      });
    }

    await Product.findByIdAndDelete(req.params.id);

    res.status(200).json({
      message: "Product deleted successfully"
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

module.exports = router;


