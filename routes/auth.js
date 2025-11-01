import express from "express";
import admin from "firebase-admin";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const router = express.Router();

// Generar JWT
function generateToken(user) {
  return jwt.sign(
    {
      uid: user.uid,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "2h" }
  );
}

// 🔥 Registrar usuario
router.post("/register", async (req, res) => {
  const { email, password, firstName, lastName } = req.body;

  try {
    // Crear usuario en Firebase Auth
    const userRecord = await admin.auth().createUser({
      email,
      password,
      displayName: `${firstName} ${lastName}`,
    });

    // Encriptar contraseña antes de guardarla en Firestore
    const hashedPassword = await bcrypt.hash(password, 10);

    // Guardar info extra
    const userData = {
      uid: userRecord.uid,
      email,
      firstName,
      lastName,
      password: hashedPassword,
      role: "user",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    await admin.firestore().collection("users").doc(userRecord.uid).set(userData);

    // Generar token
    const token = generateToken(userData);

    res.status(201).json({
      message: "✅ Usuario registrado correctamente",
      token,
      user: {
        uid: userRecord.uid,
        email,
        firstName,
        lastName,
      },
    });
  } catch (error) {
    console.error("❌ Error en registro:", error);
    res.status(400).json({ error: error.message });
  }
});

// 🔑 Login usuario
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    // Buscar usuario en Firestore
    const usersRef = admin.firestore().collection("users");
    const query = await usersRef.where("email", "==", email).get();

    if (query.empty) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    const userDoc = query.docs[0];
    const userData = userDoc.data();

    // Comparar contraseñas
    const isMatch = await bcrypt.compare(password, userData.password);
    if (!isMatch) {
      return res.status(401).json({ error: "Contraseña incorrecta" });
    }

    // Generar nuevo JWT
    const token = generateToken(userData);

    res.json({
      message: "✅ Login exitoso",
      token,
      user: {
        uid: userData.uid,
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
      },
    });
  } catch (error) {
    console.error("❌ Error en login:", error);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

export default router;
