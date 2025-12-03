const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

// Carpetas de entrada y salida
const inputFolder = path.join(__dirname, "input");
const outputFolder = path.join(__dirname, "output-adv");

// Definir tamaños y densidades
const sizes = {
  small: 320,
  medium: 640,
  large: 1280,
  xlarge: 1920,
};
const densities = ["1x", "2x"];

// Crear la carpeta de salida si no existe
if (!fs.existsSync(outputFolder)) {
  fs.mkdirSync(outputFolder, { recursive: true });
}

// Intentar leer descripciones desde input/descriptions.json (opcional)
let descriptions = {};
const descFile = path.join(inputFolder, "descriptions.json");
if (fs.existsSync(descFile)) {
  try {
    descriptions = JSON.parse(fs.readFileSync(descFile, "utf8"));
  } catch (err) {
    console.warn("No se pudo leer input/descriptions.json, usando nombres de archivo como descripciones.", err.message);
    descriptions = {};
  }
}

async function processImage(file) {
  const inputFile = path.join(inputFolder, file);
  const parsed = path.parse(file);
  const name = parsed.name;
  const ext = parsed.ext.toLowerCase().replace(".", "");

  // fallback format: use png for png, otherwise jpeg
  const fallbackFormat = ext === "png" ? "png" : "jpeg";

  const variants = [];

  for (const [label, width] of Object.entries(sizes)) {
    for (const density of densities) {
      const scaleFactor = density === "2x" ? 2 : 1;
      const resizedWidth = Math.round(width * scaleFactor);

      // WebP
      const webpName = `${name}-${label}-${density}.webp`;
      const webpOut = path.join(outputFolder, webpName);
      // JPEG/PNG fallback
      const fallbackExt = fallbackFormat === "png" ? "png" : "jpg";
      const fallbackName = `${name}-${label}-${density}.${fallbackExt}`;
      const fallbackOut = path.join(outputFolder, fallbackName);

      variants.push({ label, density, width: resizedWidth, webp: webpName, fallback: fallbackName });

      // Ejecutar los procesos de sharp en paralelo
      const tasks = [];
      tasks.push(
        sharp(inputFile)
          .resize(resizedWidth)
          .webp({ quality: 80 })
          .toFile(webpOut)
          .then(() => console.log(`Generada: ${webpOut}`))
      );

      if (fallbackFormat === "png") {
        tasks.push(
          sharp(inputFile)
            .resize(resizedWidth)
            .png({ compressionLevel: 9 })
            .toFile(fallbackOut)
            .then(() => console.log(`Generada: ${fallbackOut}`))
        );
      } else {
        tasks.push(
          sharp(inputFile)
            .resize(resizedWidth)
            .jpeg({ quality: 85 })
            .toFile(fallbackOut)
            .then(() => console.log(`Generada: ${fallbackOut}`))
        );
      }

      try {
        await Promise.all(tasks);
      } catch (err) {
        console.error(`Error procesando ${file} (${label} ${density}):`, err.message);
      }
    }
  }

  return {
    name,
    original: file,
    description: descriptions[name] || name.replace(/[-_]/g, " "),
    variants,
  };
}

async function main() {
  const files = fs.readdirSync(inputFolder).filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f));
  const results = [];

  for (const file of files) {
    // process sequentially to avoid saturar la memoria
    const meta = await processImage(file);
    results.push(meta);
  }

  // Escribir manifiesto JSON
  const manifestPath = path.join(outputFolder, "images.json");
  fs.writeFileSync(manifestPath, JSON.stringify({ images: results }, null, 2), "utf8");
  console.log(`Manifest generado en ${manifestPath}`);
}

main().catch((err) => {
  console.error("Error en el proceso:", err);
  process.exit(1);
});
