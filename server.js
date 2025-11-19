const express = require('express');
const multer = require('multer');
const mysql = require('mysql2');
const cors = require('cors');
const path = require('path');
const { sendEmail } = require('./Mail');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// MySQL Connection (Direct Integration)
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'pranav07', // <-- replace with your MySQL password
  database: 'cd_waste'
});

connection.connect(err => {
  if (err) {
    console.error('Database connection failed:', err.stack);
    return;
  }
  console.log('Connected to MySQL database');
});

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + file.originalname.replace(/\s+/g, '_');
    cb(null, uniqueName);
  }
});
const upload = multer({ storage });

// API to handle form submission
app.post('/submit', upload.array('images'), async (req, res) => {
  const { username, email, location, wasteEntries, wasteCategory, quantity, quality, expectedPrice } = req.body;
  console.log(req.body)
  const files = req.files;

  try {
    console.log('Raw quantity:', quantity);
    console.log(parseInt(JSON.parse(quantity)));
    console.log('Type of quantity:', typeof quantity);
    console.log('Length:', quantity.length);
    console.log('Char codes:', [...quantity].map(c => c.charCodeAt(0)));
    // Insert into submissions table
    connection.query(
      'INSERT INTO submissions (username, email, location, expextedPrice, quality, wasteCategory, quantity ) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [username, email, location, parseInt(JSON.parse(expectedPrice)), quality, wasteCategory, parseInt(JSON.parse(quantity))],
      (err, result) => {
        if (err) {
          console.log("query error")
          console.error(err);
          return res.status(500).json({ error: 'Failed to insert submission' });
        }

        const submissionId = result.insertId;



        // Insert image paths
        files.forEach(file => {
          const imagePath = path.join('uploads', file.filename);
          connection.query(
            'INSERT INTO images (submission_id, image_path) VALUES (?, ?)',
            [submissionId, imagePath],
            err => {
              if (err) console.error('Error inserting image path:', err);
            }
          );
        });

        res.status(200).json({ message: 'Submission successful' });
      }
    );
  } catch (error) {
    console.error('Error in submission:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin Panel API - Fetch all submission data
app.get('/admin/entries', (req, res) => {
  const sql = `
    SELECT 
      s.id AS submission_id,
      s.username,
      s.email,
      s.location,
      s.quality,
      s.created_at,
      GROUP_CONCAT(DISTINCT CONCAT(w.waste_type, ':', w.quantity_kg) SEPARATOR '|') AS waste_summary,
      GROUP_CONCAT(DISTINCT i.image_path) AS images
    FROM submissions s
    LEFT JOIN waste_entries w ON s.id = w.submission_id
    LEFT JOIN images i ON s.id = i.submission_id
    GROUP BY s.id
    ORDER BY s.created_at DESC;
  `;

  connection.query(sql, (err, results) => {
    if (err) {
      console.error('Error fetching admin entries:', err);
      return res.status(500).json({ error: 'Failed to fetch entries' });
    }

    const formattedResults = results.map(row => ({
      submissionId: row.submission_id,
      username: row.username,
      email: row.email,
      location: row.location,
      quality: row.quality,
      submitted_at: row.created_at,
      wasteEntries: row.waste_summary
        ? row.waste_summary.split('|').map(item => {
          const [wasteCategory, quantity] = item.split(':');
          return { wasteCategory, quantity };
        })
        : [],
      images: row.images ? row.images.split(',') : []
    }));

    res.json(formattedResults);
  });
});



app.get('/getsubmissions', (req, res) => {
  const sql = `
    SELECT 
      s.id AS submission_id,
      s.username,
      s.email,
      s.location,
      s.wasteCategory,
      s.quantity,
      s.expextedPrice,
      s.quality,
      s.created_at,
      GROUP_CONCAT(DISTINCT CONCAT(w.waste_type, ':', w.quantity_kg) SEPARATOR '|') AS waste_summary,
      GROUP_CONCAT(DISTINCT i.image_path) AS images
    FROM submissions s
    LEFT JOIN waste_entries w ON s.id = w.submission_id
    LEFT JOIN images i ON s.id = i.submission_id
    GROUP BY s.id
    ORDER BY s.created_at DESC;
  `;

  connection.query(sql, (err, results) => {
    if (err) {
      console.error('Error fetching admin entries:', err);
      return res.status(500).json({ error: 'Failed to fetch entries' });
    }

    const formattedResults = results.map(row => ({
      submissionId: row.submission_id,
      username: row.username,
      email: row.email,
      location: row.location,
      expextedPrice: row.expextedPrice,
      quality: row.quality,
      wasteCategory: row.wasteCategory,
      quantity: row.quantity,
      submitted_at: row.created_at,
      wasteEntries: row.waste_summary
        ? row.waste_summary.split('|').map(item => {
          const [wasteCategory, quantity] = item.split(':');
          return { wasteCategory, quantity };
        })
        : [],
      images: row.images ? row.images.split(',') : []
    }));

    res.json(formattedResults);
  });
});




// ============================
// 🧱 LOGIN API
// ============================
// =============================
// 🧠 LOGIN API for REBUILD using webuser table
// =============================
// =============================
// 🧠 LOGIN API (with Role)
// =============================
app.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password required' });
  }

  const sql = 'SELECT * FROM webuser WHERE Email = ? AND Password = ?';
  connection.query(sql, [email, password], (err, results) => {
    if (err) {
      console.error('❌ Database error:', err);
      return res.status(500).json({ success: false, message: 'Server error' });
    }

    if (results.length > 0) {
      const user = results[0];
      console.log(`✅ Login successful for ${user.Name} (${user.Role})`);

      res.json({
        success: true,
        message: 'Login successful',
        user: {
          id: user.User_ID,
          name: user.Name,
          email: user.Email,
          phone: user.Phone,
          role: user.Role
        }
      });
    } else {
      console.log('❌ Invalid credentials for email:', email);
      res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
  });
});


// =============================
// 🛒 ADD TO CART
// =============================
app.post('/cart/add', (req, res) => {
  const { userId, submissionId, wasteCategory, quantity } = req.body;
  console.log(req.body)

  if (!userId || !submissionId) {
    return res.status(400).json({ success: false, message: 'Missing required fields' });
  }

  const sql = `
    INSERT INTO cart (User_ID, Submission_ID, WasteCategory, Quantity)
    VALUES (?, ?, ?, ?)
  `;

  connection.query(sql, [userId, submissionId, wasteCategory || 'Not Specified', quantity || 0], (err, result) => {
    if (err) {
      console.error('❌ Error adding to cart:', err);
      return res.status(500).json({ success: false, message: 'Database error' });
    }
    res.json({ success: true, message: 'Item added to cart successfully' });
  });
});

// =============================
// 🧾 GET CART ITEMS (for User)
// =============================
app.get('/cart/:userId', (req, res) => {
  const { userId } = req.params;

  const sql = `
    SELECT c.Cart_ID, c.WasteCategory, c.Quantity, c.Added_At,
           s.username, s.location, s.email, s.id AS submissionId
    FROM cart c
    JOIN submissions s ON c.Submission_ID = s.id
    WHERE c.User_ID = ?
    ORDER BY c.Added_At DESC
  `;

  connection.query(sql, [userId], (err, results) => {
    if (err) {
      console.error('❌ Error fetching cart:', err);
      return res.status(500).json({ success: false, message: 'Database error' });
    }

    res.json({ success: true, cart: results });
  });
});

// =============================
// 🗑️ REMOVE ITEM FROM CART
// =============================
app.delete('/cart/:cartId', (req, res) => {
  const { cartId } = req.params;
  const sql = 'DELETE FROM cart WHERE Cart_ID = ?';

  connection.query(sql, [cartId], (err, result) => {
    if (err) {
      console.error('❌ Error deleting cart item:', err);
      return res.status(500).json({ success: false, message: 'Database error' });
    }

    if (result.affectedRows > 0) {
      res.json({ success: true, message: 'Item removed from cart' });
    } else {
      res.status(404).json({ success: false, message: 'Item not found' });
    }
  });
});


// =============================
// 🧾 REGISTER USER (No Encryption)
// =============================
app.post('/register', (req, res) => {
  const { name, email, phone, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'Please fill all required fields' });
  }

  const otp = parseInt(Math.random() * 10000);

  const sql = `
    INSERT INTO webuser (Name, Email, Phone, Password, Role, otp)
    VALUES (?, ?, ?, ?, ?, ?)
  `;





  connection.query(sql, [name, email, phone || '', password, role || 'buyer', otp], async (err, result) => {
    if (err) {
      console.error('❌ Error registering user:', err);
      if (err.code === 'ER_DUP_ENTRY') {
        return res.json({ success: false, message: 'Email already exists' });
      }
      return res.status(500).json({ success: false, message: 'Database error' });
    }

    await sendEmail(email, "tests", `

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>OTP Verification - REBUILD</title>
    <style>
        /* Reset styles for email clients */
        body, table, td, div, p, a {
            margin: 0;
            padding: 0;
            border: 0;
            font-size: 100%;
            font: inherit;
            vertical-align: baseline;
        }
        
        body {
            font-family: 'Inter', Arial, sans-serif;
            background-color: #f5f7fa;
            line-height: 1.6;
            color: #333;
        }
        
        .email-container {
            max-width: 600px;
            margin: 0 auto;
            background-color: #ffffff;
        }
        
        .header {
            background: linear-gradient(135deg, #1f2a44 0%, #34495e 100%);
            padding: 30px 20px;
            text-align: center;
        }
        
        .logo {
            color: #f1c40f;
            font-size: 32px;
            font-weight: bold;
            margin-bottom: 10px;
        }
        
        .tagline {
            color: #bdc3c7;
            font-size: 16px;
        }
        
        .content {
            padding: 40px 30px;
        }
        
        .otp-container {
            background: #f8f9fa;
            border-radius: 12px;
            padding: 30px;
            text-align: center;
            margin: 30px 0;
            border: 2px dashed #e9ecef;
        }
        
        .otp-code {
            font-size: 48px;
            font-weight: bold;
            color: #1f2a44;
            letter-spacing: 8px;
            margin: 20px 0;
            font-family: 'Courier New', monospace;
        }
        
        .otp-label {
            color: #6c757d;
            font-size: 14px;
            margin-bottom: 10px;
        }
        
        .expiry {
            color: #e74c3c;
            font-size: 14px;
            font-weight: 600;
            margin-top: 15px;
        }
        
        .instructions {
            background: #e8f4fd;
            border-radius: 8px;
            padding: 20px;
            margin: 25px 0;
        }
        
        .instructions h3 {
            color: #1f2a44;
            margin-bottom: 10px;
            font-size: 18px;
        }
        
        .instructions ul {
            text-align: left;
            margin: 15px 0;
            padding-left: 20px;
        }
        
        .instructions li {
            margin-bottom: 8px;
            color: #555;
        }
        
        .footer {
            background-color: #1f2a44;
            color: #bdc3c7;
            padding: 25px 20px;
            text-align: center;
            font-size: 12px;
        }
        
        .support {
            margin: 20px 0;
            padding: 15px;
            background: #f8f9fa;
            border-radius: 8px;
        }
        
        .button {
            display: inline-block;
            background: #27ae60;
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 6px;
            font-weight: 600;
            margin: 10px 0;
        }
        
        .security-note {
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            border-radius: 6px;
            padding: 15px;
            margin: 20px 0;
            color: #856404;
            font-size: 14px;
        }
        
        @media only screen and (max-width: 600px) {
            .content {
                padding: 20px 15px;
            }
            
            .otp-code {
                font-size: 36px;
                letter-spacing: 6px;
            }
        }
    </style>
</head>
<body>
    <div class="email-container">
        <!-- Header -->
        <div class="header">
            <div class="logo">REBUILD</div>
            <div class="tagline">Construction Materials Marketplace</div>
        </div>
        
        <!-- Main Content -->
        <div class="content">
            <h2 style="color: #1f2a44; margin-bottom: 20px; text-align: center;">Verify Your Email Address</h2>
            
            <p style="text-align: center; color: #555; margin-bottom: 25px;">
                Hello <strong>[User Name]</strong>,<br>
                Please use the following One-Time Password to verify your email address and complete your registration.
            </p>
            
            <!-- OTP Display -->
            <div class="otp-container">
                <div class="otp-label">YOUR VERIFICATION CODE</div>
                <div class="otp-code" id="otpDisplay">${otp}</div>
                <div class="expiry">⏰ Expires in: 10 minutes</div>
            </div>
            
            <!-- Security Note -->
            <div class="security-note">
                <strong>🔒 Security Alert:</strong> Never share this OTP with anyone. REBUILD team will never ask for your OTP.
            </div>
            
            <!-- Instructions -->
            <div class="instructions">
                <h3>📝 How to use this OTP:</h3>
                <ul>
                    <li>Go back to the REBUILD website/app</li>
                    <li>Enter the 6-digit code shown above</li>
                    <li>Complete your verification process</li>
                    <li>Start buying and selling construction materials</li>
                </ul>
            </div>
            
            <!-- Support Section -->
            <div class="support">
                <p style="margin-bottom: 15px; color: #555;">
                    If you didn't request this verification, please ignore this email or contact our support team immediately.
                </p>
                <a href="mailto:support@rebuild.com" class="button">Contact Support</a>
            </div>
        </div>
        
        <!-- Footer -->
        <div class="footer">
            <p style="margin-bottom: 10px;">
                REBUILD Marketplace © 2024<br>
                Connecting buyers and sellers of construction materials
            </p>
            <p style="font-size: 11px; color: #95a5a6;">
                This is an automated message. Please do not reply to this email.<br>
                Need help? Visit our <a href="#" style="color: #f1c40f; text-decoration: none;">Help Center</a>
            </p>
        </div>
    </div>

    <script>
        // Function to generate a random 6-digit OTP
        function generateOTP() {
            return Math.floor(100000 + Math.random() * 900000).toString();
        }
        
        // Function to update OTP in the display
        function updateOTP() {
            const otp = generateOTP();
            document.getElementById('otpDisplay').textContent = otp;
            return otp;
        }
        
        // Generate initial OTP when page loads
        document.addEventListener('DOMContentLoaded', function() {
            const generatedOTP = updateOTP();
            console.log('Generated OTP:', generatedOTP); // This would be sent to your backend
        });
    </script>
</body>
</html>
    
    `)


    res.json({ success: true, message: 'User registered successfully' });
  });
});


