import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";

type Item = {
  id: string;
  type: "upload" | "youtube";
  title: string;
  url: string;
  createdAt: string;
};

const DATA_FILE = path.join(process.cwd(), "data", "library.json");
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

async function readItems(): Promise<Item[]> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeItems(items: Item[]) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(items, null, 2), "utf8");
}

function youtubeEmbed(url: string) {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace("/", "").trim();
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname.includes("youtube.com")) {
      const id = u.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    return null;
  } catch {
    return null;
  }
}

export async function GET() {
  const items = await readItems();
  return NextResponse.json(items);
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") || "";
  const items = await readItems();

  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const title = String(form.get("title") || "").trim();
    const file = form.get("file") as File | null;
    if (!file || !file.name) {
      return NextResponse.json({ ok: false, error: "Archivo requerido" }, { status: 400 });
    }
    if (!file.type.startsWith("audio/")) {
      return NextResponse.json({ ok: false, error: "Solo audio" }, { status: 400 });
    }

    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const filename = `${Date.now()}_${safe}`;
    const fullPath = path.join(UPLOAD_DIR, filename);
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(fullPath, buffer);

    const item: Item = {
      id: crypto.randomUUID(),
      type: "upload",
      title: title || file.name,
      url: `/uploads/${filename}`,
      createdAt: new Date().toISOString(),
    };
    const next = [item, ...items];
    await writeItems(next);
    return NextResponse.json({ ok: true, item });
  }

  const body = await request.json();
  const title = String(body.title || "").trim();
  const url = String(body.url || "").trim();
  const embed = youtubeEmbed(url);
  if (!embed) {
    return NextResponse.json({ ok: false, error: "URL de YouTube inválida" }, { status: 400 });
  }

  const item: Item = {
    id: crypto.randomUUID(),
    type: "youtube",
    title: title || "YouTube",
    url: embed,
    createdAt: new Date().toISOString(),
  };
  const next = [item, ...items];
  await writeItems(next);
  return NextResponse.json({ ok: true, item });
}
