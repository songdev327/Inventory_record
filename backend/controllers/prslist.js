const express = require("express");
const router = express.Router();
const axios = require("axios");

router.get("/prslist", async (req, res) => {
    try {
        // External API URL (ต้องตรวจสอบว่า URL นี้เข้าถึงได้จาก Server ของคุณ)
        const url =
            "http://wbp5.bp.minebea.local/pbass_api/PRSLIST/A35BP/T27HBI/ALL/20251208/20251208/ALL/ALL";

        // Bearer Token สำหรับการยืนยันตัวตน (ควรเก็บไว้ใน .env)
        const token =
            "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyaWQiOiJOVlRKNTYyIiwiZGl2aXNpb24iOiJUMjdIQkkiLCJhcGluYW1lIjoiUFJTTElTVCIsImV4cCI6MTc3MzU0MTg5NywiaXNzIjoiREVWIiwiYXVkIjoiaHR0cDovL2Rldl9kZW1vLmNvbSJ9.MKXuxbU_cWv_lFmuj92W8afdjTL5pNXs4YgoXVw8Xgs";

        console.log("📡 Calling External API:", url);

        // ทำการเรียก External API
        const response = await axios.get(url, {
            headers: {
                Authorization: `Bearer ${token}`,
            },
            //timeout: 15000,
        });

        // แสดงข้อมูลใน Console ของ Backend
        console.log("✅ Data received. Length:", response.data.length);
        // console.log("📄 Full API Response:", JSON.stringify(response.data, null, 2)); // ปิดไว้เพื่อไม่ให้ Console ล้นเกินไป

        // ส่งข้อมูลที่ได้รับจาก External API กลับไปให้ Frontend
        return res.json(response.data);

    } catch (err) {
        console.error("❌ --- SERVER ERROR (prslist) ---");
        console.error("❌ Message:", err.message);

        // กรณีที่ External API ตอบกลับมาด้วย Error Status Code (เช่น 401, 404, 500)
        if (err.response) {
            console.error("🔍 External API Status:", err.response.status);
            console.error("🔍 External API Data:", err.response.data);
            
            // ส่ง Status Code และ Error Data จาก External API กลับไปให้ Frontend
            return res.status(err.response.status).json({ 
                error: "External API responded with an error",
                status: err.response.status,
                data: err.response.data
            });
        }
        
        // กรณีที่ไม่สามารถเชื่อมต่อกับ External API ได้เลย (เช่น Timeout, Network Error)
        console.error("🔍 Connection Error:", err.code);
        return res.status(500).json({ error: "Failed to connect to External API", message: err.message, code: err.code });
    }
});

module.exports = router;