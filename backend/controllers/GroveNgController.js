const express = require("express");
const router = express.Router();
const GroveNgModel = require("../models/GroveNgModel");

// Get all items
router.get("/grove-ng", async (req, res) => {
    try {
        const data = await GroveNgModel.findAll();
        res.json({ Data: data });
    } catch (err) {
        console.error("Error fetching grove models:", err);
        res.status(500).json({ error: err.message });
    }
});

// Create new item
router.post("/grove-ng", async (req, res) => {
    try {
        const newItem = await GroveNgModel.create(req.body);
        res.status(201).json(newItem);
    } catch (err) {
        console.error("Error creating grove model:", err);
        res.status(500).json({ error: err.message });
    }
});

// Update item
router.put("/grove-ng/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const [updated] = await GroveNgModel.update(req.body, {
            where: { id: id }
        });
        if (updated) {
            const updatedItem = await GroveNgModel.findOne({ where: { id: id } });
            res.status(200).json(updatedItem);
        } else {
            res.status(404).json({ error: "Item not found" });
        }
    } catch (err) {
        console.error("Error updating grove model:", err);
        res.status(500).json({ error: err.message });
    }
});

// Delete item
router.delete("/grove-ng/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const deleted = await GroveNgModel.destroy({
            where: { id: id }
        });
        if (deleted) {
            res.status(204).send();
        } else {
            res.status(404).json({ error: "Item not found" });
        }
    } catch (err) {
        console.error("Error deleting grove model:", err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;