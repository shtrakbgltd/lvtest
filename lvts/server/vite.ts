import express, { type Express } from "express";
import fs from "fs";
import path from "path";
import { createServer as createViteServer, createLogger } from "vite";
import { type Server } from "http";
import viteConfig from "../vite.config";
import { nanoid } from "nanoid";

const viteLogger = createLogger();

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

export async function setupVite(app: Express, server: Server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    host: "0.0.0.0",
  };

  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      },
    },
    server: {
      ...serverOptions,
      allowedHosts: true,
    },
    appType: "custom",
  });

  // Add Vite static middleware before any catch-all routes
  app.use("/lvts", vite.middlewares);
  
  // Serve root redirect page
  app.get("/", (req, res) => {
    const redirectHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Redirecting...</title>
    <meta http-equiv="refresh" content="0;url=https://www.advancednutrients.com">
    <link rel="canonical" href="https://www.advancednutrients.com">
    <style>
        body {
            font-family: Arial, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
            margin: 0;
            background-color: #f5f5f5;
        }
        .redirect-message {
            text-align: center;
            padding: 2rem;
            background: white;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .loading {
            margin-top: 1rem;
            font-style: italic;
            color: #666;
        }
    </style>
</head>
<body>
    <div class="redirect-message">
        <h1>Redirecting to Advanced Nutrients</h1>
        <p class="loading">Please wait while we redirect you...</p>
    </div>

    <script>
        window.location.replace('https://www.advancednutrients.com');
        setTimeout(function() {
            window.location.href = 'https://www.advancednutrients.com';
        }, 100);
    </script>
</body>
</html>`;
    res.status(200).set({ "Content-Type": "text/html" }).end(redirectHtml);
  });

  // Serve the React application only under /lvts path and its sub-paths
  app.get(["/lvts", "/lvts/"], async (req, res, next) => {
    const url = '/';

    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html",
      );

      // always reload the index.html file from disk incase it changes
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`,
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });

  // Handle specific non-asset routes for React app
  app.get("/lvts/admin*", async (req, res, next) => {
    const url = req.originalUrl.replace('/lvts', '') || '/';

    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html",
      );

      // always reload the index.html file from disk incase it changes
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`,
      );
      const page = await vite.transformIndexHtml(url, template);
      console.log(`[DEBUG] Successfully served React app for: ${req.originalUrl}`);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      console.log(`[DEBUG] Error serving React app for ${req.originalUrl}:`, e);
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });

  app.get("/lvts/test/*", async (req, res, next) => {
    // Skip asset requests and development files
    if (req.originalUrl.includes('/assets/') || 
        req.originalUrl.includes('/@vite/') ||
        req.originalUrl.includes('/src/') ||
        req.originalUrl.includes('/node_modules/') ||
        req.originalUrl.match(/\.(js|css|ts|tsx|jsx|png|jpg|jpeg|gif|svg|ico|woff|woff2)$/)) {
      return next();
    }
    
    const url = req.originalUrl.replace('/lvts', '') || '/';
    console.log(`[DEBUG] Test route request detected - Method: ${req.method}, Path: ${req.path}, Original URL: ${req.originalUrl}`);

    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html",
      );

      // always reload the index.html file from disk incase it changes
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`,
      );
      const page = await vite.transformIndexHtml(url, template);
      console.log(`[DEBUG] Successfully served React app for: ${req.originalUrl}`);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      console.log(`[DEBUG] Error serving React app for ${req.originalUrl}:`, e);
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}

export function serveStatic(app: Express) {
  const distPath = path.resolve(import.meta.dirname, "..", "dist", "public");

  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  // Serve root redirect page
  app.get("/", (req, res) => {
    const redirectHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Redirecting...</title>
    <meta http-equiv="refresh" content="0;url=https://www.advancednutrients.com">
    <link rel="canonical" href="https://www.advancednutrients.com">
    <style>
        body {
            font-family: Arial, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
            margin: 0;
            background-color: #f5f5f5;
        }
        .redirect-message {
            text-align: center;
            padding: 2rem;
            background: white;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .loading {
            margin-top: 1rem;
            font-style: italic;
            color: #666;
        }
    </style>
</head>
<body>
    <div class="redirect-message">
        <h1>Redirecting to Advanced Nutrients</h1>
        <p class="loading">Please wait while we redirect you...</p>
    </div>

    <script>
        window.location.replace('https://www.advancednutrients.com');
        setTimeout(function() {
            window.location.href = 'https://www.advancednutrients.com';
        }, 100);
    </script>
</body>
</html>`;
    res.status(200).set({ "Content-Type": "text/html" }).end(redirectHtml);
  });

  // Serve static assets under /lvts
  app.use("/lvts", express.static(distPath));

  // Serve the React app only under /lvts path
  app.get("/lvts", (_req, res) => {
    res.sendFile(path.resolve(distPath, "index.html"));
  });

  app.get("/lvts/admin*", (_req, res) => {
    res.sendFile(path.resolve(distPath, "index.html"));
  });

  app.get("/lvts/test/*", (req, res, next) => {
    // Skip asset requests - let them be handled by static middleware
    if (req.originalUrl.includes('/assets/') || 
        req.originalUrl.match(/\.(js|css|ts|tsx|jsx|png|jpg|jpeg|gif|svg|ico|woff|woff2)$/)) {
      return next();
    }
    res.sendFile(path.resolve(distPath, "index.html"));
  });
}