const express = require("express");
const router = express.Router();
const axios = require("axios");

router.get("/transection", async (req, res) => {
    try {
        const url =
            "http://wbp5.bp.minebea.local/pbass_api/TRANS/A35BP/T27HBI/P/R*/20251203/20251203/ALL/ALL/ALL";

        const token =
            "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyaWQiOiJOVlRKNTYyIiwiZGl2aXNpb24iOiJUMjdIQkkiLCJhcGluYW1lIjoiVFJBTlMiLCJleHAiOjE3NzI1MjE5NDQsImlzcyI6IkRFViIsImF1ZCI6Imh0dHA6Ly9kZXZfZGVtby5jb20ifQ.GKgQ2krLvh2qFJ-0a-oqCEAdfNTIKPJxd0qUzOuLmcQ";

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
        res.status(500).json({ error: "transection API Error" });
    }
});

module.exports = router;



