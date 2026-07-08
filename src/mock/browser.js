/**
 * Mock de ambiente NUI (FiveM) para rodar no navegador durante o dev.
 *
 * Fora do jogo não existe `GetParentResourceName`, o `fetch` para
 * `https://<resource>/<callback>` não resolve, e o client nunca dispara os
 * `SendNUIMessage`. Este módulo simula tudo isso. Todo o corpo fica atrás de
 * `import.meta.env.DEV && isBrowser()`, então em produção (`vite build`) vira
 * código morto e some do bundle, e dentro do CEF do FiveM não ativa.
 */
import isBrowser from "@utils/isBrowser";

if (import.meta.env.DEV && isBrowser()) {
  const THEME_URL = "https://cdn.atmus.dev.br/theme.json";
  const BACKGROUND_URL = "https://cdn.atmus.dev.br/background.jpg";
  const FAVICON_URL = "https://cdn.atmus.dev.br/favicon.png";

  // 1) Stub do resource name (usado por fetchNui).
  if (typeof window.GetParentResourceName !== "function") {
    window.GetParentResourceName = () => "hoverfy";
  }

  // 2) Intercepta as chamadas NUI (https://<resource>/<callback>).
  const realFetch = window.fetch.bind(window);
  let themeCache = null;

  const getTheme = async () => {
    if (themeCache) return themeCache;
    try {
      const res = await realFetch(THEME_URL);
      themeCache = await res.json();
    } catch (err) {
      console.warn("[mock] falha ao buscar theme.json, usando defaults", err);
      themeCache = {};
    }
    return themeCache;
  };

  const callbacks = {
    Theme: () => getTheme(),
  };

  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : (input?.url ?? "");
    const match = /^https?:\/\/(?:hoverfy|vrp|nui-fallback)\/(.+)$/.exec(url);
    if (!match) return realFetch(input, init);

    const method = match[1];
    let body = {};
    try {
      if (init?.body) body = JSON.parse(init.body);
    } catch {
      /* corpo não-JSON, ignora */
    }
    const handler = callbacks[method];
    const data = handler ? await handler(body) : {};
    return new Response(JSON.stringify(data ?? {}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  // 3) Favicon + fundo (simula a cena do jogo atrás da NUI transparente).
  const applyAssets = () => {
    let icon = document.querySelector("link[rel~='icon']");
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.appendChild(icon);
    }
    icon.href = FAVICON_URL;

    const s = document.body.style;
    s.backgroundImage = `url("${BACKGROUND_URL}")`;
    s.backgroundSize = "cover";
    s.backgroundPosition = "center";
    s.backgroundRepeat = "no-repeat";
  };
  if (document.body) applyAssets();
  else document.addEventListener("DOMContentLoaded", applyAssets);

  // 4) Helpers para testar QUALQUER message pelo console do navegador (window.nui).
  const send = (Action, Payload) =>
    window.postMessage({ Action, Payload }, "*");

  window.nui = {
    send,
    show: (Data = {
      Id: "1",
      Key: "E",
      Icon: "atm atm-home-01",
      Suptitle: "Pressione para",
      Title: "Abrir a garagem",
      Expanded: false,
      X: .90,
      Y: .50,
      Scale: 0.5
    }) => send("Show", Data),
    update: (Data = { Id: "1", Expanded: true, X: .90, Y: .50, Scale: 1 }) =>
      send("Update", Data),
    remove: () => send("Remove"),
  };

  const seed = () => {
    window.nui.show();

    console.log(
      [
        "%c[mock] Helpers de teste (window.nui):",
        "  nui.show({\n\tId: \"1\",\n\tKey: \"E\",\n\tIcon: \"atm atm-home-01\",\n\tSuptitle: \"Interagir com\",\n\tTitle: \"Abrir Garagem\",\n\tExpanded: false,\n\tX: .90,\n\tY: .50,\n\tScale: 0.5\n  })                                              // mostra a dica",
        "  nui.update({\n\tId: \"1\",\n\tExpanded: true,\n\tX: .90,\n\tY: .50,\n\tScale: 1\n  })                                              // atualiza",
        "  nui.remove(\"1\")                                 // remove",
        "  nui.send('MeuEvento', { chave: 'valor' })       // evento customizado",
      ].join("\n"),
      "font-weight:bold",
    );
  };

  // Espera o mount/listeners (useNuiEvent registra no onMounted).
  setTimeout(seed, 50);
}
