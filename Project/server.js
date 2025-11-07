const express = require("express");
const mysql = require("mysql");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const session = require("express-session");
const multer = require("multer");
const path = require("path");
const PDFDocument = require("pdfkit");

const app = express();
app.use(cors());
app.use(express.json());

app.use(session({
    secret: "secretkey",
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false }
}));

const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Ketan@123",
    database: "user_database"
});

db.connect(err => {
    if (err) throw err;
    console.log("✅ Connected to MySQL database");
});

const storage = multer.memoryStorage();
const upload = multer({ storage });

// Register
app.post("/register", async (req, res) => {
    const { name, email, phone, password, role, year } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);

    let sql, values;
    if (role === "Student") {
        sql = "INSERT INTO students (name, email, phone, password, year) VALUES (?, ?, ?, ?, ?)";
        values = [name, email, phone, hashedPassword, year || null];
    } else if (role === "Faculty") {
        sql = "INSERT INTO faculty (name, email, phone, password) VALUES (?, ?, ?, ?)";
        values = [name, email, phone, hashedPassword];
    } else {
        return res.status(400).json({ message: "❌ Invalid role selected!" });
    }

    db.query(sql, values, err => {
        if (err) {
            console.error("Registration Error:", err);
            return res.status(500).json({ message: "❌ Registration failed!" });
        }
        res.json({ message: "✅ Account Created Successfully!" });
    });
});

// Login
app.post("/login", (req, res) => {
    const { email, password, role } = req.body;
    const table = role === "Student" ? "students" : role === "Faculty" ? "faculty" : role === "Admin" ? "admin" : null;
    if (!table) return res.json({ message: "❌ Invalid role selected!" });

    db.query(`SELECT * FROM ${table} WHERE email = ?`, [email], async (err, results) => {
        if (err) return res.status(500).json({ message: "❌ Database error!" });
        if (results.length === 0) return res.json({ message: "❌ Invalid Credentials!" });

        const validPassword = await bcrypt.compare(password, results[0].password);
        if (!validPassword) return res.json({ message: "❌ Invalid Credentials!" });

        req.session.user = { id: results[0].id, role };
        const redirectUrl = role === "Student" ? "/StudentProfile.html" : role === "Faculty" ? "/FacultyProfile.html" : "/AdminDashboard.html";
        res.json({
            message: "✅ Login Successful!",
            redirect: redirectUrl,
            studentId: results[0].id,
            studentName: results[0].name
        });
    });
});

// Reset Password
app.post("/reset-password", async (req, res) => {
    const { email, newPassword, role } = req.body;
    const table = role === "Student" ? "students" : role === "Faculty" ? "faculty" : null;
    if (!table) return res.status(400).json({ message: "❌ Invalid role!" });

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    db.query(`UPDATE ${table} SET password = ? WHERE email = ?`, [hashedPassword, email], err => {
        if (err) return res.status(500).json({ message: "❌ Failed to reset password!" });
        res.json({ message: "✅ Password reset successfully!" });
    });
});

// Logout
app.get("/logout", (req, res) => {
    req.session.destroy();
    res.json({ message: "✅ Logged out successfully!", redirect: "/index.html" });
});

// Upload student achievement
app.post("/upload-achievement", upload.single("image"), (req, res) => {
    const { student_id, category, start_date, end_date } = req.body;
    const fileBuffer = req.file?.buffer;
    const fileType = req.file?.mimetype;

    if (!student_id || !category || !start_date || !end_date || !fileBuffer) {
        return res.status(400).json({ message: "⚠️ All fields are required!" });
    }

    const sql = `INSERT INTO achievements (student_id, category, start_date, end_date, image, file_type, uploaded_at)
                 VALUES (?, ?, ?, ?, ?, ?, NOW())`;

    db.query(sql, [student_id, category, start_date, end_date, fileBuffer, fileType], err => {
        if (err) {
            console.error("❌ Upload Error:", err);
            return res.status(500).json({ message: "❌ Upload failed!" });
        }
        res.json({ message: "✅ Achievement uploaded successfully!" });
    });
});

