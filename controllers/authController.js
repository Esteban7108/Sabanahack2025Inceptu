// backend/controllers/authController.js
import admin from 'firebase-admin'
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'

dotenv.config()

// Inicializamos referencia al servicio de autenticación
const auth = admin.auth()

// 🔹 Registrar usuario
export const registerUser = async (req, res) => {
  try {
    const { email, password, firstName, lastName } = req.body

    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contraseña son obligatorios' })
    }

    // Crear usuario en Firebase Authentication
    const userRecord = await auth.createUser({
      email,
      password,
      displayName: `${firstName} ${lastName}`,
    })

    // Opcional: añadir campos adicionales en el token custom
    const token = jwt.sign(
      {
        uid: userRecord.uid,
        email: userRecord.email,
        name: userRecord.displayName,
      },
      process.env.JWT_SECRET,
      { expiresIn: '2h' }
    )

    return res.status(201).json({
      message: 'Usuario registrado correctamente',
      token,
      user: {
        uid: userRecord.uid,
        email: userRecord.email,
        name: userRecord.displayName,
      },
    })
  } catch (error) {
    console.error('Error en registerUser:', error)
    return res.status(500).json({ error: error.message })
  }
}

// 🔹 Login de usuario
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contraseña son obligatorios' })
    }

    /**
     * Firebase Admin SDK no permite hacer login directo (por seguridad),
     * así que normalmente esto se hace desde el frontend.
     * Pero como decidiste manejar todo desde el backend,
     * usaremos la REST API de Firebase para verificar las credenciales.
     */

    const firebaseResponse = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${process.env.FIREBASE_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      }
    )

    const data = await firebaseResponse.json()

    if (!firebaseResponse.ok) {
      return res.status(401).json({ error: data.error.message || 'Credenciales inválidas' })
    }

    // Crear un token JWT adicional para tus propias rutas protegidas
    const token = jwt.sign(
      {
        uid: data.localId,
        email: data.email,
      },
      process.env.JWT_SECRET,
      { expiresIn: '2h' }
    )

    return res.status(200).json({
      message: 'Login exitoso',
      token,
      user: {
        uid: data.localId,
        email: data.email,
      },
    })
  } catch (error) {
    console.error('Error en loginUser:', error)
    return res.status(500).json({ error: 'Error interno del servidor' })
  }
}
