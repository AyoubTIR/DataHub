import { OAuth2Client } from "google-auth-library";

if (!process.env.GOOGLE_CLIENT_ID) {
  console.warn(
    "[gateway] GOOGLE_CLIENT_ID n'est pas défini : le login Google échouera."
  );
}

export const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

async function verifyWithGoogle(idToken) {
  const ticket = await googleClient.verifyIdToken({
    idToken,
    audience: process.env.GOOGLE_CLIENT_ID,
  });

  return ticket.getPayload();
}


export const verifier = { verify: verifyWithGoogle };

export function verifyGoogleIdToken(idToken) {
  return verifier.verify(idToken);
}
