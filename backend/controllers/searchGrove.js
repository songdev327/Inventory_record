const express = require("express");
const router = express.Router();
const axios = require("axios");

/**
 * แปลงวันที่ทุก format → YYYYMMDD
 * PRS : 08/12/2025
 * NG  : 2025/12/08
 */
const normalizeDate = (d) => {
    if (!d) return "";
    const s = String(d).trim();

    if (s.includes("/")) {
        const parts = s.split("/");
        // DD/MM/YYYY หรือ YYYY/MM/DD
        if (parts[0].length === 2) {
            const [dd, mm, yyyy] = parts;
            return `${yyyy}${mm}${dd}`;
        } else {
            const [yyyy, mm, dd] = parts;
            return `${yyyy}${mm}${dd}`;
        }
    }

    if (s.includes("-")) return s.replace(/-/g, "");
    return s;
};

const normalizeStr = (v) => String(v || "").trim().toUpperCase();

router.get("/search-grove", async (req, res) => {
    try {
        const { model, ng, startDate, endDate} = req.query;
        const hasNgFilter = !!ng;

        if (!startDate || !endDate) {
      return res.status(400).json({ error: "startDate and endDate are required" });
    }

    const start = normalizeDate(startDate);
    const end = normalizeDate(endDate);

        // ===== PRS API =====
        const prsUrl =
            `http://wbp5.bp.minebea.local/pbass_api/PRSLIST/A35BP/T27HBI/ALL/${start}/${end}/ALL/ALL`;

        const prsToken =
            "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyaWQiOiJOVlRKNTYyIiwiZGl2aXNpb24iOiJUMjdIQkkiLCJhcGluYW1lIjoiUFJTTElTVCIsImV4cCI6MTc3MzU0MTg5NywiaXNzIjoiREVWIiwiYXVkIjoiaHR0cDovL2Rldl9kZW1vLmNvbSJ9.MKXuxbU_cWv_lFmuj92W8afdjTL5pNXs4YgoXVw8Xgs";

        // ===== NG API =====
        const ngUrl =
            `http://wbp5.bp.minebea.local/pbass_api/NGLIST/A35BP/T27HBI/${start}/${end}/ALL/ALL`;

        const ngToken =
            "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyaWQiOiJOVlRKNTYyIiwiZGl2aXNpb24iOiJUMjdIQkkiLCJhcGluYW1lIjoiTkdMSVNUIiwiZXhwIjoxNzczNTQwOTE0LCJpc3MiOiJERVYiLCJhdWQiOiJodHRwOi8vZGV2X2RlbW8uY29tIn0.kZyrhA5OGuwSAA47BsZHBXn6pRCn-l8m0stdOFdzcAA";

        // ===== เรียก API =====
        const [prsRes, ngRes] = await Promise.all([
            axios.get(prsUrl, {
                headers: { Authorization: `Bearer ${prsToken}` },
                timeout: 300000, // 5 นาที
            }),
            axios.get(ngUrl, {
                headers: { Authorization: `Bearer ${ngToken}` },
                timeout: 300000, // 5 นาที
            }),
        ]);

        // ===== Normalize response =====
        const prsData = Array.isArray(prsRes.data)
            ? prsRes.data
            : prsRes.data?.Data || [];

        const ngData = Array.isArray(ngRes.data)
            ? ngRes.data
            : ngRes.data?.Data || [];

        // ===== Filter PRS ตาม Model =====
        let prsFiltered = prsData;
        if (model) {
            const m = normalizeStr(model);
            prsFiltered = prsFiltered.filter(
                p => normalizeStr(p.ITEM_NAME) === m
            );
        }

        // ===== สร้าง NG MAP : MO + PROCESS + DATE =====
        const ngMap = {};
        ngData.forEach(n => {
            const key = [
                normalizeStr(n.MONO),              // = MO_NO
                normalizeStr(n.PROCESS_CODE),
                normalizeDate(n.PROD_DATE)
            ].join("|");

            if (!ngMap[key]) {
                ngMap[key] = { ...n };
            } else {
                ngMap[key].NG_QTY =
                    Number(ngMap[key].NG_QTY || 0) +
                    Number(n.NG_QTY || 0);
            }
        });

        // ===== JOIN PRS + NG =====
        const result = prsFiltered.map(p => {
            const key = [
                normalizeStr(p.MO_NO),
                normalizeStr(p.PROCESS_CODE),
                normalizeDate(p.PRODUCTION_DATE)
            ].join("|");

            const ngRow = ngMap[key] || {};

            // ถ้าเลือก NG แต่ไม่ตรง → ไม่เอา
            if (
                hasNgFilter &&
                normalizeStr(ngRow.NG_CODE) !== normalizeStr(ng)
            ) {
                return null;
            }

            return {
                PRODUCTION_DATE: p.PRODUCTION_DATE,
                ITEM_NAME: p.ITEM_NAME,
                MODEL: p.MODEL,
                OK_QTY: p.OK_QTY,
                PROCESS_NAME: p.PROCESS_NAME,
                PROD_DATE: ngRow.PROD_DATE || "",
                NG_CODE: ngRow.NG_CODE || "",
                NG_NAME: ngRow.NG_NAME || "",
                NG_QTY: Number(ngRow.NG_QTY || 0),
            };
        }).filter(Boolean);

        return res.json(result);

    } catch (err) {
        console.error("❌ search-grove error:", err.message);
        return res.status(500).json({ error: err.message });
    }
});


