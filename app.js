import express from "express";
import compression from "compression";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/user.js";
import doctorRoutes from "./routes/doctor.js";
import patientSlipRoutes from "./routes/patientSlip.js";
import feesRoutes from "./routes/fees.js";
import reportRoutes from "./routes/report.js";
import serviceRoutes from "./routes/service.js";
import discountRoutes from "./routes/discount.js";
import communityCardRoutes from "./routes/communityCard.js";
import pool from "./config/db.js";
import cors from "cors";
import { dirname } from "path";
import path from "path";
import { fileURLToPath } from "url";
const PORT = process.env.PORT || 3000;

dotenv.config();

const app = express();
app.use(compression());
app.use(express.json());
app.use(
  cors({
    origin: "*",
    credentials: true,
  })
);

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/doctor", doctorRoutes);
app.use("/api/patient-slips", patientSlipRoutes);
app.use("/api/fees", feesRoutes);
app.use("/api/report", reportRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/discounts", discountRoutes);
app.use("/api/community-cards", communityCardRoutes);

const distDir = path.resolve(path.join(__dirname, "./frontend/dist"));
app.use(
  express.static(distDir, {
    setHeaders(res, filePath) {
      if (filePath.endsWith("index.html")) {
        res.setHeader("Cache-Control", "no-cache");
      } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      }
    },
  })
);

app.get(/.*/, (req, res) => {
  res.setHeader("Cache-Control", "no-cache");
  res.sendFile(path.join(distDir, "index.html"));
});

// Test DB connection before starting server
(async () => {
  try {
    const conn = await pool.getConnection();
    conn.release();
    console.log("Connected to MySQL database.");
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error("Failed to connect to MySQL:", err);
    process.exit(1);
  }
})();