// const sql = "SELECT otp FROM webuser WHERE Email = ?";
//   connection.query(sql, ["rushirajzirape@okicici"], (err, result) => {
//     if (err) {
//       console.error("Error executing query:", err);
//       return res.status(500).send("Database query failed.");
//     }

//     if (result.length === 0) {
//       return res.status(404).send("User not found.");
//     }

//     // ✅ Display OTP on screen (in JSON format)
//     const otp = result[0].otp;
//     console.log(otp)
//     // res.send(`User OTP: ${otp}`);
//   });


app.get('/verotp', (req, res) => {
  const { otp, email } = req.query;

  const sql = "SELECT otp FROM webuser WHERE Email = ?";
  connection.query(sql, [email], (err, result) => {
    if (err) {
      console.error("Error executing query:", err);
      return res.status(500).send("Database query failed.");
    }

    if (result.length === 0) {
      return res.status(404).send("User not found.");
    }

    // ✅ Display OTP on screen (in JSON format)
    const otpdb = result[0].otp;
    console.log(otp)
    console.log(otpdb)

    if (otp == otpdb) {
      connection.query(`select * from webuser where Email = "${email}"`, (err, resp) => {
        res.send({
          status: "success",
          webuser: resp[0]
        })
      })
    }
    // res.send(`User OTP: ${otp}`);
  });
});