router.get("/search-grove-summary-old", async (req, res) => {
  try {
    const { model, startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ error: "startDate and endDate are required" });
    }

    const start = normalizeDate(startDate);
    const end = normalizeDate(endDate);

    const prsUrl =
      `http://wbp5.bp.minebea.local/pbass_api/PRSLIST/A35BP/T27HBI/ALL/${start}/${end}/ALL/ALL`;

    const prsToken =
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyaWQiOiJOVlRKNTYyIiwiZGl2aXNpb24iOiJUMjdIQkkiLCJhcGluYW1lIjoiUFJTTElTVCIsImV4cCI6MTc3MzU0MTg5NywiaXNzIjoiREVWIiwiYXVkIjoiaHR0cDovL2Rldl9kZW1vLmNvbSJ9.MKXuxbU_cWv_lFmuj92W8afdjTL5pNXs4YgoXVw8Xgs";

    const prsRes = await axios.get(prsUrl, {
      headers: { Authorization: `Bearer ${prsToken}` },
      timeout: 300000, // 5 นาที
    });

    const prsData = Array.isArray(prsRes.data)
      ? prsRes.data
      : prsRes.data?.Data || [];

    // ===== filter model =====
    const filtered = model
      ? prsData.filter(
          p => normalizeStr(p.ITEM_NAME) === normalizeStr(model)
        )
      : prsData;

    /**
     * summary structure
     */
    const summary = {
      columns: [],
      rows: {
        input: {},
        output: {},
        reject: {},
        yield: {}
      }
    };

    const daySet = new Set();
    const monthSet = new Set();

    // =========================
    // 🔹 Day summary (ใช้ OK + NG)
    // =========================
    filtered.forEach(p => {
      const normDate = normalizeDate(p.PRODUCTION_DATE); // YYYYMMDD
      const day = normDate.slice(6, 8);                  // DD
      const yyyymm = normDate.slice(0, 6);               // YYYYMM

      daySet.add(day);
      monthSet.add(yyyymm);

      summary.rows.output[day] =
        (summary.rows.output[day] || 0) + Number(p.OK_QTY || 0);

      summary.rows.reject[day] =
        (summary.rows.reject[day] || 0) + Number(p.NG_QTY || 0);
    });

    // =========================
    // 🔹 Month summary
    // =========================
    filtered.forEach(p => {
      const yyyymm = normalizeDate(p.PRODUCTION_DATE).slice(0, 6);

      summary.rows.output[yyyymm] =
        (summary.rows.output[yyyymm] || 0) + Number(p.OK_QTY || 0);

      summary.rows.reject[yyyymm] =
        (summary.rows.reject[yyyymm] || 0) + Number(p.NG_QTY || 0);
    });

    // =========================
    // 🔹 Calculate Input + Yield
    // =========================
    const keys = new Set([
      ...Object.keys(summary.rows.output),
      ...Object.keys(summary.rows.reject),
    ]);

    keys.forEach(k => {
      const output = summary.rows.output[k] || 0;
      const reject = summary.rows.reject[k] || 0;

      summary.rows.input[k] = output + reject;
      summary.rows.yield[k] =
        summary.rows.input[k] > 0
          ? +(reject / summary.rows.input[k] * 100).toFixed(2)
          : 0;
    });

    // =========================
    // 🔹 Total
    // =========================
    summary.rows.output.Total =
      Object.values(summary.rows.output).reduce((a, b) => a + b, 0);

    summary.rows.reject.Total =
      Object.values(summary.rows.reject).reduce((a, b) => a + b, 0);

    summary.rows.input.Total =
      summary.rows.output.Total + summary.rows.reject.Total;

    summary.rows.yield.Total =
      summary.rows.input.Total > 0
        ? +(summary.rows.reject.Total / summary.rows.input.Total * 100).toFixed(2)
        : 0;

    // =========================
    // 🔹 columns order
    // =========================
    const months = Array.from(monthSet).sort();          // YYYYMM
    const days = Array.from(daySet).sort((a, b) => b - a); // DD desc

    summary.columns = [...months, "Total", ...days];

    return res.json(summary);

  } catch (err) {
    console.error("❌ summary error:", err.message);
    return res.status(500).json({ error: err.message });
  }
});

