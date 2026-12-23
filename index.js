const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const orderRoutes = require("./routes/orderRoutes");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Reusable MongoDB connection for serverless (Vercel) & local
let isConnected = false;
async function connectDB() {
    if (isConnected) return;
    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI is missing in Environment Variables");
    }
    const db = await mongoose.connect(process.env.MONGO_URI);
    isConnected = db.connections[0].readyState === 1;
    console.log("MongoDB Connected Successfully");
}

// Ensure DB is connected before handling API requests
app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (err) {
        console.error("MongoDB Connection Failed:", err.message);
        res.status(500).json({ success: false, message: "Database connection failed", error: err.message });
    }
});

app.use("/api/orders", orderRoutes);

const Product1Schema = new mongoose.Schema({
    productId: {
        type: String,
        required: true,
        unique: true
    },
    name: String,
    Category: String,
    price: String,
    disCounted: String,
    offerPercentage: String,
    ratings: Number,
    ratingUsers: Number,
    image: String,
    description: String,
    stock: String
});

const Product1 = mongoose.models.Product1 || mongoose.model("Product1", Product1Schema);

app.get("/", (req, res) => {
    res.send("E-commerce Backend is Working!");
});

app.post("/addProducts", async (req, res) => {
    try {
        const prod = await Product1.create(req.body);
        res.status(201).json({
            success: true,
            message: "Product added successfully",
            product: prod
        });
    } catch (err) {
        console.log("Add Product Error:", err);
        res.status(500).json({
            success: false,
            message: "Failed to add product",
            error: err.message
        });
    }
});

app.get("/getProducts", async (req, res) => {
    try {
        const products = await Product1.find({});
        res.status(200).json(products);
    } catch (err) {
        console.log("GET PRODUCTS ERROR:", err.stack);
        res.status(500).json({
            success: false,
            message: err.message
        });
    }
});

app.put("/updateProduct/:id", async (req, res) => {
    try {
        const updatedProduct = await Product1.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );
        if (!updatedProduct) {
            return res.status(404).json({ message: "Product not found" });
        }
        res.status(200).json({
            message: "Product updated successfully",
            product: updatedProduct
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

app.delete("/deleteProduct/:id", async (req, res) => {
    try {
        const deletedProduct = await Product1.findByIdAndDelete(req.params.id);
        if (!deletedProduct) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }
        res.status(200).json({
            success: true,
            message: "Product deleted successfully"
        });
    } catch (err) {
        console.log("Delete Product Error:", err);
        res.status(500).json({
            success: false,
            message: err.message
        });
    }
});

// Run server locally only; Vercel uses the exported app
if (process.env.VERCEL !== "1") {
    const PORT = process.env.PORT || 5000;
    connectDB()
        .then(() => {
            app.listen(PORT, "0.0.0.0", () => {
                console.log(`Server running on port ${PORT}`);
            });
        })
        .catch((err) => {
            console.log("MongoDB Connection Failed:", err);
        });
}

module.exports = app;

