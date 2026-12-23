const express = require("express");
const router = express.Router();
const Order = require("../models/Order");
router.post("/createOrder", async (req, res) => {
  try {
    const {
      userPhone,
      customerName,
      customerEmail,
      products,
      productId,
      productName,
      productImage,
      quantity,
      price,
      paymentMethod,
      address
    } = req.body;

    if (!userPhone || !customerName || !address) {
      return res.status(400).json({
        success: false,
        message: "Phone, customer name and address are required."
      });
    }
    let orderProducts = [];
    if (Array.isArray(products)) {
      orderProducts = products;
    } else if (productId && productName) {
      orderProducts = [{
        productId,
        productName,
        productImage,
        quantity,
        price
      }];
    }
    if (orderProducts.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No products found in this order."
      });
    }

    const formattedProducts = orderProducts.map((item) => {
      const qty = Number(item.quantity);
      const itemPrice = Number(item.price);
      if (
        !item.productId ||
        !item.productName ||
        !Number.isInteger(qty) ||
        qty < 1 ||
        !Number.isFinite(itemPrice) ||
        itemPrice < 0
      ) {
        throw new Error("Invalid product details.");
      }

      return {
        productId: String(item.productId),
        productName: item.productName,
        productImage: item.productImage || "",
        quantity: qty,
        price: itemPrice,
        total: itemPrice * qty
      };
    });

    const totalAmount = formattedProducts.reduce(
      (sum, item) => sum + item.total,
      0
    );

    const order = new Order({
      orderId: "ORD" + Date.now() + Math.floor(Math.random() * 1000),
      userPhone: String(userPhone),
      customerName,
      customerEmail: customerEmail || "",
      products: formattedProducts,
      totalAmount,
      paymentMethod: paymentMethod || "Cash on Delivery",
      paymentStatus: "Pending",
      address
    });

    await order.save();

    res.status(201).json({
      success: true,
      message: "Order placed successfully!",
      order
    });
  } catch (error) {
    console.error("Create order error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Unable to place order."
    });
  }
});
router.get("/allOrders", async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      orders
    });
  } catch (error) {
    console.error("Fetch all orders error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch orders."
    });
  }
});
router.get("/myOrders/:phone", async (req, res) => {
  try {
    const orders = await Order.find({
      userPhone: req.params.phone
    }).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      orders
    });
  } catch (error) {
    console.error("Fetch orders error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch orders."
    });
  }
});
router.put("/updateStatus/:id", async (req, res) => {
  try {
    const allowedStatuses = [
      "Order Placed",
      "Processing",
      "Shipped",
      "Out for Delivery",
      "Delivered",
      "Cancelled"
    ];
    const { orderStatus } = req.body;
    if (!allowedStatuses.includes(orderStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid delivery status."
      });
    }
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { orderStatus },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found."
      });
    }
    res.status(200).json({
      success: true,
      message: "Delivery status updated.",
      order
    });
  } catch (error) {
    console.error("Update delivery status error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to update delivery status."
    });
  }
});

router.put("/updatePayment/:id", async (req, res) => {
  try {
    const allowedStatuses = [
      "Pending",
      "Paid",
      "Failed",
      "Refunded"
    ];

    const { paymentStatus } = req.body;
    if (!allowedStatuses.includes(paymentStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment status."
      });
    }
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { paymentStatus },
      { new: true, runValidators: true }
    );
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found."
      });
    }
    res.status(200).json({
      success: true,
      message: "Payment status updated.",
      order
    });
  } catch (error) {
    console.error("Update payment status error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update payment status."
    });
  }
});

router.put("/cancelOrder/:id", async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      userPhone: req.body.userPhone
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found."
      });
    }
    if (!["Order Placed", "Processing"].includes(order.orderStatus)) {
      return res.status(400).json({
        success: false,
        message: "This order can no longer be cancelled."
      });
    }
    order.orderStatus = "Cancelled";
    await order.save();

    res.status(200).json({
      success: true,
      message: "Order cancelled successfully.",
      order
    });
  } catch (error) {
    console.error("Cancel order error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to cancel order."
    });
  }
});

module.exports = router;