const express = require("express");
const router = express.Router();
const axios = require("axios");


// API ใหม่สำหรับรวมข้อมูล PRS และ NG (ดึงข้อมูลจาก API ต่างประเทศ)
router.get("/prs-with-ng", async (req, res) => {
    try {
        //API สำหรับดึงข้อมูล PRS
        const prsUrl = `${process.env.API_BASE_URL}/api/prslist`;
        //const prsUrl = "http://localhost:3005/api/prslist";

        // API สำหรับดึงข้อมูล NG จากระบบภายนอก
        const ngUrl = "http://wbp5.bp.minebea.local/pbass_api/NGLIST/A35BP/T27HBI/20251208/20251209/ALL/ALL";

        // Bearer Token สำหรับการยืนยันตัวตน (ควรเก็บไว้ใน .env)
        const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyaWQiOiJOVlRKNTYyIiwiZGl2aXNpb24iOiJUMjdIQkkiLCJhcGluYW1lIjoiTkdMSVNUIiwiZXhwIjoxNzczNTQwOTE0LCJpc3MiOiJERVYiLCJhdWQiOiJodHRwOi8vZGV2X2RlbW8uY29tIn0.kZyrhA5OGuwSAA47BsZHBXn6pRCn-l8m0stdOFdzcAA";

        // เรียกข้อมูลจากทั้งสอง API
        const [prsRes, ngRes] = await Promise.all([
            axios.get(prsUrl),
            axios.get(ngUrl, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })
        ]);

        // แปลงข้อมูลจาก PRS
        const prsData = prsRes.data.Data || prsRes.data;

        // แปลงข้อมูลจาก NG
        const ngData = ngRes.data.Data || ngRes.data;

        console.log("NG Data Sample (First Item):", ngData[0]);
        console.log("PRS Data Sample (First Item):", prsData[0]);

        // Helper function to normalize Date to YYYYMMDD
        const toDateKey = (dateVal) => {
            if (!dateVal) return "N/A";
            const strVal = String(dateVal).trim();

            // 1. Check DD/MM/YYYY (e.g. 08/12/2025 -> 12 Dec 2025)
            const ddmmyyyy = strVal.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
            if (ddmmyyyy) {
                const dd = ddmmyyyy[1].padStart(2, "0");
                const mm = ddmmyyyy[2].padStart(2, "0");
                const yyyy = ddmmyyyy[3];
                return `${yyyy}${mm}${dd}`;
            }

            // 2. Check YYYY/MM/DD (e.g. 2025/12/08 -> 08 Dec 2025)
            const yyyymmdd_slash = strVal.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
            if (yyyymmdd_slash) {
                const yyyy = yyyymmdd_slash[1];
                const mm = yyyymmdd_slash[2].padStart(2, "0");
                const dd = yyyymmdd_slash[3].padStart(2, "0");
                return `${yyyy}${mm}${dd}`;
            }

            // 3. Fallback: Check YYYY-MM-DD
            const yyyymmdd_dash = strVal.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
            if (yyyymmdd_dash) {
                const yyyy = yyyymmdd_dash[1];
                const mm = yyyymmdd_dash[2].padStart(2, "0");
                const dd = yyyymmdd_dash[3].padStart(2, "0");
                return `${yyyy}${mm}${dd}`;
            }

            // 4. Try treating as Date object (Caution: locale dependent)
            let d = new Date(dateVal);
            if (!isNaN(d.getTime())) {
                const yyyy = d.getFullYear();
                const mm = String(d.getMonth() + 1).padStart(2, "0");
                const dd = String(d.getDate()).padStart(2, "0");
                return `${yyyy}${mm}${dd}`;
            }

            // 5. If it's a string like "20251209", just strip non-digits
            const clean = strVal.replace(/\D/g, '');
            if (clean.length === 8) return clean;

            return strVal;
        };

        // Helper to normalize strings (trim, uppercase)
        const normalizeStr = (str) => String(str || "").trim().toUpperCase();

        // สร้าง Map สำหรับการ Join ข้อมูล
        const ngQtyMap = {};

        // Debug counters
        let ngCount = 0;
        let matchCount = 0;

        // สร้าง NG Map โดยใช้ ITEM_NO + PROD_DATE
        if (Array.isArray(ngData)) {
            ngData.forEach(ng => {
                const itemNo = normalizeStr(ng.ITEM_NO);
                // Try MONO or MO_NO just in case
                const mono = normalizeStr(ng.MONO || ng.MO_NO);
                const dateKey = toDateKey(ng.PROD_DATE || ng.PRODUCTION_DATE);

                const key = `${itemNo}|${mono}|${dateKey}`;
                const qty = Number(ng.NG_QTY || 0);

                if (qty > 0) {
                    ngQtyMap[key] = (ngQtyMap[key] || 0) + qty;
                    // Log first few insertions
                    if (ngCount < 3) console.log(`[NG MAP ADD] Key: ${key}, Qty: ${qty}, RawDate: ${ng.PROD_DATE}`);
                    ngCount++;
                }
            });
        }

        console.log(`Total NG Items with Qty > 0 mapped: ${ngCount}`);

        // รวมข้อมูล PRS และ NG
        const mergedData = prsData.map(prs => {
            const itemNo = normalizeStr(prs.ITEM_NO);
            const mono = normalizeStr(prs.MO_NO || prs.MONO);
            const dateKey = toDateKey(prs.PRODUCTION_DATE || prs.PROD_DATE);

            const key = `${itemNo}|${mono}|${dateKey}`;
            const mergedQty = ngQtyMap[key] || 0;

            if (mergedQty > 0) matchCount++;

            // Debug failure for first item if not matching but expected
            // if (prsData.indexOf(prs) === 0) console.log(`[PRS CHECK] Key: ${key}, MergedQty: ${mergedQty}, RawDate: ${prs.PRODUCTION_DATE}`);

            return {
                ...prs,
                NG_QTY_MERGED: mergedQty,
            };
        });

        console.log(`Total PRS Items matched with NG: ${matchCount}`);

        // ส่งข้อมูลที่รวมแล้วไปให้ Frontend
        return res.json(mergedData);

    } catch (err) {
        console.error("❌ Error in API:", err.message);
        return res.status(500).json({ error: "Failed to fetch data", message: err.message });
    }
});

module.exports = router;