// 🗑️ DELETE SUBMISSION API
app.delete("/delete-submission/:id", (req, res) => {
  const submissionId = req.params.id;

  if (!submissionId) {
    return res.status(400).json({ success: false, message: "Submission ID is required" });
  }

  const sql = "DELETE FROM submissions WHERE id = ?";

  connection.query(sql, [submissionId], (err, result) => {
    if (err) {
      console.error("❌ Error deleting submission:", err);
      return res.status(500).json({ success: false, message: "Database error while deleting submission" });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Submission not found" });
    }

    console.log(`✅ Submission ID ${submissionId} deleted successfully`);
    res.json({ success: true, message: "Submission deleted successfully" });
  });
});




app.post('/complaints/add', (req, res) => {
  const { userId, userName, submissionId, sellerName, materialName, complaintText } = req.body;

  console.log("Complaint received:", req.body);

  // 🧠 Basic validation
  if (!submissionId || !complaintText) {
    return res.status(400).json({ error: "Missing submissionId or complaint text" });
  }

  // ✅ SQL query (always specify column names)
  const sql = "INSERT INTO complaints (submissionId, complain, userName) VALUES (?, ?, ?)";

  connection.query(sql, [submissionId, complaintText, userName], (err, result) => {
    if (err) {
      console.error("Error inserting complaint:", err);
      return res.status(500).json({ error: "Failed to add complaint" });
    }

    console.log("Complaint inserted successfully:", result.insertId);

    // ✅ Optional: Send an email (placeholder function)
    // sendEmail(userName, sellerName, materialName, complaintText);

    return res.status(200).json({
      message: "Complaint added successfully",
      complaintId: result.insertId,
      status: "success"
    });
  });
});



