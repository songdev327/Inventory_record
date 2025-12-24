const express = require('express');
const router = express.Router();
const db = require('./connectDB'); // สมมติว่าไฟล์เชื่อมต่อคือ db.js

router.post('/api/save-prs', async (req, res) => {
    // 1. รับข้อมูลจาก Frontend (Body ของ Request)
    const { item_no, ok_qty, item_spec } = req.body; 

    // 2. คำสั่ง SQL สำหรับบันทึกข้อมูล (INSERT INTO)
    const queryText = `
        INSERT INTO prs_table (item_no, ok_qty, item_spec, created_at) 
        VALUES ($1, $2, $3, NOW()) 
        RETURNING *;
    `;
    const values = [item_no, ok_qty, item_spec];

    try {
        // 3. เรียกใช้คำสั่ง SQL ผ่าน connection pool
        const result = await db.query(queryText, values);
        
        // 4. ส่งสถานะความสำเร็จกลับไป
        res.status(201).json({ 
            message: 'Data successfully saved to PostgreSQL', 
            data: result.rows[0] // ข้อมูลที่ถูกบันทึก
        });

    } catch (err) {
        console.error('❌ Error saving data to DB:', err);
        res.status(500).json({ error: 'Failed to save data' });
    }
});

module.exports = router;