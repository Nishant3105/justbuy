const User = require("../user/user.model");
const Product = require("../product/product.model");
const Order = require("../order/order.model");

const getDashboardStats = async (req, res) => {
  try {
    const [totalUsers, totalProducts, totalOrders, revenue] =
      await Promise.all([
        User.countDocuments(),
        Product.countDocuments(),
        Order.countDocuments(),
        Order.aggregate([
          {
            $group: {
              _id: null,
              total: { $sum: "$totalAmount" }
            }
          }
        ])
      ]);

    res.json({
      totalUsers,
      totalProducts,
      totalOrders,
      revenue: revenue[0]?.total || 0
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.aggregate([
      {
        $sort: { createdAt: -1 }
      },
      {
        $lookup: {
          from: "products",
          let: {
            productIds: "$items.product"
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $in: ["$_id", "$$productIds"]
                }
              }
            },
            {
              $project: {
                name: 1,
                price: 1,
                mainImage: 1
              }
            }
          ],
          as: "products"
        }
      },
      {
        $project: {
          user: 1,
          total: { $divide: ["$total", 100] },
          items: {
            $map: {
              input: "$items",
              as: "item",
              in: {
                $mergeObjects: [
                  "$$item",
                  {
                    price: { $divide: ["$$item.price", 100] },
                    product: {
                      $arrayElemAt: [
                        {
                          $filter: {
                            input: "$products",
                            as: "product",
                            cond: {
                              $eq: ["$$product._id", "$$item.product"]
                            }
                          }
                        },
                        0
                      ]
                    }
                  }
                ]
              }
            }
          }
        }
      }
    ]);

    res.json({ orders });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch orders" });
  }
};

module.exports = {
  getDashboardStats,
  getAllOrders,
};