router.get("/search-grove-summary", async (req, res) => {
  try {
    const { model, startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ error: "startDate and endDate are required" });
    }

    const start = normalizeDate(startDate);
    const end = normalizeDate(endDate);

    const prsUrl =
      `http://wbp5.bp.minebea.local/pbass_api/PRSLIST/A35BP/T27HBI/ALL/${start}/${end}/ALL/ALL`;

    const prsToken = 
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyaWQiOiJOVlRKNTYyIiwiZGl2aXNpb24iOiJUMjdIQkkiLCJhcGluYW1lIjoiUFJTTElTVCIsImV4cCI6MTc3MzU0MTg5NywiaXNzIjoiREVWIiwiYXVkIjoiaHR0cDovL2Rldl9kZW1vLmNvbSJ9.MKXuxbU_cWv_lFmuj92W8afdjTL5pNXs4YgoXVw8Xgs";

    const prsRes = await axios.get(prsUrl, {
      headers: { Authorization: `Bearer ${prsToken}` },
      timeout: 300000, // 5 นาที

    });

    const prsData = Array.isArray(prsRes.data)
      ? prsRes.data
      : prsRes.data?.Data || [];

    /* ===== filter model ===== */
    const filtered = model
      ? prsData.filter(p =>
          normalizeStr(p.ITEM_NAME) === normalizeStr(model)
        )
      : prsData;

    /* ===== summary structure ===== */
    const summary = {
      columns: [],
      rows: {
        input: {},
        output: {},
        reject: {},
        yield: {}
      }
    };

    const daySet = new Set();
    const monthSet = new Set();

    /* ===== Day & Month aggregation ===== */
    filtered.forEach(p => {
      const norm = normalizeDate(p.PRODUCTION_DATE); // YYYYMMDD
      const day = norm.slice(6, 8);                  // DD
      const month = norm.slice(0, 6);                // YYYYMM

      daySet.add(day);
      monthSet.add(month);

      const ok = Number(p.OK_QTY || 0);
      const ng = Number(p.NG_QTY || 0);

      // ---- day ----
      summary.rows.output[day] =
        (summary.rows.output[day] || 0) + ok;

      summary.rows.reject[day] =
        (summary.rows.reject[day] || 0) + ng;

      // ---- month ----
      summary.rows.output[month] =
        (summary.rows.output[month] || 0) + ok;

      summary.rows.reject[month] =
        (summary.rows.reject[month] || 0) + ng;
    });

    /* ===== Input + Yield ===== */
    const allKeys = new Set([
      ...Object.keys(summary.rows.output),
      ...Object.keys(summary.rows.reject),
    ]);

    allKeys.forEach(k => {
      const output = summary.rows.output[k] || 0;
      const reject = summary.rows.reject[k] || 0;

      summary.rows.input[k] = output + reject;
      summary.rows.yield[k] =
        summary.rows.input[k] > 0
          ? +(reject / summary.rows.input[k] * 100).toFixed(2)
          : 0;
    });

    /* ===== ✅ Total (เฉพาะ day ที่เลือก) ===== */
    const days = Array.from(daySet);

    summary.rows.output.Total =
      days.reduce((s, d) => s + (summary.rows.output[d] || 0), 0);

    summary.rows.reject.Total =
      days.reduce((s, d) => s + (summary.rows.reject[d] || 0), 0);

    summary.rows.input.Total =
      summary.rows.output.Total + summary.rows.reject.Total;

    summary.rows.yield.Total =
      summary.rows.input.Total > 0
        ? +(summary.rows.reject.Total / summary.rows.input.Total * 100).toFixed(2)
        : 0;

    /* ===== columns order ===== */
    summary.columns = [
      ...Array.from(monthSet).sort(),   // 202512
      "Total",
      ...days.sort((a, b) => b - a)     // 12,11,10,09,08
    ];

    return res.json(summary);

  } catch (err) {
    console.error("❌ summary error:", err.message);
    return res.status(500).json({ error: err.message });
  }
});


module.exports = router;
