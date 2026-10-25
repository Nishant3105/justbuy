const Order = require("../order/order.model");
const User = require("../user/user.model");
const Product = require("../product/product.model");
const Query = require("../query/query.model")

exports.summary = async (req, res) => {
  try {
    const [users, products, orders, revenue] = await Promise.all([

      User.countDocuments(),

      Product.countDocuments({ status: "active" }),

      Order.countDocuments(),

      Order.aggregate([
        { $match: { paymentStatus: "paid" } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: { $divide: ["$total", 100] } }
          }
        }
      ])
    ]);

    res.json({
      totalUsers: users,
      totalProducts: products,
      totalOrders: orders,
      totalRevenue: revenue[0]?.totalRevenue || 0
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.revenue = async (req, res) => {
  try {

    const data = await Order.aggregate([

      { $match: { paymentStatus: "paid" } },

      {
        $group: {
          _id: {
            year: { $year: "$paidAt" },
            month: { $month: "$paidAt" },
            day: { $dayOfMonth: "$paidAt" }
          },
          revenue: { $sum: { $divide: ["$total", 100] } }
        }
      },

      { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 } }

    ]);

    res.json(data);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.orders = async (req, res) => {
  try {

    const data = await Order.aggregate([
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
            day: { $dayOfMonth: "$createdAt" }
          },
          orders: { $sum: { $divide: ["$total", 100] } }
        }
      },

      { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 } }

    ]);

    res.json(ans);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.users = async (req, res) => {
  try {

    const data = await User.aggregate([

      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" }
          },
          users: { $sum: 1 }
        }
      },

      { $sort: { "_id.year": 1, "_id.month": 1 } }

    ]);

    res.json(data);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


exports.paymentStatus = async (req, res) => {
  try {

    const data = await Order.aggregate([

      {
        $group: {
          _id: "$paymentStatus",
          count: { $sum: 1 }
        }
      }

    ]);

    res.json(data);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.orderStatus = async (req, res) => {
  try {

    const data = await Order.aggregate([

      {
        $group: {
          _id: "$orderStatus",
          count: { $sum: 1 }
        }
      }

    ]);

    res.json(data);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.topProducts = async (req, res) => {
  try {

    const data = await Product.find()
      .sort({ sold: -1 })
      .limit(10)
      .select("name sold revenue mainImage");

    res.json(data);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


exports.categorySales = async (req, res) => {
  try {

    const data = await Product.aggregate([

      {
        $group: {
          _id: "$category",
          revenue: { $sum: "$revenue" },
          sold: { $sum: "$sold" }
        }
      },

      { $sort: { revenue: -1 } }

    ]);

    res.json(data);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


exports.recentOrders = async (req, res) => {
  try {

    const data = await Order.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("user", "firstName lastName email")
      .select("total paymentStatus orderStatus createdAt");

    res.json(data);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const sanitizeName = (value) =>
  value.replace(/[^\p{L}\p{M}\s'-]/gu, "").trim();

const sanitizeEmail = (value) =>
  value.replace(/[^a-zA-Z0-9@._+-]/g, "").trim().toLowerCase();

const sanitizeQuery = (value) =>
  value.replace(/[<>]/g, "").trim();

exports.createQuery = async (req, res) => {
  try {
    const { contactname, email, query } = req.body;

    if (
      typeof contactname !== "string" ||
      typeof email !== "string" ||
      typeof query !== "string"
    ) {
      return res.status(400).json({
        status: "error",
        message: "Name, email and query must be strings.",
      });
    }

    const sanitizedName = sanitizeName(contactname);
    const sanitizedEmail = sanitizeEmail(email);
    const sanitizedQuery = sanitizeQuery(query);

    if (
      !sanitizedName ||
      !sanitizedEmail ||
      !sanitizedQuery
    ) {
      return res.status(400).json({
        status: "error",
        message: "All fields are required.",
      });
    }

    if (sanitizedName.length > 100) {
      return res.status(400).json({
        status: "error",
        message: "Name cannot exceed 100 characters.",
      });
    }

    if (
      sanitizedQuery.length < 5 ||
      sanitizedQuery.length > 5000
    ) {
      return res.status(400).json({
        status: "error",
        message: "Message must be between 5 and 5000 characters.",
      });
    }

    if (
      sanitizedEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sanitizedEmail)
    ) {
      return res.status(400).json({
        status: "error",
        message: "Please provide a valid email address.",
      });
    }

    const result = await Query.create({
      name: sanitizedName,
      email: sanitizedEmail,
      query: sanitizedQuery,
    })

    return res.status(201).json({
      status: "success",
      message: "Your message was submitted successfully.",
    });
  } catch (error) {
    console.error("Contact query error:", error);

    return res.status(500).json({
      status: "error",
      message: "Internal server error.",
    });
  }
};