// ✅ Get complaint count for a specific submission
app.get('/complaints/count/:submissionId', (req, res) => {
  const { submissionId } = req.params;

  // Validate input
  if (!submissionId) {
    return res.status(400).json({ error: 'Missing submissionId' });
  }

  // SQL query to count complaints
  const sql = "SELECT COUNT(*) AS count FROM complaints WHERE submissionId = ? ORDER BY created_at asc";

  connection.query(sql, [submissionId], (err, results) => {
    if (err) {
      console.error("Error fetching complaint count:", err);
      return res.status(500).json({ error: 'Database error' });
    }

    const count = results[0].count;
    console.log(`Total complaints for submission ${submissionId}:`, count);

    // Respond with JSON
    res.status(200).json({
      submissionId,
      complaintCount: count
    });
  });
});



app.get('/complaints/:submissionId', (req, res) => {
  const { submissionId } = req.params;

  if (!submissionId) {
    return res.status(400).json({ error: "Missing submissionId" });
  }

  // SQL to get complaints for given submission
  const sql = "SELECT * FROM complaints WHERE submissionId = ? ORDER BY created_at desc";

  connection.query(sql, [submissionId], (err, results) => {
    if (err) {
      console.error("Error fetching complaints:", err);
      return res.status(500).json({ error: "Failed to load complaints" });
    }

    // 🧠 Make anonymous response
    const complaints = results.map((row, index) => {
      console.log(row)
      return ({
        complaintText: row.complain,
        userName: row.userName,
        created_at: new Date(Date.now() - index * 3600000) // mock timestamp (1 hour apart)
      })
    });
    console.log(complaints)

    res.status(200).json({
      submissionId,
      complaints
    });
  });
});





// sendEmail("rohitrameshwarsawant@gmail.com","tests","<h1>this is a test</h1>")

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
