const express = require("express");
const router = express.Router();
const axios = require("axios");

router.get("/inventory", async (req, res) => {
    try {
        const url =
            "http://wbp5.bp.minebea.local/pbass_api/STKINV/A35BP/T27HBI/P/2025/11/ALL/ALL/1/ALL";

        const token =
            "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyaWQiOiJOVlRKNTYyIiwiZGl2aXNpb24iOiJUMjdIQkkiLCJhcGluYW1lIjoiU1RLSU5WIiwiZXhwIjoxNzcyMDc0MDA1LCJpc3MiOiJERVYiLCJhdWQiOiJodHRwOi8vZGV2X2RlbW8uY29tIn0.8oskvadRn3eeQSs1M4Cj8z0ANcHJedPCZl77VSyVwWI";

        console.log("📡 Calling API:", url);

        const response = await axios.get(url, {
            headers: {
                Authorization: `Bearer ${token}`,
            },
            timeout: 15000,
        });

        console.log("✅ Data received:", response.data.length);

        console.log("📄 Full API Response:");
        console.log(JSON.stringify(response.data, null, 2));

        res.json(response.data);

    } catch (err) {
        console.error("❌ API Error:", err.message);
        if (err.response) {
            console.log("🔍 Status:", err.response.status);
            console.log("🔍 Data:", err.response.data);
        }
        res.status(500).json({ error: "Inventory API Error" });
    }
});

module.exports = router;



