import bcrypt from "bcryptjs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_COST = 12;

/**
 * Generates a bcrypt hash for an admin password using cost >= 10.
 * Never persists the password or hash to disk.
 *
 * @param {string} password
 * @param {number} [rounds=12]
 * @returns {Promise<string>}
 */
export async function generatePasswordHash(password, rounds = DEFAULT_COST) {
  if (typeof password !== "string" || password.length === 0) {
    throw new Error("Password must be a non-empty string.");
  }
  const cost = Number.isInteger(rounds) && rounds >= 10 ? rounds : DEFAULT_COST;
  return bcrypt.hash(password, cost);
}

const currentFile = path.resolve(fileURLToPath(import.meta.url));
const entryFile = process.argv[1] ? path.resolve(process.argv[1]) : "";

if (entryFile === currentFile) {
  const password = process.argv[2];
  if (!password) {
    console.error("Usage: npm run generate-hash -- <password>");
    process.exit(1);
  }

  generatePasswordHash(password)
    .then((hash) => {
      console.log(hash);
    })
    .catch((err) => {
      console.error(err.message || "Failed to generate password hash.");
      process.exit(1);
    });
}