// Get student achievements
app.get("/get-student-achievements/:student_id", (req, res) => {
    db.query("SELECT id, category, start_date, end_date FROM achievements WHERE student_id = ?", [req.params.student_id], (err, results) => {
        if (err) return res.status(500).json({ message: "❌ Failed to fetch achievements!" });
        res.json(results);
    });
});

// Download all student achievements as PDF
app.get("/download-all-achievements/:student_id", (req, res) => {
    const studentId = req.params.student_id;

    db.query("SELECT image FROM achievements WHERE student_id = ?", [studentId], (err, results) => {
        if (err || results.length === 0) return res.status(404).send("No achievements found");

        const doc = new PDFDocument();
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", "attachment; filename=all_achievements.pdf");
        doc.pipe(res);

        results.forEach((row, index) => {
            if (index > 0) doc.addPage();
            doc.image(row.image, {
                fit: [500, 600],
                align: 'center',
                valign: 'center'
            });
        });

        doc.end();
    });
});

// Download single student image
app.get("/download-student-image/:id", (req, res) => {
    db.query("SELECT image, file_type FROM achievements WHERE id = ?", [req.params.id], (err, results) => {
        if (err || results.length === 0) return res.status(404).send("Image not found");
        res.setHeader("Content-Type", results[0].file_type);
        res.setHeader("Content-Disposition", "attachment; filename=achievement.jpg");
        res.send(results[0].image);
    });
});

// View student image in browser
app.get("/view-student-image/:id", (req, res) => {
    db.query("SELECT image, file_type FROM achievements WHERE id = ?", [req.params.id], (err, results) => {
        if (err || results.length === 0) {
            return res.status(404).send("Image not found");
        }
        res.setHeader("Content-Type", results[0].file_type);
        res.send(results[0].image);
    });
});

// Update student achievement
app.post("/update-achievement/:id", upload.single("image"), (req, res) => {
    const { category, start_date, end_date } = req.body;
    const achievementId = req.params.id;

    const fileBuffer = req.file?.buffer;
    const fileType = req.file?.mimetype;

    let sql, params;

    if (fileBuffer) {
        sql = `
            UPDATE achievements 
            SET category = ?, start_date = ?, end_date = ?, image = ?, file_type = ? 
            WHERE id = ?
        `;
        params = [category, start_date, end_date, fileBuffer, fileType, achievementId];
    } else {
        sql = `
            UPDATE achievements 
            SET category = ?, start_date = ?, end_date = ? 
            WHERE id = ?
        `;
        params = [category, start_date, end_date, achievementId];
    }

    db.query(sql, params, err => {
        if (err) {
            console.error("❌ Update error:", err);
            return res.status(500).json({ message: "❌ Update failed!" });
        }
        res.json({ message: "✅ Achievement updated successfully!" });
    });
});



// Upload faculty achievement
app.post("/upload-faculty-achievement", upload.single("image"), (req, res) => {
    const { faculty_id, category, start_date, end_date } = req.body;
    const fileBuffer = req.file?.buffer;
    const fileType = req.file?.mimetype;

    if (!faculty_id || !category || !start_date || !end_date || !fileBuffer) {
        return res.status(400).json({ message: "⚠️ All fields are required!" });
    }

    const sql = `INSERT INTO faculty_achievements (faculty_id, category, start_date, end_date, image, file_type, uploaded_at)
                 VALUES (?, ?, ?, ?, ?, ?, NOW())`;

    db.query(sql, [faculty_id, category, start_date, end_date, fileBuffer, fileType], err => {
        if (err) {
            console.error("❌ Faculty Upload Error:", err);
            return res.status(500).json({ message: "❌ Upload failed!" });
        }
        res.json({ message: "✅ Faculty achievement uploaded successfully!" });
    });
});

// Get faculty achievements
app.get("/get-faculty-achievements/:faculty_id", (req, res) => {
    db.query("SELECT id, category, start_date, end_date FROM faculty_achievements WHERE faculty_id = ?", [req.params.faculty_id], (err, results) => {
        if (err) return res.status(500).json({ message: "❌ Failed to fetch achievements!" });
        res.json(results);
    });
});

