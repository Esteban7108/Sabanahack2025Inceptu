import express from "express";
import admin from "firebase-admin";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import authRoutes from "./routes/auth.js";

dotenv.config();

const app = express();
app.use(express.json()); // 👈 para leer JSON del body

const PORT = process.env.PORT || 4000;

// Inicializar Firebase Admin
let serviceAccountPath = process.env.FIREBASE_KEY_PATH;
if (serviceAccountPath && !path.isAbsolute(serviceAccountPath)) {
  serviceAccountPath = path.resolve(process.cwd(), serviceAccountPath);
}

if (!serviceAccountPath || !fs.existsSync(serviceAccountPath)) {
  console.error("❌ Archivo de clave Firebase no encontrado:", serviceAccountPath);
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, "utf8"));
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

app.use("/auth", authRoutes);

app.get("/", (req, res) => {
  res.send("🔥 Backend de SabanaHack funcionando con Firebase Admin!");
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});
