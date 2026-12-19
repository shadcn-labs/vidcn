import { readFile } from "node:fs/promises";
import path from "node:path";

const REGISTRY_DIR = path.join(process.cwd(), "registry");

export const readRegistryFile = (relativePath: string) =>
  readFile(
    path.join(REGISTRY_DIR, relativePath.replace(/^registry\//, "")),
    "utf-8"
  );

export const readOptionalRegistryFile = async (
  relativePath: string
): Promise<string | null> => {
  try {
    return await readRegistryFile(relativePath);
  } catch {
    return null;
  }
};