// Download all faculty achievements as PDF
app.get("/download-faculty-achievements/:faculty_id", (req, res) => {
    db.query("SELECT image FROM faculty_achievements WHERE faculty_id = ?", [req.params.faculty_id], (err, results) => {
        if (err || results.length === 0) return res.status(404).send("No achievements found");

        const doc = new PDFDocument();
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", "attachment; filename=faculty_achievements.pdf");
        doc.pipe(res);

        results.forEach((row, index) => {
            if (index > 0) doc.addPage();
            doc.image(row.image, {
                fit: [500, 600],
                align: 'center',
                valign: 'center'
            });
        });

        doc.end();
    });
});

// Search student achievements
app.get("/search-student-achievements", (req, res) => {
    const { name, year, from, to } = req.query;
    let sql = `
        SELECT a.id, a.student_id, a.category, a.start_date, a.end_date, s.name AS student_name, s.year AS student_year
        FROM achievements a
        JOIN students s ON a.student_id = s.id
        WHERE 1 = 1
    `;
    const params = [];

    if (name) {
        sql += " AND s.name LIKE ?";
        params.push(`%${name}%`);
    }

    if (year) {
        sql += " AND s.year = ?";
        params.push(year);
    }

    if (from) {
        sql += " AND YEAR(a.start_date) >= ?";
        params.push(from);
    }

    if (to) {
        sql += " AND YEAR(a.end_date) <= ?";
        params.push(to);
    }

    db.query(sql, params, (err, results) => {
        if (err) {
            console.error("❌ Search error:", err);
            return res.status(500).json({ message: "❌ Failed to search student achievements!" });
        }
        res.json(results);
    });
});

// Update faculty achievement
app.post("/update-faculty-achievement/:id", upload.single("image"), (req, res) => {
    const { category, start_date, end_date } = req.body;
    const id = req.params.id;
    const fileBuffer = req.file?.buffer;
    const fileType = req.file?.mimetype;

    let sql, params;

    if (fileBuffer) {
        sql = `
            UPDATE faculty_achievements 
            SET category = ?, start_date = ?, end_date = ?, image = ?, file_type = ? 
            WHERE id = ?
        `;
        params = [category, start_date, end_date, fileBuffer, fileType, id];
    } else {
        sql = `
            UPDATE faculty_achievements 
            SET category = ?, start_date = ?, end_date = ? 
            WHERE id = ?
        `;
        params = [category, start_date, end_date, id];
    }

    db.query(sql, params, err => {
        if (err) {
            console.error("❌ Faculty update error:", err);
            return res.status(500).json({ message: "❌ Update failed!" });
        }
        res.json({ message: "✅ Achievement updated successfully!" });
    });
});

// Delete faculty achievement
app.delete("/delete-faculty-achievement/:id", (req, res) => {
    db.query("DELETE FROM faculty_achievements WHERE id = ?", [req.params.id], err => {
        if (err) {
            console.error("❌ Delete error:", err);
            return res.status(500).json({ message: "❌ Delete failed!" });
        }
        res.json({ message: "✅ Achievement deleted successfully!" });
    });
});

// View faculty image in browser
app.get("/view-faculty-image/:id", (req, res) => {
    db.query("SELECT image, file_type FROM faculty_achievements WHERE id = ?", [req.params.id], (err, results) => {
        if (err || results.length === 0) return res.status(404).send("Image not found");
        res.setHeader("Content-Type", results[0].file_type);
        res.send(results[0].image);
    });
});

// Download single faculty image
app.get("/download-faculty-image/:id", (req, res) => {
    db.query("SELECT image, file_type FROM faculty_achievements WHERE id = ?", [req.params.id], (err, results) => {
        if (err || results.length === 0) return res.status(404).send("Image not found");
        res.setHeader("Content-Type", results[0].file_type);
        res.setHeader("Content-Disposition", "attachment; filename=faculty_achievement.jpg");
        res.send(results[0].image);
    });
});

// Get student count by academic year
app.get("/api/students/yearwise", (req, res) => {
    const sql = `
        SELECT year AS academic_year, COUNT(*) AS count
        FROM students
        GROUP BY year
    `;

    db.query(sql, (err, results) => {
        if (err) {
            console.error("❌ Failed to fetch student counts:", err);
            return res.status(500).json({ message: "Failed to fetch data" });
        }
        res.json(results);
    });
});








// Start server
app.listen(5000, () => console.log("🚀 Server running on port 5000"));
