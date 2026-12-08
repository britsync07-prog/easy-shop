"use client";

/* Local data URLs from user-selected files are not compatible with Next image optimization. */
/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Download,
  ImagePlus,
  LoaderCircle,
  MessageCircle,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import "@/styles/image-matcher-sandbox.css";

type Product = {
  id: string;
  name: string;
  price: number;
  image: string;
  images: string[];
  vectors: number[][];
  kind: "demo" | "mine";
};
type LegacyProduct = Omit<Product, "images" | "vectors"> & {
  images?: string[];
  vectors?: number[][];
  vector?: number[];
};
type ChatMessage = {
  id: string;
  role: "customer" | "assistant";
  text: string;
  image?: string;
  score?: number;
};

const storageKey = "easy-shop-image-matcher-custom-products-v1";
const minimumConfidence = 0.69;
const imageUrl = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=82`;
const demos = [
  {
    name: "Cognac leather wallet",
    price: 1250,
    image: imageUrl("photo-1620109176813-e91290f6c795"),
  },
  {
    name: "Black bifold wallet",
    price: 980,
    image: imageUrl("photo-1612023395494-1c4050b68647"),
  },
  {
    name: "Red evening dress",
    price: 2890,
    image: imageUrl("photo-1595777457583-95e059d581b8"),
  },
  {
    name: "Summer floral dress",
    price: 2450,
    image: imageUrl("photo-1539109136881-3be0616acf4b"),
  },
  {
    name: "Classic black dress",
    price: 3190,
    image: imageUrl("photo-1566174053879-31528523f8ae"),
  },
  {
    name: "Leather shoulder bag",
    price: 3650,
    image: imageUrl("photo-1584917865442-de89df76afd3"),
  },
  {
    name: "Cream handbag",
    price: 2990,
    image: imageUrl("photo-1594223274512-ad4803739b7c"),
  },
  {
    name: "Red running sneakers",
    price: 4250,
    image: imageUrl("photo-1542291026-7eec264c27ff"),
  },
  {
    name: "White everyday sneakers",
    price: 3890,
    image: imageUrl("photo-1600185365483-26d7a4cc7519"),
  },
  {
    name: "Minimal gold watch",
    price: 5150,
    image: imageUrl("photo-1524805444758-089113d48a6d"),
  },
] as const;

async function loadImage(source: string) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = source;
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("Image could not be read."));
  });
  return image;
}

function vectorForCrop(
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 16;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("This browser cannot process images.");
  context.drawImage(image, x, y, width, height, 0, 0, 16, 16);

  const pixels = context.getImageData(0, 0, 16, 16).data;
  const vector: number[] = [];
  for (let index = 0; index < pixels.length; index += 4) {
    vector.push(
      pixels[index] / 255,
      pixels[index + 1] / 255,
      pixels[index + 2] / 255,
    );
  }
  for (let channel = 0; channel < 3; channel++) {
    let total = 0;
    for (let index = channel; index < vector.length; index += 3)
      total += vector[index];
    const average = total / 256;
    for (let index = channel; index < vector.length; index += 3)
      vector[index] -= average;
  }
  let norm = Math.hypot(...vector);
  const descriptor =
    norm > 0.0001 ? vector : vector.map((value) => value + 0.5);
  norm = Math.hypot(...descriptor);
  if (norm < 0.0001) throw new Error("This image has no usable visual detail.");
  return descriptor.map((value) => value / norm);
}

async function catalogVectorsFor(source: string) {
  const image = await loadImage(source);
  return [vectorForCrop(image, 0, 0, image.naturalWidth, image.naturalHeight)];
}

async function queryVectorsFor(source: string) {
  const image = await loadImage(source);
  const width = image.naturalWidth;
  const height = image.naturalHeight;
  const vectors = [vectorForCrop(image, 0, 0, width, height)];

  // Product images in a screen capture are often a small subsection of the image.
  // Search overlapping crops locally, down to a 6% region of the screenshot.
  for (const scale of [
    0.92, 0.75, 0.6, 0.46, 0.34, 0.25, 0.18, 0.13, 0.09, 0.06,
  ]) {
    const cropWidth = Math.max(8, Math.round(width * scale));
    const cropHeight = Math.max(8, Math.round(height * scale));
    for (const left of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
      for (const top of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
        vectors.push(
          vectorForCrop(
            image,
            Math.round((width - cropWidth) * left),
            Math.round((height - cropHeight) * top),
            cropWidth,
            cropHeight,
          ),
        );
      }
    }
  }
  return vectors;
}

function similarity(a: number[], b: number[]) {
  if (a.length !== b.length) return 0;
  let dot = 0;
  for (let index = 0; index < a.length; index++) dot += a[index] * b[index];
  return Math.max(0, Math.min(1, (dot + 1) / 2));
}

function formatPrice(price: number) {
  return `BDT ${price.toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;
}

function isImageFile(file: File) {
  return /^image\/(png|jpeg|webp)$/i.test(file.type) && file.size <= 2_500_000;
}

async function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("File could not be read."));
    reader.readAsDataURL(file);
  });
}

