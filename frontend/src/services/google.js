const SCRIPT_SRC = "https://accounts.google.com/gsi/client";
let loadPromise = null;

function loadGsiScript() {
  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve(window.google);
      return;
    }

    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = () => reject(new Error("Impossible de charger Google Identity Services."));
    document.head.appendChild(script);
  });

  return loadPromise;
}

export async function renderGoogleButton(container, onCredential) {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  if (!clientId) {
    console.warn(
      "[DataHub] VITE_GOOGLE_CLIENT_ID n'est pas configuré : le bouton Google ne s'affichera pas."
    );
    return;
  }

  const google = await loadGsiScript();

  google.accounts.id.initialize({
    client_id: clientId,
    callback: (response) => onCredential(response.credential),
  });

  google.accounts.id.renderButton(container, {
    type: "standard",
    theme: "filled_black",
    size: "large",
    shape: "pill",
    text: "continue_with",
    logo_alignment: "left",
    width: 320,
  });
}
