import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "12h";

if (!JWT_SECRET || JWT_SECRET === "changeme") {
  console.warn(
    "[gateway] JWT_SECRET n'est pas configuré correctement (valeur par défaut détectée)."
  );
}

export function signUserToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

export function verifyUserToken(token) {
  return jwt.verify(token, JWT_SECRET);
}