export function ImageMatcherLab() {
  const [products, setProducts] = useState<Product[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [queryImage, setQueryImage] = useState("");
  const [chat, setChat] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Upload a product photo and I will look for the closest image in this local catalog.",
    },
  ]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newImages, setNewImages] = useState<string[]>([]);
  const queryInput = useRef<HTMLInputElement>(null);
  const productInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let live = true;
    async function load() {
      const demoProducts = await Promise.all(
        demos.map(async (demo, index) => ({
          id: `demo-${index}`,
          name: demo.name,
          price: demo.price,
          image: demo.image,
          images: [demo.image],
          vectors: await catalogVectorsFor(demo.image),
          kind: "demo" as const,
        })),
      );

      let saved: LegacyProduct[] = [];
      try {
        saved = JSON.parse(
          localStorage.getItem(storageKey) ?? "[]",
        ) as LegacyProduct[];
      } catch {
        // Corrupt local sandbox data is ignored.
      }
      const mine = await Promise.all(
        saved
          .filter((product) => product.image && product.name)
          .map(async (product) => {
            const images = product.images?.length
              ? product.images
              : [product.image];
            return {
              ...product,
              images,
              vectors:
                Array.isArray(product.vectors) && product.vectors.length
                  ? product.vectors
                  : Array.isArray(product.vector)
                    ? [product.vector]
                    : (await Promise.all(images.map(catalogVectorsFor))).flat(),
              kind: "mine" as const,
            };
          }),
      );
      if (live) {
        setProducts([...demoProducts, ...mine]);
        setHydrated(true);
      }
    }
    void load();
    return () => {
      live = false;
    };
  }, []);

  const personalProducts = useMemo(
    () => products.filter((product) => product.kind === "mine"),
    [products],
  );

  function saveMine(next: Product[]) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      setError(
        "Your browser storage is full. Remove a custom item or use smaller images.",
      );
    }
  }

  async function matchImage(source: string) {
    setBusy(true);
    setError("");
    try {
      const queryVectors = await queryVectorsFor(source);
      const ranked = products
        .map((product) => ({
          product,
          score: Math.max(
            ...queryVectors.flatMap((query) =>
              product.vectors.map((vector) => similarity(query, vector)),
            ),
          ),
        }))
        .sort((a, b) => b.score - a.score);
      const best = ranked[0];
      setChat((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "customer",
          text: "What is the price of this product?",
          image: source,
        },
        best && best.score >= minimumConfidence
          ? {
              id: crypto.randomUUID(),
              role: "assistant",
              text: `Price: ${formatPrice(best.product.price)}`,
              score: best.score,
            }
          : {
              id: crypto.randomUUID(),
              role: "assistant",
              text: "I could not find a confident match. Add clearer angle photos for this product, or crop the screenshot closer to the product.",
              score: best?.score,
            },
      ]);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Image matching failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleQuery(file: File) {
    if (!isImageFile(file)) {
      setError("Choose a PNG, JPEG or WebP image smaller than 2.5 MB.");
      return;
    }
    const source = await readAsDataUrl(file);
    setQueryImage(source);
    await matchImage(source);
  }

  async function addReferenceImages(files: File[]) {
    const chosen = files.slice(0, 5);
    if (!chosen.length) return;
    if (chosen.some((file) => !isImageFile(file))) {
      setError(
        "Choose up to 5 PNG, JPEG or WebP images, each smaller than 2.5 MB.",
      );
      return;
    }
    try {
      setNewImages(await Promise.all(chosen.map(readAsDataUrl)));
      setError("");
    } catch {
      setError("One of these product images could not be read.");
    }
  }

  async function addProduct(event: FormEvent) {
    event.preventDefault();
    const price = Number(newPrice);
    if (
      !newName.trim() ||
      !Number.isFinite(price) ||
      price < 0 ||
      !newImages.length
    ) {
      setError(
        "Add a product name, a valid price, and at least one product image.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      const product: Product = {
        id: crypto.randomUUID(),
        name: newName.trim(),
        price,
        image: newImages[0],
        images: newImages,
        vectors: (await Promise.all(newImages.map(catalogVectorsFor))).flat(),
        kind: "mine",
      };
      const next = [...products, product];
      setProducts(next);
      saveMine(next.filter((item) => item.kind === "mine"));
      setNewName("");
      setNewPrice("");
      setNewImages([]);
    } catch {
      setError("These images could not be added.");
    } finally {
      setBusy(false);
    }
  }

  function download(product: Product) {
    const link = document.createElement("a");
    link.href = product.image;
    link.download = `${product.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
    link.click();
  }

  function resetMine() {
    setProducts((current) =>
      current.filter((product) => product.kind === "demo"),
    );
    localStorage.removeItem(storageKey);
  }

  return (
    <main className="matcher-page">
      <header className="matcher-header">
        <div>
          <p className="matcher-kicker">Browser-only sandbox</p>
          <h1>
            Image matcher <span>price test</span>
          </h1>
          <p>
            Visual vectors compare catalog images locally, including crops
            inside screenshots. No AI request. No upload to a server.
          </p>
        </div>
        <div className="matcher-status">
          <span className="matcher-status-dot" />
          Local matching active
        </div>
      </header>
      <section className="matcher-intro">
        <div>
          <Sparkles size={19} />
          <strong>Try the demo first.</strong> Download any catalog image below,
          then upload it into the chat. Or add your own photo and price.
        </div>
        <div>
          <Search size={19} />
          <strong>
            {hydrated ? products.length : "..."} catalog products
          </strong>{" "}
          are ready to compare.
        </div>
      </section>
      <div className="matcher-layout">
        <section className="matcher-catalog" aria-labelledby="catalog-title">
          <div className="matcher-section-heading">
            <div>
              <p className="matcher-kicker">Catalog</p>
              <h2 id="catalog-title">Demo products and yours</h2>
            </div>
            <span>Click “test image” to test an exact match.</span>
          </div>
          <div className="matcher-grid">
            {products.map((product) => (
              <article className="matcher-product" key={product.id}>
                <img src={product.image} alt={product.name} />
                <div>
                  <h3>{product.name}</h3>
                  <strong>{formatPrice(product.price)}</strong>
                </div>
                <div className="matcher-product-actions">
                  <button onClick={() => void matchImage(product.image)}>
                    Test image
                  </button>
                  <button
                    aria-label={`Download ${product.name} image`}
                    onClick={() => download(product)}
                  >
                    <Download size={15} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
        <aside className="matcher-chat" aria-labelledby="chat-title">
          <div className="matcher-section-heading">
            <div>
              <p className="matcher-kicker">Customer chat</p>
              <h2 id="chat-title">Ask by image</h2>
            </div>
            <MessageCircle size={20} />
          </div>
          <div className="matcher-messages" aria-live="polite">
            {chat.map((message) => (
              <div
                className={`matcher-message ${message.role}`}
                key={message.id}
              >
                {message.image && (
                  <img src={message.image} alt="Customer product query" />
                )}
                <p>{message.text}</p>
                {typeof message.score === "number" && (
                  <small>
                    Visual confidence {Math.round(message.score * 100)}%
                  </small>
                )}
              </div>
            ))}
          </div>
          {error && (
            <p className="matcher-error" role="alert">
              {error}
            </p>
          )}
          <div className="matcher-query">
            <input
              ref={queryInput}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void handleQuery(file);
                event.currentTarget.value = "";
              }}
              hidden
            />
            <button
              className="matcher-primary"
              disabled={busy || !hydrated}
              onClick={() => queryInput.current?.click()}
            >
              {busy ? (
                <LoaderCircle className="matcher-spin" size={17} />
              ) : (
                <ImagePlus size={17} />
              )}
              {busy ? "Matching image" : "Upload customer image"}
            </button>
            {queryImage && (
              <button
                className="matcher-clear"
                onClick={() => setQueryImage("")}
              >
                <X size={15} />
                Clear selection
              </button>
            )}
          </div>
        </aside>
      </div>
      <section className="matcher-add">
        <div className="matcher-add-copy">
          <p className="matcher-kicker">Your catalog</p>
          <h2>Add your own product</h2>
          <p>
            Add up to five photos of the same product from different angles.
            Their vectors and price stay in this browser’s local storage.
          </p>
          {personalProducts.length > 0 && (
            <button className="matcher-reset" onClick={resetMine}>
              <Trash2 size={15} />
              Remove my {personalProducts.length} saved product
              {personalProducts.length === 1 ? "" : "s"}
            </button>
          )}
        </div>
        <form
          onSubmit={(event) => void addProduct(event)}
          className="matcher-add-form"
        >
          <label>
            Product name
            <input
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="Example: Navy travel mug"
              maxLength={80}
            />
          </label>
          <label>
            Price in BDT
            <input
              value={newPrice}
              onChange={(event) => setNewPrice(event.target.value)}
              placeholder="850"
              inputMode="decimal"
            />
          </label>
          <input
            ref={productInput}
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp"
            onChange={(event) => {
              void addReferenceImages(Array.from(event.target.files ?? []));
              event.currentTarget.value = "";
            }}
            hidden
          />
          <button
            type="button"
            className="matcher-image-field"
            onClick={() => productInput.current?.click()}
          >
            {newImages.length ? (
              <>
                <img src={newImages[0]} alt="Selected product" />
                {newImages.length} angle{newImages.length === 1 ? "" : "s"}{" "}
                ready
              </>
            ) : (
              <>
                <ImagePlus size={18} />
                Choose 1 to 5 product angles
              </>
            )}
          </button>
          <button className="matcher-primary" disabled={busy}>
            <Send size={17} />
            Add to local catalog
          </button>
        </form>
      </section>
      <footer className="matcher-footer">
        <span>Matching happens entirely in this tab.</span>
        <button
          onClick={() => {
            setChat([
              {
                id: crypto.randomUUID(),
                role: "assistant",
                text: "Upload a product photo and I will look for the closest image in this local catalog.",
              },
            ]);
            setQueryImage("");
          }}
        >
          <RotateCcw size={15} />
          Reset chat
        </button>
      </footer>
    </main>
  );
}
